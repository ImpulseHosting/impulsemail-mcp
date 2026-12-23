# `@impulsemail/mcp`

Official zero-dependency **Model Context Protocol (MCP)** server for [ImpulseMail](https://impulsemail.io) — exposing **55 live tools** across sending, batching, Domain Shield (DMARC, Hosted MTA-STS & TLS-RPT), AI Deliverability Advisor (Google Postmaster v2 & Microsoft SNDS), Pre-Send Email Validation, Hybrid Placement Testing, Master Layouts & MJML/Visual Compilation, Preference Center, Webhooks & Delivery Replay, Reports, Credentials, Inbound Routes, Team RBAC, Templates, and Suppressions.

## Option 1: Hosted Remote OAuth 2.1 MCP (Live in the Claude Connectors Directory!)

**ImpulseMail is officially live in the Anthropic Claude Connectors Directory** — search **ImpulseMail** right inside Claude Connectors (or open [ImpulseMail in the Claude Directory](https://claude.ai/directory/04e3c593-9e75-4616-8d81-05e52224792c)) to connect with 1-click OAuth 2.1 (ImpulseID, Google, GitHub, Microsoft, or email link).

Or point ChatGPT, Cursor, VS Code, or Antigravity directly at our hosted Streamable HTTP server with **OAuth 2.1 PKCE** (no static API keys stored in config files):

```
https://mcp.impulsemail.io/mcp
```

- Discovery (RFC 9728 / RFC 8414): `https://mcp.impulsemail.io/.well-known/oauth-protected-resource`
- Dynamic Client Registration (RFC 7591): `https://mcp.impulsemail.io/oauth/register`
- Also accepts `Authorization: Bearer imk_...` for headless CI/automation clients.

### 1-Command Gemini CLI Extension

```bash
gemini extensions install https://github.com/ImpulseHosting/impulsemail-mcp
```

Then inside Gemini CLI run `/mcp auth impulsemail` to sign in with ImpulseID, Google, GitHub, Microsoft, or email link and connect all 55 tools + `GEMINI.md` context automatically.

## Option 2: Local `stdio` (Claude Code, Cursor, Codex, Windsurf)

```json
{
  "mcpServers": {
    "impulsemail": {
      "command": "npx",
      "args": ["-y", "@impulsemail/mcp"],
      "env": {
        "IMPULSEMAIL_API_KEY": "imk_..."
      }
    }
  }
}
```

## Option 3: Local Streamable HTTP Transport

```bash
IMPULSEMAIL_API_KEY="imk_..." npx -y @impulsemail/mcp --transport http --port 3333
# POST http://127.0.0.1:3333/mcp
```

## Security

- Untrusted external content tools (`get_message`, `list_events`, `get_dmarc_reports`, `get_shield_summary`, `get_mtasts_policy`, `list_tlsrpt_reports`, `get_deliverability_advisor`, etc.) wrap responses inside `<untrusted_data>` prompt-injection delimiters.
- Official MCP Registry ID: `io.github.ImpulseHosting/impulsemail-mcp`
- Docs: https://docs.impulsemail.io/developers/terraform-mcp
