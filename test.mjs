import test from "node:test";
import assert from "node:assert/strict";
import { MCP_TOOLS, McpApiClient, handleJsonRpcMessage } from "./server.mjs";

function makeMockClient(handler) {
  const calls = [];
  const client = new McpApiClient({
    apiKey: "imk_test_key_1234567890",
    baseUrl: "https://api.example.test/v1",
    fetchImpl: async (url, init) => {
      calls.push({ url, method: init.method, headers: init.headers, body: init.body ? JSON.parse(init.body) : undefined });
      const out = handler(url, init);
      return new Response(JSON.stringify(out.body ?? {}), {
        status: out.status ?? 200,
        headers: { "Content-Type": "application/json" },
      });
    },
  });
  return { client, calls };
}

test("initialize and tools/list expose all 26 ImpulseMail MCP tools", async () => {
  const { client } = makeMockClient(() => ({ body: {} }));
  const init = await handleJsonRpcMessage({ jsonrpc: "2.0", id: 1, method: "initialize" }, client);
  assert.equal(init.result.serverInfo.name, "impulsemail-mcp");
  assert.equal(init.result.protocolVersion, "2024-11-05");

  const list = await handleJsonRpcMessage({ jsonrpc: "2.0", id: 2, method: "tools/list" }, client);
  assert.equal(list.result.tools.length, 26);
  assert.equal(MCP_TOOLS.length, 26);
});

test("domain, webhook, template, suppression, and send tools map to exact /v1 routes", async () => {
  const { client, calls } = makeMockClient(() => ({ body: { ok: true } }));

  const invocations = [
    ["list_domains", {}],
    ["add_domain", { domain: "Mail.Acme.Example.", list_unsub_mode: "oneclick" }],
    ["verify_domain", { domain: "acme.example" }],
    ["audit_domain", { domain: "acme.example" }],
    ["create_webhook", { url: "https://hooks.acme.example/mail", events: ["delivered", "bounced"] }],
    ["test_webhook", { webhook_id: 9, event_type: "delivered" }],
    ["send_email", { from: "hi@acme.example", to: ["delivered@sink.test"], subject: "Hello", text: "Hi", idempotency_key: "idem-1" }],
    ["list_events", { type: "bounced", limit: 20 }],
    ["remove_suppression", { email: "user@example.com" }],
    ["save_template", { slug: "welcome", subject: "Welcome {{name}}", html: "<p>Hi</p>" }],
    ["get_dmarc_reports", { domain: "acme.example", limit: 10 }],
  ];

  for (let i = 0; i < invocations.length; i++) {
    const [name, args] = invocations[i];
    const res = await handleJsonRpcMessage(
      { jsonrpc: "2.0", id: i + 10, method: "tools/call", params: { name, arguments: args } },
      client,
    );
    assert.equal(res.result.isError, false, `tool ${name} failed: ${res.result.content[0].text}`);
  }

  assert.equal(calls[0].url, "https://api.example.test/v1/domains");
  assert.equal(calls[1].method, "POST");
  assert.equal(calls[2].url, "https://api.example.test/v1/domains/acme.example/verify");
  assert.equal(calls[3].url, "https://api.example.test/v1/domains/acme.example/audit");
  assert.equal(calls[4].url, "https://api.example.test/v1/webhooks");
  assert.equal(calls[5].url, "https://api.example.test/v1/webhooks/9/test");
  assert.equal(calls[6].headers["Idempotency-Key"], "idem-1");
  assert.equal(calls[7].url, "https://api.example.test/v1/events?limit=20&type=bounced");
  assert.equal(calls[8].url, "https://api.example.test/v1/suppressions/user%40example.com");
  assert.equal(calls[9].url, "https://api.example.test/v1/templates");
  assert.equal(calls[10].url, "https://api.example.test/v1/dmarc/reports?limit=10&domain=acme.example");
});

test("rejects invalid domain / traversal segments and surfaces API errors cleanly", async () => {
  const { client } = makeMockClient(() => ({ status: 403, body: { error: "insufficient_scope", detail: "Full key required" } }));

  const badDom = await handleJsonRpcMessage(
    { jsonrpc: "2.0", id: 1, method: "tools/call", params: { name: "get_domain", arguments: { domain: "../etc/passwd" } } },
    client,
  );
  assert.equal(badDom.result.isError, true);
  assert.match(badDom.result.content[0].text, /Invalid domain/);

  const apiErr = await handleJsonRpcMessage(
    { jsonrpc: "2.0", id: 2, method: "tools/call", params: { name: "list_domains", arguments: {} } },
    client,
  );
  assert.equal(apiErr.result.isError, true);
  assert.match(apiErr.result.content[0].text, /HTTP 403: Full key required/);
});
