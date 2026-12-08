#!/usr/bin/env node
/**
 * ImpulseMail Official Model Context Protocol (MCP) Server (Zero Dependencies).
 *
 * Environment:
 *   IMPULSEMAIL_API_KEY   - Full-scope (or send-scope) API key (required)
 *   IMPULSEMAIL_BASE_URL  - Optional API origin (default https://api.impulsemail.io)
 */
import { createInterface } from "node:readline";

export const DEFAULT_API_BASE_URL = "https://api.impulsemail.io";
export const SERVER_VERSION = "1.0.0";

function safePathSegment(val, label = "id") {
  const clean = String(val || "").trim();
  if (!clean || clean.length > 254 || clean.includes("..") || clean.includes("/") || clean.includes("\\")) {
    throw new TypeError(`Invalid ${label}`);
  }
  return encodeURIComponent(clean);
}

function safeDomain(domain) {
  const clean = String(domain || "").trim().replace(/\.+$/, "").toLowerCase();
  if (!clean || clean.length > 253 || !/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(clean)) {
    throw new TypeError("Invalid domain name");
  }
  return encodeURIComponent(clean);
}

function safeIntId(id, label = "id") {
  const n = Number(id);
  if (!Number.isInteger(n) || n <= 0) {
    throw new TypeError(`Invalid ${label}`);
  }
  return String(n);
}

export class McpApiClient {
  constructor({
    apiKey = process.env.IMPULSEMAIL_API_KEY || "",
    baseUrl = process.env.IMPULSEMAIL_BASE_URL || DEFAULT_API_BASE_URL,
    fetchImpl = globalThis.fetch,
    timeoutMs = 20000,
  } = {}) {
    this.apiKey = String(apiKey || "").trim();
    this.baseUrl = String(baseUrl || DEFAULT_API_BASE_URL).replace(/\/+$/, "").replace(/\/v1$/, "");
    this.fetchImpl = fetchImpl;
    this.timeoutMs = timeoutMs;
  }

  async request(method, path, body = undefined, extraHeaders = {}) {
    if (!this.apiKey) {
      throw new Error("IMPULSEMAIL_API_KEY is required.");
    }
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs);
    try {
      const headers = {
        Authorization: `Bearer ${this.apiKey}`,
        Accept: "application/json",
        "User-Agent": `impulsemail-mcp/${SERVER_VERSION}`,
        ...extraHeaders,
      };
      const init = { method, headers, signal: controller.signal };
      if (body !== undefined) {
        headers["Content-Type"] = "application/json";
        init.body = JSON.stringify(body);
      }
      const res = await this.fetchImpl(`${this.baseUrl}${path}`, init);
      const text = await res.text();
      let parsed = null;
      if (text) {
        try {
          parsed = JSON.parse(text);
        } catch {
          parsed = text;
        }
      }
      if (!res.ok) {
        const msg =
          (parsed && typeof parsed === "object" && (parsed.detail || parsed.error || parsed.message)) ||
          `HTTP ${res.status}`;
        throw new Error(`ImpulseMail API HTTP ${res.status}: ${msg}`);
      }
      return parsed;
    } finally {
      clearTimeout(timer);
    }
  }
}

export const MCP_TOOLS = [
  // ── Domains ──────────────────────────────────────────────────────────────
  {
    name: "list_domains",
    description: "List all configured sending domains with verification status, DKIM/Return-Path/DMARC alignment, List-Unsubscribe mode, and copy-ready DNS records.",
    inputSchema: { type: "object", properties: {} },
  },
  {
    name: "get_domain",
    description: "Get full details and copy-ready DNS records (Verification TXT, DKIM CNAME, Return-Path CNAME, DMARC TXT) for a specific sending domain.",
    inputSchema: {
      type: "object",
      required: ["domain"],
      properties: { domain: { type: "string", description: "Sending domain name (e.g. mail.example.com)" } },
    },
  },
  {
    name: "add_domain",
    description: "Register a new sending domain and return the required Verification TXT, DKIM CNAME, Return-Path CNAME, and DMARC TXT records.",
    inputSchema: {
      type: "object",
      required: ["domain"],
      properties: {
        domain: { type: "string", description: "Sending domain name to register" },
        list_unsub_mode: { type: "string", enum: ["off", "mailto", "oneclick"], default: "off" },
      },
    },
  },
  {
    name: "update_domain",
    description: "Update a sending domain's RFC 8058 List-Unsubscribe header mode (off, mailto, oneclick) or mark a verified domain as default sender.",
    inputSchema: {
      type: "object",
      required: ["domain"],
      properties: {
        domain: { type: "string" },
        list_unsub_mode: { type: "string", enum: ["off", "mailto", "oneclick"] },
        is_default: { type: "boolean" },
      },
    },
  },
  {
    name: "verify_domain",
    description: "Trigger an immediate live authoritative DNS verification check for a sending domain (Verification TXT, DKIM, Return-Path, DMARC).",
    inputSchema: {
      type: "object",
      required: ["domain"],
      properties: { domain: { type: "string" } },
    },
  },
  {
    name: "audit_domain",
    description: "Run a live deliverability and DNS readiness audit (0-100 score, DKIM, Return-Path, SPF lookup count, DMARC, MX, DNSBL) for a sending domain.",
    inputSchema: {
      type: "object",
      required: ["domain"],
      properties: { domain: { type: "string" } },
    },
  },
  {
    name: "delete_domain",
    description: "Remove a sending domain from the workspace and clean up its DKIM configuration.",
    inputSchema: {
      type: "object",
      required: ["domain"],
      properties: { domain: { type: "string" } },
    },
  },

  // ── Webhooks ─────────────────────────────────────────────────────────────
  {
    name: "list_webhooks",
    description: "List configured HTTPS webhook endpoints, subscribed event types, and delivery health (never returns signing secrets).",
    inputSchema: { type: "object", properties: {} },
  },
  {
    name: "create_webhook",
    description: "Create a signed HTTPS webhook endpoint (returns the one-time HMAC-SHA256 signing secret on creation).",
    inputSchema: {
      type: "object",
      required: ["url", "events"],
      properties: {
        url: { type: "string", description: "Public HTTPS endpoint URL" },
        events: {
          type: "array",
          items: {
            type: "string",
            enum: ["accepted", "delivered", "bounced", "deferred", "complained", "opened", "clicked", "suppressed", "unsubscribed", "rejected", "*"],
          },
        },
      },
    },
  },
  {
    name: "update_webhook",
    description: "Update a webhook endpoint's URL and/or subscribed events by ID.",
    inputSchema: {
      type: "object",
      required: ["webhook_id"],
      properties: {
        webhook_id: { type: "integer", minimum: 1 },
        url: { type: "string" },
        events: { type: "array", items: { type: "string" } },
      },
    },
  },
  {
    name: "test_webhook",
    description: "Send a signed test webhook event to an active webhook endpoint and report the HTTP status code.",
    inputSchema: {
      type: "object",
      required: ["webhook_id"],
      properties: {
        webhook_id: { type: "integer", minimum: 1 },
        event_type: { type: "string", default: "test" },
      },
    },
  },
  {
    name: "delete_webhook",
    description: "Delete a webhook endpoint by numeric ID.",
    inputSchema: {
      type: "object",
      required: ["webhook_id"],
      properties: { webhook_id: { type: "integer", minimum: 1 } },
    },
  },

  // ── Email Sending, Messages & Scheduling ─────────────────────────────────
  {
    name: "send_email",
    description: "Send (or schedule +60s..+72h) a transactional email via POST /v1/send. Supports inline html/text or stored template_slug + template_vars, custom tags, and safe zero-quota @sink.test testing (e.g. delivered@sink.test, bounced@sink.test).",
    inputSchema: {
      type: "object",
      required: ["from", "to"],
      properties: {
        from: { type: "string", description: "Verified sender address (e.g. hello@yourdomain.com)" },
        to: { type: "array", items: { type: "string" }, description: "Recipient email address(es)" },
        subject: { type: "string" },
        html: { type: "string" },
        text: { type: "string" },
        template_slug: { type: "string", description: "Optional stored template slug" },
        template_vars: { type: "object", description: "Variables for template_slug" },
        reply_to: { type: "string" },
        cc: { type: "array", items: { type: "string" } },
        bcc: { type: "array", items: { type: "string" } },
        scheduled_at: { type: "string", description: "Optional ISO-8601 UTC timestamp (+60s..+72h)" },
        tags: { type: "array", items: { type: "object" } },
        idempotency_key: { type: "string" },
      },
    },
  },
  {
    name: "get_message",
    description: "Inspect a message's delivery status, full SMTP event timeline, tags, and retained preview by message_uid.",
    inputSchema: {
      type: "object",
      required: ["message_uid"],
      properties: { message_uid: { type: "string", description: "Message UID (e.g. m_01abc...)" } },
    },
  },
  {
    name: "resend_email",
    description: "Resend a previously sent retained email as a fresh message by message_uid.",
    inputSchema: {
      type: "object",
      required: ["message_uid"],
      properties: { message_uid: { type: "string" } },
    },
  },
  {
    name: "list_scheduled",
    description: "List pending scheduled messages waiting in the dispatch queue.",
    inputSchema: { type: "object", properties: {} },
  },
  {
    name: "cancel_scheduled",
    description: "Cancel a pending scheduled message before dispatch by message_uid.",
    inputSchema: {
      type: "object",
      required: ["message_uid"],
      properties: { message_uid: { type: "string" } },
    },
  },

  // ── Events, Suppressions & DMARC ─────────────────────────────────────────
  {
    name: "list_events",
    description: "Query recent delivery events (accepted, delivered, bounced, deferred, complained, suppressed, opened, clicked) with optional type filter and cursor pagination.",
    inputSchema: {
      type: "object",
      properties: {
        type: { type: "string", description: "Optional event type filter (e.g. bounced, delivered, deferred)" },
        limit: { type: "integer", minimum: 1, maximum: 200, default: 50 },
        cursor: { type: "integer", minimum: 0 },
      },
    },
  },
  {
    name: "list_suppressions",
    description: "List or search suppressed recipient email addresses (hard bounces, complaints, unsubscribes, manual suppressions).",
    inputSchema: {
      type: "object",
      properties: {
        search: { type: "string", description: "Optional email substring filter" },
        limit: { type: "integer", minimum: 1, maximum: 200, default: 50 },
        cursor: { type: "integer", minimum: 0 },
      },
    },
  },
  {
    name: "add_suppression",
    description: "Manually add a recipient email address to the suppression list so future sends are blocked cleanly.",
    inputSchema: {
      type: "object",
      required: ["email"],
      properties: {
        email: { type: "string" },
        reason: { type: "string", default: "manual" },
      },
    },
  },
  {
    name: "remove_suppression",
    description: "Release a suppressed email address from the suppression list.",
    inputSchema: {
      type: "object",
      required: ["email"],
      properties: { email: { type: "string" } },
    },
  },
  {
    name: "get_dmarc_reports",
    description: "Query parsed DMARC aggregate alignment reports (pass rates, DKIM/SPF alignment, reporting mailbox providers).",
    inputSchema: {
      type: "object",
      properties: {
        domain: { type: "string", description: "Optional sending domain filter" },
        limit: { type: "integer", minimum: 1, maximum: 100, default: 30 },
      },
    },
  },

  // ── Templates ────────────────────────────────────────────────────────────
  {
    name: "list_templates",
    description: "List all saved Template Studio email templates.",
    inputSchema: { type: "object", properties: {} },
  },
  {
    name: "get_template",
    description: "Fetch a saved email template (subject, html, text) by slug.",
    inputSchema: {
      type: "object",
      required: ["slug"],
      properties: { slug: { type: "string" } },
    },
  },
  {
    name: "save_template",
    description: "Create or update a reusable email template with {{variable}} placeholders (max 256 KB).",
    inputSchema: {
      type: "object",
      required: ["slug", "subject"],
      properties: {
        slug: { type: "string", description: "Lowercase slug (a-z, 0-9, -, _)" },
        name: { type: "string" },
        subject: { type: "string" },
        html: { type: "string" },
        text: { type: "string" },
      },
    },
  },
  {
    name: "delete_template",
    description: "Delete a saved email template by slug.",
    inputSchema: {
      type: "object",
      required: ["slug"],
      properties: { slug: { type: "string" } },
    },
  },
];

export async function dispatchToolCall(client, name, args = {}) {
  switch (name) {
    // Domains
    case "list_domains":
      return client.request("GET", "/v1/domains");
    case "get_domain":
      return client.request("GET", `/v1/domains/${safeDomain(args.domain)}`);
    case "add_domain":
      return client.request("POST", "/v1/domains", {
        domain: args.domain,
        ...(args.list_unsub_mode ? { list_unsub_mode: args.list_unsub_mode } : {}),
      });
    case "update_domain": {
      const payload = {};
      if (args.list_unsub_mode !== undefined) payload.list_unsub_mode = args.list_unsub_mode;
      if (args.is_default !== undefined) payload.is_default = Boolean(args.is_default);
      return client.request("PATCH", `/v1/domains/${safeDomain(args.domain)}`, payload);
    }
    case "verify_domain":
      return client.request("POST", `/v1/domains/${safeDomain(args.domain)}/verify`, {});
    case "audit_domain":
      return client.request("GET", `/v1/domains/${safeDomain(args.domain)}/audit`);
    case "delete_domain":
      return client.request("DELETE", `/v1/domains/${safeDomain(args.domain)}`);

    // Webhooks
    case "list_webhooks":
      return client.request("GET", "/v1/webhooks");
    case "create_webhook":
      return client.request("POST", "/v1/webhooks", {
        url: args.url,
        events: Array.isArray(args.events) ? args.events : [],
      });
    case "update_webhook": {
      const payload = {};
      if (args.url !== undefined) payload.url = args.url;
      if (args.events !== undefined) payload.events = args.events;
      return client.request("PATCH", `/v1/webhooks/${safeIntId(args.webhook_id, "webhook_id")}`, payload);
    }
    case "test_webhook":
      return client.request("POST", `/v1/webhooks/${safeIntId(args.webhook_id, "webhook_id")}/test`, {
        event_type: args.event_type || "test",
      });
    case "delete_webhook":
      return client.request("DELETE", `/v1/webhooks/${safeIntId(args.webhook_id, "webhook_id")}`);

    // Sending & Messages
    case "send_email": {
      const payload = {
        from: args.from,
        to: Array.isArray(args.to) ? args.to : [String(args.to || "")],
      };
      for (const k of ["subject", "html", "text", "template_slug", "template_vars", "reply_to", "cc", "bcc", "scheduled_at", "tags"]) {
        if (args[k] !== undefined) payload[k] = args[k];
      }
      const extraHeaders = args.idempotency_key ? { "Idempotency-Key": String(args.idempotency_key) } : {};
      return client.request("POST", "/v1/send", payload, extraHeaders);
    }
    case "get_message":
      return client.request("GET", `/v1/messages/${safePathSegment(args.message_uid, "message_uid")}`);
    case "resend_email":
      return client.request("POST", `/v1/messages/${safePathSegment(args.message_uid, "message_uid")}/resend`, {});
    case "list_scheduled":
      return client.request("GET", "/v1/scheduled");
    case "cancel_scheduled":
      return client.request("DELETE", `/v1/messages/${safePathSegment(args.message_uid, "message_uid")}/schedule`);

    // Events, Suppressions & DMARC
    case "list_events": {
      const qs = new URLSearchParams({ limit: String(Math.max(1, Math.min(200, Number(args.limit) || 50))) });
      if (args.type) qs.set("type", String(args.type));
      if (args.cursor !== undefined) qs.set("cursor", String(Math.max(0, Number(args.cursor) || 0)));
      return client.request("GET", `/v1/events?${qs.toString()}`);
    }
    case "list_suppressions": {
      const qs = new URLSearchParams({ limit: String(Math.max(1, Math.min(200, Number(args.limit) || 50))) });
      if (args.search) qs.set("search", String(args.search));
      if (args.cursor !== undefined) qs.set("cursor", String(Math.max(0, Number(args.cursor) || 0)));
      return client.request("GET", `/v1/suppressions?${qs.toString()}`);
    }
    case "add_suppression":
      return client.request("POST", "/v1/suppressions", {
        email: args.email,
        reason: args.reason || "manual",
      });
    case "remove_suppression":
      return client.request("DELETE", `/v1/suppressions/${safePathSegment(args.email, "email")}`);
    case "get_dmarc_reports": {
      const qs = new URLSearchParams({ limit: String(Math.max(1, Math.min(100, Number(args.limit) || 30))) });
      if (args.domain) qs.set("domain", String(args.domain));
      return client.request("GET", `/v1/dmarc/reports?${qs.toString()}`);
    }

    // Templates
    case "list_templates":
      return client.request("GET", "/v1/templates");
    case "get_template":
      return client.request("GET", `/v1/templates/${safePathSegment(args.slug, "slug")}`);
    case "save_template":
      return client.request("POST", "/v1/templates", {
        slug: args.slug,
        name: args.name || args.slug,
        subject: args.subject,
        ...(args.html !== undefined ? { html: args.html } : {}),
        ...(args.text !== undefined ? { text: args.text } : {}),
      });
    case "delete_template":
      return client.request("DELETE", `/v1/templates/${safePathSegment(args.slug, "slug")}`);

    default:
      throw new Error(`Unknown tool: ${name}`);
  }
}

export async function handleJsonRpcMessage(msg, client) {
  if (!msg || typeof msg !== "object" || msg.jsonrpc !== "2.0") {
    return {
      jsonrpc: "2.0",
      id: msg?.id ?? null,
      error: { code: -32600, message: "Invalid Request" },
    };
  }
  const { id, method, params } = msg;
  if (method === "notifications/initialized") {
    return null;
  }
  try {
    if (method === "initialize") {
      return {
        jsonrpc: "2.0",
        id,
        result: {
          protocolVersion: "2024-11-05",
          capabilities: { tools: {} },
          serverInfo: { name: "impulsemail-mcp", version: SERVER_VERSION },
        },
      };
    }
    if (method === "tools/list") {
      return { jsonrpc: "2.0", id, result: { tools: MCP_TOOLS } };
    }
    if (method === "tools/call") {
      const data = await dispatchToolCall(client, params?.name, params?.arguments ?? {});
      return {
        jsonrpc: "2.0",
        id,
        result: {
          content: [{ type: "text", text: JSON.stringify(data, null, 2) }],
          isError: false,
        },
      };
    }
    return {
      jsonrpc: "2.0",
      id,
      error: { code: -32601, message: `Method not found: ${method}` },
    };
  } catch (err) {
    if (method === "tools/call") {
      return {
        jsonrpc: "2.0",
        id,
        result: {
          content: [{ type: "text", text: err instanceof Error ? err.message : String(err) }],
          isError: true,
        },
      };
    }
    return {
      jsonrpc: "2.0",
      id,
      error: { code: -32603, message: err instanceof Error ? err.message : String(err) },
    };
  }
}

const isMain = import.meta.url === `file://${process.argv[1]}`;
if (isMain) {
  const client = new McpApiClient();
  const rl = createInterface({ input: process.stdin, crlfDelay: Infinity });
  rl.on("line", async (line) => {
    const trimmed = line.trim();
    if (!trimmed) return;
    let parsed;
    try {
      parsed = JSON.parse(trimmed);
    } catch {
      process.stdout.write(
        JSON.stringify({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } }) + "\n",
      );
      return;
    }
    const resp = await handleJsonRpcMessage(parsed, client);
    if (resp !== null) {
      process.stdout.write(JSON.stringify(resp) + "\n");
    }
  });
}
