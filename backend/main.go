package main

import (
	"context"
	"crypto/pbkdf2"
	"crypto/rand"
	"crypto/sha256"
	"crypto/subtle"
	"database/sql"
	"embed"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"log"
	_ "modernc.org/sqlite"
	"net"
	"net/http"
	"os"
	"path/filepath"
	"strings"
	"sync/atomic"
	"time"
)

//go:embed migrations/*.sql migrations/fixtures.json
var migrations embed.FS
var sites = []string{"mes", "erp", "pos", "crm", "dining", "shop"}

type App struct {
	ai      cloudAI
	db      *sql.DB
	assets  string
	license atomic.Pointer[LicensePayload]
}
type Grant struct {
	Site    string `json:"site"`
	Role    string `json:"role"`
	Scope   string `json:"scope"`
	Enabled bool   `json:"enabled"`
}
type Identity struct {
	UserID         string  `json:"userId"`
	OrganizationID string  `json:"organizationId"`
	Email          string  `json:"email"`
	Name           string  `json:"name"`
	HostOwner      bool    `json:"hostOwner"`
	Grants         []Grant `json:"grants"`
}

const cookieName = "suite_session"
const demoCookie = "suite_demo_space"
const testPassword = "SuiteDemo!2026"

var demoPeople = []struct{ Email, Name, Role, Scope string }{{"admin@suite.test", "Administrator", "admin", "back"}, {"office@suite.test", "Back-office operator", "operator", "back"}, {"front@suite.test", "Front-office operator", "operator", "front"}, {"viewer@suite.test", "Read-only viewer", "readonly", "back"}}

func token() string {
	b := make([]byte, 32)
	if _, e := rand.Read(b); e != nil {
		panic(e)
	}
	return hex.EncodeToString(b)
}
func digest(s string) string { v := sha256.Sum256([]byte(s)); return hex.EncodeToString(v[:]) }
func passwordHash(password, salt string) (string, error) {
	if salt == "" {
		salt = token()
	}
	v, e := pbkdf2.Key(sha256.New, password, []byte(salt), 600000, 32)
	return "pbkdf2-sha256$600000$" + salt + "$" + hex.EncodeToString(v), e
}
func passwordOK(password, encoded string) bool {
	p := strings.Split(encoded, "$")
	if len(p) != 4 || p[0] != "pbkdf2-sha256" || p[1] != "600000" {
		return false
	}
	v, e := passwordHash(password, p[2])
	return e == nil && subtle.ConstantTimeCompare([]byte(v), []byte(encoded)) == 1
}
func knownSite(site string) bool {
	for _, s := range sites {
		if s == site {
			return true
		}
	}
	return false
}
func (i *Identity) grant(site string) *Grant {
	for j := range i.Grants {
		if i.Grants[j].Site == site && i.Grants[j].Enabled {
			return &i.Grants[j]
		}
	}
	return nil
}
func openDB(file string) (_ *sql.DB, resultErr error) {
	db, e := sql.Open("sqlite", file)
	if e != nil {
		return nil, e
	}
	defer func() {
		if resultErr != nil {
			_ = db.Close()
		}
	}()
	db.SetMaxOpenConns(1)
	if _, e = db.Exec("PRAGMA foreign_keys=ON; PRAGMA busy_timeout=10000; PRAGMA journal_mode=WAL;"); e != nil {
		return nil, e
	}
	tx, e := db.Begin()
	if e != nil {
		return nil, e
	}
	defer tx.Rollback()
	var n int
	if e = tx.QueryRow("SELECT count(*) FROM sqlite_master WHERE type='table' AND name='organizations'").Scan(&n); e != nil {
		return nil, e
	}
	files := []string{}
	if n == 0 {
		files = append(files, "0000_spicy_bromley.sql")
	}
	files = append(files, "0001_transaction_guards.sql")
	rows, e := tx.Query("PRAGMA table_info(dining_bills)")
	if e != nil {
		return nil, e
	}
	hasOrder := false
	for rows.Next() {
		var cid, notnull, pk int
		var name, typ string
		var def any
		if e = rows.Scan(&cid, &name, &typ, &notnull, &def, &pk); e != nil {
			return nil, e
		}
		if name == "order_id" {
			hasOrder = true
		}
	}
	rows.Close()
	if !hasOrder {
		files = append(files, "0002_dining_takeout.sql")
	}
	files = append(files, "0003_mes_projection.sql", "0004_station_identity.sql", "0005_traffic_lab.sql", "0006_mes_finished_goods.sql", "0007_mes_finished_goods_resolutions.sql", "0008_mes_erp_mapping.sql", "0009_erp_mes_receipts.sql")
	for _, f := range files {
		b, err := migrations.ReadFile("migrations/" + f)
		if err != nil {
			return nil, err
		}
		if _, err = tx.Exec(string(b)); err != nil {
			return nil, fmt.Errorf("migration %s: %w", f, err)
		}
	}
	if e = upgradeMESFinishedGoodsColumns(tx); e != nil {
		return nil, e
	}
	if e = tx.Commit(); e != nil {
		return nil, e
	}
	if err := ensureAuditTable(db); err != nil {
		return nil, err
	}
	if err := ensureSyncTables(db); err != nil {
		return nil, err
	}
	return db, nil
}
func writeJSON(w http.ResponseWriter, status int, data any) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.Header().Set("Cache-Control", "no-store")
	w.WriteHeader(status)
	json.NewEncoder(w).Encode(data)
}
func fail(w http.ResponseWriter, status int, msg string) {
	writeJSON(w, status, map[string]any{"success": false, "error": map[string]string{"message": msg}})
}
func ok(w http.ResponseWriter, data any) {
	writeJSON(w, 200, map[string]any{"success": true, "data": data})
}
func body(r *http.Request, v any) error {
	if !strings.HasPrefix(r.Header.Get("Content-Type"), "application/json") {
		return errors.New("A JSON request is required")
	}
	dec := json.NewDecoder(io.LimitReader(r.Body, 65537))
	dec.DisallowUnknownFields()
	if e := dec.Decode(v); e != nil {
		return e
	}
	var extra any
	if e := dec.Decode(&extra); e != io.EOF {
		return errors.New("Invalid JSON")
	}
	return nil
}
func cookie(w http.ResponseWriter, r *http.Request, name, value string, maxAge int) {
	http.SetCookie(w, &http.Cookie{Name: name, Value: value, Path: "/", MaxAge: maxAge, HttpOnly: true, Secure: r.TLS != nil || r.Header.Get("X-Forwarded-Proto") == "https", SameSite: http.SameSiteLaxMode})
}
func sessionCookieName(r *http.Request) string {
	site := r.PathValue("site")
	if site == "" {
		site = r.URL.Query().Get("site")
	}
	if knownSite(site) {
		if c, err := r.Cookie(cookieName + "_" + site); err == nil && len(c.Value) == 64 {
			return cookieName + "_" + site
		}
	}
	// Check SSO session cookie
	if c, err := r.Cookie(cookieName + "_sso"); err == nil && len(c.Value) == 64 {
		return cookieName + "_sso"
	}
	// Legacy callers without a site may use a single unambiguous station session.
	found := ""
	for _, candidate := range sites {
		name := cookieName + "_" + candidate
		if _, err := r.Cookie(name); err == nil {
			if found != "" {
				return ""
			}
			found = name
		}
	}
	return found
}
func (a *App) identity(r *http.Request) (*Identity, error) {
	c, e := r.Cookie(sessionCookieName(r))
	if e != nil || len(c.Value) != 64 {
		return nil, errors.New("Please sign in")
	}
	var id Identity
	e = a.db.QueryRow(`SELECT u.id,a.organization_id,a.email,u.display_name FROM station_sessions s JOIN station_accounts a ON a.user_id=s.user_id JOIN users u ON u.id=a.user_id WHERE s.token_hash=? AND s.expires_at>? AND a.disabled=0`, digest(c.Value), time.Now().UnixMilli()).Scan(&id.UserID, &id.OrganizationID, &id.Email, &id.Name)
	if e != nil {
		return nil, errors.New("Your session has expired")
	}
	rows, e := a.db.Query("SELECT site,role,scope,enabled FROM station_grants WHERE user_id=?", id.UserID)
	if e != nil {
		return nil, e
	}
	defer rows.Close()
	id.Grants = []Grant{}
	for rows.Next() {
		var g Grant
		if e = rows.Scan(&g.Site, &g.Role, &g.Scope, &g.Enabled); e != nil {
			return nil, e
		}
		id.Grants = append(id.Grants, g)
	}
	return &id, rows.Err()
}
func (a *App) session(w http.ResponseWriter, r *http.Request, user, site string) error {
	value := token()
	_, e := a.db.Exec("INSERT INTO station_sessions(token_hash,user_id,expires_at) VALUES(?,?,?)", digest(value), user, time.Now().Add(8*time.Hour).UnixMilli())
	if e == nil {
		cookie(w, r, cookieName+"_"+site, value, 8*3600)
	}
	return e
}
func (a *App) initializeDemo(space string) error {
	if len(space) != 64 {
		return errors.New("Invalid demo workspace")
	}
	org := "org_test_" + space
	hash, e := passwordHash(testPassword, "")
	if e != nil {
		return e
	}
	tx, e := a.db.Begin()
	if e != nil {
		return e
	}
	defer tx.Rollback()
	created, e := tx.Exec("INSERT OR IGNORE INTO organizations(id,name,slug) VALUES(?,?,?)", org, "Isolated demo organization", org)
	if e != nil {
		return e
	}
	inserted, e := created.RowsAffected()
	if e != nil || inserted == 0 {
		return e
	}
	for _, p := range demoPeople {
		id := org + "_" + strings.Split(p.Email, "@")[0]
		if _, e = tx.Exec("INSERT OR IGNORE INTO users(id,email,display_name) VALUES(?,?,?)", id, p.Email, p.Name); e != nil {
			return e
		}
		if _, e = tx.Exec("INSERT OR IGNORE INTO station_accounts(user_id,organization_id,email,password_hash) VALUES(?,?,?,?)", id, org, p.Email, hash); e != nil {
			return e
		}
		for _, s := range sites {
			if _, e = tx.Exec("INSERT OR IGNORE INTO station_grants(user_id,site,role,scope) VALUES(?,?,?,?)", id, s, p.Role, p.Scope); e != nil {
				return e
			}
		}
	}
	if e = seedFixtures(tx, org); e != nil {
		return e
	}
	return tx.Commit()
}
func (a *App) auth(w http.ResponseWriter, r *http.Request) {
	action := r.PathValue("action")
	if action == "me" && r.Method == "GET" {
		id, e := a.identity(r)
		if e != nil {
			fail(w, 401, e.Error())
			return
		}
		id.HostOwner = id.hostOwner()
		ok(w, id)
		return
	}
	if action == "test-accounts" && r.Method == "GET" {
		people := []map[string]string{}
		for _, p := range demoPeople {
			people = append(people, map[string]string{"email": p.Email, "name": p.Name, "role": p.Role, "scope": p.Scope, "password": testPassword})
		}
		ok(w, people)
		return
	}
	if r.Method != "POST" {
		fail(w, 405, "Method not allowed")
		return
	}
	if action == "sso-login" && r.Method == "POST" {
		var input struct {
			Email    string `json:"email"`
			Password string `json:"password"`
			Space    string `json:"space"`
		}
		if body(r, &input) != nil || len(input.Email) > 254 || len(input.Password) > 256 {
			fail(w, 400, "無效的登入請求參數")
			return
		}
		space := input.Space
		if space == "" {
			if c, e := r.Cookie(demoCookie); e == nil && len(c.Value) == 64 {
				space = c.Value
			}
		}
		if space == "" {
			space = token()
		}
		if len(space) > 64 {
			fail(w, 400, "Invalid workspace")
			return
		}
		for len(space) < 64 {
			space = space + "0"
		}
		org := "org_test_" + space
		email := strings.ToLower(strings.TrimSpace(input.Email))

		if email == ownerEmail() {
			org = ownerOrg
			allowed, limitErr := a.stationLoginAllowed(r.Context(), "owner|"+stationLoginAddress(r), 10, time.Now().UnixMilli())
			if limitErr != nil || !allowed {
				fail(w, 429, "Try again later")
				return
			}
		} else if !publishedDemoCredentials(email, input.Password) {
			a.recordAudit("", email, "", "sso_login", "portal", "failed", "帳號或密碼驗證失敗", r)
			fail(w, 401, "帳號或密碼錯誤")
			return
		}

		var exists bool
		if e := a.db.QueryRowContext(r.Context(), "SELECT EXISTS(SELECT 1 FROM organizations WHERE id=?)", org).Scan(&exists); e != nil {
			fail(w, 503, "認證服務暫時無法使用")
			return
		}
		if !exists && org == ownerOrg {
			fail(w, 401, "Invalid credentials")
			return
		}
		if !exists {
			if e := a.initializeDemo(space); e != nil {
				fail(w, 500, "無法初始化工作區")
				return
			}
		}

		var user, hash, displayName string
		e := a.db.QueryRow(`SELECT a.user_id, a.password_hash, u.display_name 
			FROM station_accounts a 
			JOIN users u ON u.id=a.user_id 
			WHERE a.organization_id=? AND a.email=? AND a.disabled=0`, org, email).Scan(&user, &hash, &displayName)
		if e != nil || !passwordOK(input.Password, hash) {
			a.recordAudit("", email, "", "sso_login", "portal", "failed", "驗證認證失敗", r)
			fail(w, 401, "帳號或密碼錯誤")
			return
		}

		val := token()
		_, e = a.db.Exec("INSERT INTO station_sessions(token_hash, user_id, expires_at) VALUES(?, ?, ?)",
			digest(val), user, time.Now().Add(12*time.Hour).UnixMilli())
		if e != nil {
			fail(w, 500, "建立 SSO 會話失敗")
			return
		}

		cookie(w, r, cookieName+"_sso", val, 12*3600)
		for _, s := range sites {
			cookie(w, r, cookieName+"_"+s, val, 12*3600)
		}
		if org != ownerOrg {
			cookie(w, r, demoCookie, space, 604800)
		}

		a.recordAudit(user, email, displayName, "sso_login", "portal", "success", "SSO 統一身分登入成功", r)

		lic := a.resolveCurrentLicense()
		ok(w, map[string]any{
			"signedIn": true,
			"user": map[string]string{
				"userId":      user,
				"email":       email,
				"displayName": displayName,
			},
			"license": map[string]any{"modules": lic.Modules, "tier": lic.Tier},
		})
		return
	}
	if action == "logout" {
		name := sessionCookieName(r)
		if c, e := r.Cookie(cookieName + "_sso"); e == nil {
			a.db.Exec("DELETE FROM station_sessions WHERE token_hash=?", digest(c.Value))
		}
		if name != "" {
			if c, e := r.Cookie(name); e == nil {
				a.db.Exec("DELETE FROM station_sessions WHERE token_hash=?", digest(c.Value))
			}
		}
		cookie(w, r, cookieName+"_sso", "", -1)
		for _, s := range sites {
			cookie(w, r, cookieName+"_"+s, "", -1)
		}
		a.recordAudit("", "", "", "sso_logout", "portal", "success", "使用者已成功登出", r)
		ok(w, map[string]bool{"signedOut": true})
		return
	}
	if action != "login" {
		fail(w, 404, "Operation not found")
		return
	}
	var input struct {
		Email    string `json:"email"`
		Password string `json:"password"`
		Site     string `json:"site"`
	}
	if body(r, &input) != nil || !knownSite(input.Site) || len(input.Email) > 254 || len(input.Password) > 256 {
		fail(w, 400, "Invalid sign-in data")
		return
	}
	space := ""
	if c, e := r.Cookie(demoCookie); e == nil && len(c.Value) == 64 {
		if _, e = hex.DecodeString(c.Value); e == nil {
			space = c.Value
		}
	}
	if space == "" {
		space = token()
	}
	org := "org_test_" + space
	email := strings.ToLower(strings.TrimSpace(input.Email))
	address := stationLoginAddress(r)
	now := time.Now().UnixMilli()
	// Enforce an address budget before allocating account-specific rate-limit rows.
	for _, bucket := range []struct {
		key   string
		limit int
	}{{"station-ip|" + address, 60}, {address + "|" + email, 20}} {
		allowed, e := a.stationLoginAllowed(r.Context(), bucket.key, bucket.limit, now)
		if e != nil {
			fail(w, 503, "Sign-in service is temporarily unavailable")
			return
		}
		if !allowed {
			fail(w, 429, "Too many sign-in attempts. Try again later")
			return
		}
	}
	var exists bool
	if e := a.db.QueryRowContext(r.Context(), "SELECT EXISTS(SELECT 1 FROM organizations WHERE id=?)", org).Scan(&exists); e != nil {
		fail(w, 503, "Sign-in service is temporarily unavailable")
		return
	}
	if !exists {
		if !publishedDemoCredentials(email, input.Password) {
			fail(w, 401, "Invalid credentials or workspace access")
			return
		}
		if e := a.initializeDemo(space); e != nil {
			log.Print(e)
			fail(w, 500, "Unable to create demo workspace")
			return
		}
	}
	var user, hash string
	e := a.db.QueryRow(`SELECT a.user_id,a.password_hash FROM station_accounts a JOIN station_grants g ON g.user_id=a.user_id WHERE a.organization_id=? AND a.email=? AND a.disabled=0 AND g.site=? AND g.enabled=1`, org, email, input.Site).Scan(&user, &hash)
	if e != nil || !passwordOK(input.Password, hash) {
		fail(w, 401, "Invalid credentials or workspace access")
		return
	}
	if e = a.session(w, r, user, input.Site); e != nil {
		fail(w, 500, "Unable to create session")
		return
	}
	cookie(w, r, demoCookie, space, 604800)
	ok(w, map[string]bool{"signedIn": true})
}
func (a *App) ServeHTTP(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Permissions-Policy", "geolocation=(), microphone=()")
	if strings.HasPrefix(r.URL.Path, "/api/") {
		w.Header().Set("Cache-Control", "no-store")
		if r.Header.Get("Sec-Fetch-Site") == "cross-site" && r.Method != http.MethodGet && r.Method != http.MethodHead {
			fail(w, 403, "Cross-site writes are not allowed")
			return
		}
	}
	ancestors := "'none'"
	parts := strings.Split(strings.Trim(r.URL.Path, "/"), "/")
	preview := r.URL.Query().Get("preview")
	if r.Method == http.MethodGet && len(parts) == 2 && knownSite(parts[0]) && (parts[1] == "front" || parts[1] == "back") && (preview == "mobile" || preview == "workspace") {
		ancestors = "'self'"
	}
	w.Header().Set("Content-Security-Policy", "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; frame-ancestors "+ancestors+"; form-action 'self'; base-uri 'self'")
	w.Header().Set("X-Content-Type-Options", "nosniff")
	w.Header().Set("Referrer-Policy", "same-origin")
	if r.Method != "GET" && r.Method != "HEAD" {
		origin := r.Header.Get("Origin")
		scheme := "http"
		if r.TLS != nil || r.Header.Get("X-Forwarded-Proto") == "https" {
			scheme = "https"
		}
		if origin != "" && origin != scheme+"://"+r.Host {
			fail(w, 403, "Cross-origin operations are not allowed")
			return
		}
	}
	mux := http.NewServeMux()
	mux.HandleFunc("GET /api/health", func(w http.ResponseWriter, r *http.Request) {
		if a.db.Ping() != nil {
			fail(w, 503, "Database unavailable")
			return
		}
		ok(w, map[string]string{"backend": "go", "status": "ready", "revision": validatedReleaseRevision(releaseSHA)})
	})
	mux.HandleFunc("GET /api/license/status", a.licenseStatusAPI)
	mux.HandleFunc("POST /api/owner/assistant", a.ownerOnly(a.ai.assistant))
	mux.HandleFunc("POST /api/ai/sample", a.ai.sample)
	mux.HandleFunc("GET /api/owner/ai", a.ownerOnly(a.cloudAdvice))
	mux.HandleFunc("POST /api/owner/ai", a.ownerOnly(a.cloudAdvice))
	mux.HandleFunc("POST /api/license/update", a.ownerOnly(a.licenseUpdateAPI))
	mux.HandleFunc("GET /api/audit/logs", a.ownerOnly(a.auditLogsAPI))
	mux.HandleFunc("GET /api/sync/status", a.ownerOnly(a.syncStatusAPI))
	mux.HandleFunc("POST /api/sync/push", a.ownerOnly(a.syncPushAPI))
	mux.HandleFunc("POST /api/sync/ack", a.ownerOnly(a.syncAckAPI))
	mux.HandleFunc("POST /api/sync/ingest", a.ownerOnly(a.syncIngestAPI))
	mux.HandleFunc("GET /api/sync/conflicts", a.ownerOnly(a.syncConflictsAPI))
	mux.HandleFunc("/api/auth/{action}", a.auth)
	mux.HandleFunc("/api/stations/{site}/traffic", a.trafficAPI)
	mux.HandleFunc("/api/stations/{site}/{action}", a.stationAPI)
	mux.HandleFunc("/api/", func(w http.ResponseWriter, r *http.Request) {
		fail(w, 501, "This legacy business API has not been migrated to Go")
	})
	mux.HandleFunc("/", func(w http.ResponseWriter, r *http.Request) {
		if r.Method != "GET" {
			fail(w, 405, "Method not allowed")
			return
		}
		clean := filepath.Clean(r.URL.Path)
		file := filepath.Join(a.assets, clean)
		if info, e := os.Stat(file); e == nil && !info.IsDir() {
			http.ServeFile(w, r, file)
			return
		}
		w.Header().Set("Cache-Control", "no-store")
		http.ServeFile(w, r, filepath.Join(a.assets, "index.html"))
	})
	mux.ServeHTTP(w, r)
}
func backupDatabase(file, destination string) error {
	if file == "" {
		return errors.New("SUITE_DB is required for backup")
	}
	if _, err := os.Stat(file); err != nil {
		return fmt.Errorf("source database unavailable: %w", err)
	}
	if _, err := os.Stat(destination); !os.IsNotExist(err) {
		return errors.New("backup destination already exists or cannot be checked")
	}
	db, err := sql.Open("sqlite", file)
	if err != nil {
		return err
	}
	defer db.Close()
	if _, err = db.Exec("PRAGMA busy_timeout=10000"); err != nil {
		return err
	}
	_, err = db.Exec("VACUUM INTO ?", destination)
	return err
}
func main() {
	if len(os.Args) > 1 && os.Args[1] == "--legacy-import" {
		if len(os.Args) != 2 {
			log.Fatal("Invalid legacy import command")
		}
		if err := runLegacyImportCommand(context.Background(), os.Getenv("SUITE_DB"), os.Getenv("SUITE_MIGRATION_BACKUP_DIR"), os.Stdin, os.Stdout); err != nil {
			log.Fatal(err)
		}
		return
	}
	if len(os.Args) > 1 && os.Args[1] == "--restore-copy" {
		if err := restoreCopyCommand(context.Background(), os.Args[2:]); err != nil {
			log.Fatalf("Restore candidate failed: %v", err)
		}
		log.Print("Restore candidate created and checked; running database was not replaced")
		return
	}
	if len(os.Args) == 3 && os.Args[1] == "--backup" {
		if err := backupDatabase(os.Getenv("SUITE_DB"), os.Args[2]); err != nil {
			log.Fatalf("Database backup failed: %v", err)
		}
		return
	}
	if len(os.Args) == 2 && os.Args[1] == "--healthcheck" {
		client := &http.Client{Timeout: 3 * time.Second}
		response, err := client.Get("http://127.0.0.1:8095/api/health")
		if err != nil {
			os.Exit(1)
		}
		defer response.Body.Close()
		if response.StatusCode != http.StatusOK {
			os.Exit(1)
		}
		return
	}
	file := os.Getenv("SUITE_DB")
	if file == "" {
		file = ".data/go-suite.sqlite"
	}
	if e := os.MkdirAll(filepath.Dir(file), 0700); e != nil {
		log.Fatal(e)
	}
	db, closeStation, e := openStationDatabase(file)
	if e != nil {
		log.Fatal(e)
	}
	defer func() {
		if err := closeStation(); err != nil {
			log.Printf("Cannot close station database: %v", err)
		}
	}()
	assets := os.Getenv("SUITE_WEB")
	if assets == "" {
		assets = "../web-dist"
	}
	addr := os.Getenv("SUITE_ADDR")
	if addr == "" {
		addr = "127.0.0.1:8095"
	}
	app := &App{db: db, assets: assets}
	if len(os.Args) == 2 && os.Args[1] == "bootstrap-owner" {
		info, err := os.Stdin.Stat()
		if err != nil || info.Mode()&os.ModeCharDevice != 0 {
			log.Fatal("pipe a private password over stdin")
		}
		raw, err := io.ReadAll(io.LimitReader(os.Stdin, 259))
		if err != nil || len(raw) > 258 {
			log.Fatal("invalid password input")
		}
		if err = app.bootstrapOwner(strings.TrimSuffix(strings.TrimSuffix(string(raw), "\n"), "\r")); err != nil {
			log.Fatal(err)
		}
		return
	}
	app.startReservationExpiry()
	app.startStationCommerceDispatcher()
	server := &http.Server{Addr: addr, Handler: app, ReadHeaderTimeout: 5 * time.Second, ReadTimeout: 20 * time.Second, WriteTimeout: 30 * time.Second, IdleTimeout: 60 * time.Second, MaxHeaderBytes: 16384}
	listener, e := net.Listen("tcp", addr)
	if e != nil {
		log.Fatal(e)
	}
	log.Printf("Go business-suite ready at %s", listener.Addr().String())
	log.Fatal(server.Serve(listener))
}
