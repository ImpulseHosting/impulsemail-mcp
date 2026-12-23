#!/usr/bin/env node
/**
 * ImpulseMail Official Model Context Protocol (MCP) Server (Zero Dependencies).
 *
 * Transports:
 *   stdio (default)                  npx -y @impulsemail/mcp
 *   Streamable HTTP (local/self-host) npx -y @impulsemail/mcp --transport http --port 3333
 *
 * Hosted Remote OAuth 2.1 MCP:
 *   https://mcp.impulsemail.io/mcp
 *
 * Environment:
 *   IMPULSEMAIL_API_KEY   - Full-scope (or send-scope) API key
 *   IMPULSEMAIL_BASE_URL  - Optional API origin (default https://api.impulsemail.io)
 */
import { realpathSync } from "node:fs";
import { createServer } from "node:http";
import { createInterface } from "node:readline";
import { fileURLToPath } from "node:url";

import {
  DEFAULT_API_BASE_URL,
  SERVER_VERSION,
  McpApiClient,
  UNTRUSTED_CONTENT_TOOLS,
  MCP_TOOLS,
  dispatchToolCall,
  handleJsonRpcMessage,
} from "./core.mjs";

export {
  DEFAULT_API_BASE_URL,
  SERVER_VERSION,
  McpApiClient,
  UNTRUSTED_CONTENT_TOOLS,
  MCP_TOOLS,
  dispatchToolCall,
  handleJsonRpcMessage,
};

/**
 * Start a local Streamable HTTP MCP server (JSON-RPC 2.0 on POST /mcp + GET /healthz).
 */
export function startStreamableHttpServer({
  port = 3333,
  host = "127.0.0.1",
  defaultClient = new McpApiClient(),
} = {}) {
  const server = createServer(async (req, res) => {
    const url = new URL(req.url || "/", `http://${host}:${port}`);
    if (req.method === "GET" && url.pathname === "/healthz") {
      res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
      res.end(JSON.stringify({ ok: true, server: "impulsemail-mcp", version: SERVER_VERSION, tools: MCP_TOOLS.length }));
      return;
    }
    if (url.pathname !== "/mcp") {
      res.writeHead(404, { "Content-Type": "application/json; charset=utf-8" });
      res.end(JSON.stringify({ error: "Not found. POST JSON-RPC 2.0 messages to /mcp." }));
      return;
    }
    if (req.method !== "POST") {
      res.writeHead(405, { Allow: "POST", "Content-Type": "application/json; charset=utf-8" });
      res.end(JSON.stringify({ error: "Method Not Allowed. Use POST /mcp." }));
      return;
    }

    const chunks = [];
    let total = 0;
    for await (const chunk of req) {
      total += chunk.length;
      if (total > 1024 * 1024) {
        res.writeHead(413, { "Content-Type": "application/json; charset=utf-8" });
        res.end(JSON.stringify({ jsonrpc: "2.0", id: null, error: { code: -32600, message: "Payload too large" } }));
        return;
      }
      chunks.push(chunk);
    }

    let parsed;
    try {
      parsed = JSON.parse(Buffer.concat(chunks).toString("utf8"));
    } catch {
      res.writeHead(400, { "Content-Type": "application/json; charset=utf-8" });
      res.end(JSON.stringify({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } }));
      return;
    }

    const auth = String(req.headers.authorization || "");
    const bearer = auth.toLowerCase().startsWith("bearer ") ? auth.slice(7).trim() : "";
    const client = bearer
      ? new McpApiClient({ apiKey: bearer, baseUrl: defaultClient.baseUrl, fetchImpl: defaultClient.fetchImpl })
      : defaultClient;

    if (Array.isArray(parsed)) {
      const replies = [];
      for (const item of parsed) {
        const out = await handleJsonRpcMessage(item, client);
        if (out !== null) replies.push(out);
      }
      if (replies.length === 0) {
        res.writeHead(202);
        res.end();
        return;
      }
      res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
      res.end(JSON.stringify(replies));
      return;
    }

    const resp = await handleJsonRpcMessage(parsed, client);
    if (resp === null) {
      res.writeHead(202);
      res.end();
      return;
    }
    res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
    res.end(JSON.stringify(resp));
  });

  return new Promise((resolvePromise, rejectPromise) => {
    server.on("error", rejectPromise);
    server.listen(port, host, () => resolvePromise(server));
  });
}

let isMain = false;
if (process.argv[1]) {
  try {
    isMain = realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url));
  } catch {
    isMain = import.meta.url === `file://${process.argv[1]}`;
  }
}

if (isMain) {
  const argv = process.argv.slice(2);
  let transport = "stdio";
  let port = Number(process.env.PORT || 3333);
  let host = String(process.env.HOST || "127.0.0.1");
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === "--transport" && argv[i + 1]) transport = argv[++i];
    else if (argv[i].startsWith("--transport=")) transport = argv[i].slice("--transport=".length);
    else if (argv[i] === "--port" && argv[i + 1]) port = Number(argv[++i]);
    else if (argv[i].startsWith("--port=")) port = Number(argv[i].slice("--port=".length));
    else if (argv[i] === "--host" && argv[i + 1]) host = argv[++i];
  }

  const client = new McpApiClient();
  if (transport === "http" || transport === "streamable-http") {
    startStreamableHttpServer({ port, host, defaultClient: client }).then(() => {
      process.stderr.write(`ImpulseMail MCP v${SERVER_VERSION} Streamable HTTP listening at http://${host}:${port}/mcp\n`);
    });
  } else {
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
}
