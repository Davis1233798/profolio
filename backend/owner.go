package main

import (
	"errors"
	"net/http"
	"os"
	"strings"
)

const ownerOrg = "suite_owner"
const ownerID = "suite_owner_primary"

func ownerEmail() string {
	if value := strings.ToLower(strings.TrimSpace(os.Getenv("WORKSPACE_OWNER_EMAIL"))); value != "" {
		return value
	}
	return "davis1233798@gmail.com"
}

// Only the offline bootstrap can create the reserved identity. Demo tenants
// cannot become the host operator by registering an identical email.
func (a *App) bootstrapOwner(password string) error {
	if len(password) < 16 || len(password) > 256 || strings.ContainsAny(password, "\r\n") {
		return errors.New("expected one private password of 16–256 bytes")
	}
	hash, err := passwordHash(password, "")
	if err != nil {
		return err
	}
	tx, err := a.db.Begin()
	if err != nil {
		return err
	}
	defer tx.Rollback()
	if _, err = tx.Exec("INSERT INTO organizations(id,name,slug) VALUES(?,?,?)", ownerOrg, "Website operations", "suite-owner"); err != nil {
		return errors.New("owner workspace already exists or cannot be created")
	}
	if _, err = tx.Exec("INSERT INTO users(id,email,display_name) VALUES(?,?,?)", ownerID, ownerEmail(), "Website administrator"); err != nil {
		return err
	}
	if _, err = tx.Exec("INSERT INTO station_accounts(user_id,organization_id,email,password_hash) VALUES(?,?,?,?)", ownerID, ownerOrg, ownerEmail(), hash); err != nil {
		return err
	}
	for _, site := range sites {
		if _, err = tx.Exec("INSERT INTO station_grants(user_id,site,role,scope) VALUES(?,?,'admin','back')", ownerID, site); err != nil {
			return err
		}
	}
	return tx.Commit()
}

func (id *Identity) hostOwner() bool {
	if id == nil || id.OrganizationID != ownerOrg || id.UserID != ownerID || id.Email != ownerEmail() {
		return false
	}
	for _, site := range sites {
		g := id.grant(site)
		if g == nil || g.Role != "admin" || g.Scope != "back" {
			return false
		}
	}
	return true
}

func (a *App) ownerOnly(next http.HandlerFunc) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		id, err := a.identity(r)
		if err != nil {
			fail(w, 401, "Sign in required")
			return
		}
		if !id.hostOwner() {
			fail(w, 403, "Website administrator required")
			return
		}
		next(w, r)
	}
}
