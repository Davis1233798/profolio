package main

import (
	"context"
	"io"
	"net/http"
	"strings"
	"testing"
)

type aiMock func(*http.Request) (*http.Response, error)

func (f aiMock) RoundTrip(r *http.Request) (*http.Response, error) { return f(r) }
func TestCloudAdvice(t *testing.T) {
	t.Setenv("BIFROST_API_KEYS", "first-secret, second-secret,first-secret")
	t.Setenv("BIFROST_API_KEY", "")
	t.Setenv("LITELLM_API_KEYS", "lite-secret")
	t.Setenv("LITELLM_API_KEY", "")
	t.Setenv("BIFROST_MODEL", "test-model")
	t.Setenv("LITELLM_MODEL", "test-chat")
	t.Setenv("BIFROST_BASE_URL", "https://bf.test/v1")
	t.Setenv("LITELLM_BASE_URL", "https://lite.test")
	t.Setenv("AI_ANALYSIS_GATEWAY", "BIFROST")
	a := appForTest(t)
	owner := loginOwner(t, a)
	demo := loginSite(t, a, "admin@suite.test", token(), "mes")
	const path = "/api/owner/ai"
	for _, method := range []string{"GET", "POST"} {
		if request(a, method, path, nil).Code != 401 || request(a, method, path, nil, demo...).Code != 403 {
			t.Fatal("owner only")
		}
	}
	status := request(a, "GET", path, nil, owner)
	if status.Code != 200 || strings.Contains(status.Body.String(), "secret") || !strings.Contains(status.Body.String(), "\"ready\":true") {
		t.Fatal("config")
	}
	if request(a, "POST", path, map[string]string{"site": "crm", "provider": "LITELLM", "prompt": "x"}, owner).Code != 400 {
		t.Fatal("prompt accepted")
	}
	_, err := a.db.Exec("INSERT INTO crm_leads(id,organization_id,name,email,status) VALUES ('private-id',?,'private-name','private@example.test','converted')", ownerOrg)
	if err != nil {
		t.Fatal(err)
	}
	calls := 0
	a.ai.transport = aiMock(func(r *http.Request) (*http.Response, error) {
		calls++
		b, _ := io.ReadAll(r.Body)
		if strings.Contains(string(b), "private") || strings.Contains(string(b), "secret") || r.URL.RawQuery != "" {
			t.Fatal("leak")
		}
		data := `{"choices":[{"message":{"content":"ok"}}]}`
		code := 200
		if calls <= 3 {
			if r.URL.Host != "bf.test" || r.Header.Get("Authorization") != "Bearer "+[]string{"first-secret", "second-secret", "first-secret"}[calls-1] || !strings.Contains(string(b), "潛客") {
				t.Fatal("bifrost")
			}
		} else {
			if r.URL.String() != "https://lite.test/v1/chat/completions" || r.Header.Get("Authorization") != "Bearer lite-secret" || !strings.Contains(string(b), "test-chat") {
				t.Fatal("litellm")
			}
			data = "{\"choices\":[{\"message\":{\"content\":\"ok\"}}]}"
			if calls == 5 {
				code = 429
				data = "secret"
			}
		}
		return &http.Response{StatusCode: code, Body: io.NopCloser(strings.NewReader(data))}, nil
	})
	for _, p := range []string{"BIFROST", "BIFROST", "BIFROST", "LITELLM"} {
		t.Setenv("AI_ANALYSIS_GATEWAY", p)
		res := request(a, "POST", path, map[string]string{"site": "crm"}, owner)
		if res.Code != 200 || !strings.Contains(res.Body.String(), "\"answer\":\"ok\"") {
			t.Fatal(res.Code, res.Body.String())
		}
	}
	if text, e := a.ai.generate(context.Background(), "LITELLM", "sample"); e == nil || text != "" || calls != 5 {
		t.Fatal("retry or error leak")
	}
}

func TestPublicSamples(t *testing.T) {
	a := appForTest(t)
	for _, p := range []string{"LITELLM", "BIFROST"} {
		t.Setenv(p+"_BASE_URL", "https://"+strings.ToLower(p)+".test/v1")
		t.Setenv(p+"_MODEL", "openai/test")
		t.Setenv(p+"_API_KEYS", "test-secret")
		t.Setenv(p+"_API_KEY", "")
	}
	t.Setenv("AI_ANALYSIS_GATEWAY", "BIFROST")
	t.Setenv("AI_GUIDE_GATEWAY", "LITELLM")
	t.Setenv("AI_SUPPORT_GATEWAY", "LITELLM")
	calls := 0
	a.ai.transport = aiMock(func(r *http.Request) (*http.Response, error) {
		calls++
		b, _ := io.ReadAll(r.Body)
		host := "litellm.test"
		if strings.Contains(string(b), "200") {
			host = "bifrost.test"
		}
		if r.URL.Host != host || r.URL.Path != "/v1/chat/completions" || r.Header.Get("Authorization") != "Bearer test-secret" {
			t.Fatal("gateway")
		}
		return &http.Response{StatusCode: 200, Body: io.NopCloser(strings.NewReader(`{"choices":[{"message":{"content":"sample"}}]}`))}, nil
	})
	for _, task := range []string{"analysis", "guide", "support"} {
		for i := 0; i < 2; i++ {
			r := request(a, "POST", "/api/ai/sample", map[string]string{"task": task, "locale": "zh-TW"})
			if r.Code != 200 || !strings.Contains(r.Body.String(), "sample") {
				t.Fatal(r.Code, r.Body.String())
			}
		}
	}
	if request(a, "POST", "/api/ai/sample", map[string]string{"task": "guide", "locale": "en", "prompt": "test"}).Code != 400 || calls != 3 {
		t.Fatal("public input or cache")
	}
	t.Setenv("BIFROST_BASE_URL", "http://remote.test")
	if endpoint, _, _ := gatewayConfig("BIFROST"); endpoint != "" {
		t.Fatal("remote http")
	}
}

func TestAssistantDrafts(t *testing.T) {
	a := appForTest(t)
	owner := loginOwner(t, a)
	path := "/api/owner/assistant"
	t.Setenv("AI_GUIDE_GATEWAY", "BIFROST")
	t.Setenv("AI_SUPPORT_GATEWAY", "BIFROST")
	t.Setenv("BIFROST_API_KEYS", "test-key")
	t.Setenv("BIFROST_API_KEY", "")
	t.Setenv("BIFROST_BASE_URL", "https://test.example/v1")
	t.Setenv("BIFROST_MODEL", "openai/model")
	a.ai.transport = aiMock(func(r *http.Request) (*http.Response, error) {
		b, _ := io.ReadAll(r.Body)
		for _, s := range []string{`"role":"system"`, `"role":"user"`, "test question"} {
			if !strings.Contains(string(b), s) {
				t.Fatal("messages")
			}
		}
		return &http.Response{StatusCode: 200, Body: io.NopCloser(strings.NewReader(`{"choices":[{"message":{"content":"draft"}}]}`))}, nil
	})
	for _, task := range []string{"support", "guide"} {
		q := map[string]string{"task": task, "question": "test question"}
		if request(a, "POST", path, q).Code != 401 || request(a, "POST", path, q, owner).Code != 200 {
			t.Fatal(task)
		}
	}
	if request(a, "POST", path, map[string]string{"task": "analysis", "question": "test question"}, owner).Code != 400 {
		t.Fatal("wrong role")
	}
}
