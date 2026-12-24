package main

import (
	"net/http"
	"testing"
)

func loginOwner(t *testing.T, a *App) *http.Cookie {
	t.Helper()
	t.Setenv("WORKSPACE_OWNER_EMAIL", "owner@example.test")
	password := token()
	if err := a.bootstrapOwner(password); err != nil {
		t.Fatal(err)
	}
	res := request(a, "POST", "/api/auth/sso-login", map[string]string{"email": ownerEmail(), "password": password})
	for _, c := range res.Result().Cookies() {
		if c.Name == cookieName+"_sso" {
			return c
		}
	}
	t.Fatal(res.Code, res.Body.String())
	return nil
}

func TestHostAdministration(t *testing.T) {
	a := appForTest(t)
	owner := loginOwner(t, a)
	if a.bootstrapOwner(token()) == nil {
		t.Fatal("duplicate bootstrap")
	}
	demo := loginSite(t, a, "admin@suite.test", token(), "mes")
	for _, path := range []string{"audit/logs", "license/update", "sync/status", "sync/push", "sync/ack", "sync/ingest", "sync/conflicts"} {
		method := "POST"
		if path == "audit/logs" || path == "sync/status" || path == "sync/conflicts" {
			method = "GET"
		}
		if request(a, method, "/api/"+path, nil).Code != 401 || request(a, method, "/api/"+path, nil, demo...).Code != 403 {
			t.Fatal(path)
		}
	}
	if _, err := a.db.Exec("UPDATE station_grants SET enabled=0 WHERE user_id=? AND site='mes'", ownerID); err != nil {
		t.Fatal(err)
	}
	if request(a, "GET", "/api/audit/logs", nil, owner).Code != 403 {
		t.Fatal("revoked grant")
	}
}
