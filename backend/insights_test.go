package main

import (
	"encoding/json"
	"testing"
)

func TestStationInsights(t *testing.T) {
	a := appForTest(t)
	for _, site := range []string{"mes", "erp", "crm", "dining", "pos", "shop"} {
		space := token()
		path := "/api/stations/" + site + "/insights"
		if request(a, "GET", path, nil).Code != 401 {
			t.Fatal(site, "anonymous")
		}
		for _, role := range []string{"front", "viewer", "office", "admin"} {
			cookies := loginSite(t, a, role+"@suite.test", space, site)
			res := request(a, "GET", path, nil, cookies...)
			if role != "admin" {
				if res.Code != 403 {
					t.Fatal(site, role, res.Code)
				}
				continue
			}
			if res.Code != 200 || res.Header().Get("Cache-Control") != "no-store" {
				t.Fatal(site, res.Body.String())
			}
			var body struct{ Data map[string]int }
			if json.Unmarshal(res.Body.Bytes(), &body) != nil || len(body.Data) != 2 || body.Data["matched"] > body.Data["total"] {
				t.Fatal(site, res.Body.String())
			}
			if site == "crm" {
				other := loginSite(t, a, "admin@suite.test", token(), site)
				before := request(a, "GET", path, nil, other...).Body.String()
				_, err := a.db.Exec("WITH RECURSIVE n(x) AS (VALUES(1) UNION ALL SELECT x+1 FROM n WHERE x<501) INSERT INTO crm_leads(id,organization_id,name,email,status) SELECT 'insight'||x,?,'Example',x||'@example.test','converted' FROM n", "org_test_"+space)
				if err != nil {
					t.Fatal(err)
				}
				initial := body.Data["matched"]
				if json.Unmarshal(request(a, "GET", path, nil, cookies...).Body.Bytes(), &body) != nil || body.Data["matched"] != initial+501 || request(a, "GET", path, nil, other...).Body.String() != before {
					t.Fatal("scope or pagination")
				}
			}
		}
	}
}
