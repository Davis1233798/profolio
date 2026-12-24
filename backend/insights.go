package main

import "net/http"

// Fixed projections only. Never accept a client-supplied field, tenant or filter.
var insightQueries = map[string]string{
	"mes":    "SELECT count(*), count(CASE WHEN scrapped_quantity>0 THEN 1 END) FROM mes_work_orders WHERE organization_id=?",
	"erp":    "SELECT count(*), count(CASE WHEN status='approved' THEN 1 END) FROM erp_purchase_orders WHERE organization_id=?",
	"pos":    "SELECT count(*), count(CASE WHEN EXISTS (SELECT 1 FROM pos_refunds r WHERE r.organization_id=s.organization_id AND r.original_sale_id=s.id) THEN 1 END) FROM pos_sales s WHERE s.organization_id=?",
	"crm":    "SELECT count(*), count(CASE WHEN status='converted' THEN 1 END) FROM crm_leads WHERE organization_id=?",
	"dining": "SELECT count(*), count(CASE WHEN status='cancelled' THEN 1 END) FROM dining_orders WHERE organization_id=?",
	"shop":   "SELECT count(*), count(CASE WHEN fulfillment_status='unfulfilled' THEN 1 END) FROM shop_orders WHERE organization_id=? AND payment_status='paid'",
}

func (a *App) insights(w http.ResponseWriter, r *http.Request, id *Identity, site string) {
	if r.Method != http.MethodGet {
		fail(w, 405, "GET required")
		return
	}
	grant := id.grant(site)
	query, exists := insightQueries[site]
	if !exists || grant == nil || grant.Scope != "back" || grant.Role != "admin" {
		fail(w, 403, "Workspace administrator required")
		return
	}
	var total, matched int64
	if err := a.db.QueryRowContext(r.Context(), query, id.OrganizationID).Scan(&total, &matched); err != nil {
		fail(w, 500, "Summary unavailable")
		return
	}
	ok(w, map[string]int64{"total": total, "matched": matched})
}
