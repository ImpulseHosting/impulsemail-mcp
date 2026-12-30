# `@impulsemail/mcp`

Official zero-dependency **Model Context Protocol (MCP)** server for [ImpulseMail](https://impulsemail.io) — exposing **55 live tools** across sending, batching, Domain Shield (DMARC, Hosted MTA-STS & TLS-RPT), AI Deliverability Advisor (Google Postmaster v2 & Microsoft SNDS), Pre-Send Email Validation, Hybrid Placement Testing, Master Layouts & MJML/Visual Compilation, Preference Center, Webhooks & Delivery Replay, Reports, Credentials, Inbound Routes, Team RBAC, Templates, and Suppressions.

**Links:** [MCP Overview](https://impulsemail.io/mcp) · [Claude Connectors Directory](https://claude.ai/directory/impulsemail) · [Homepage](https://impulsemail.io) · [Docs](https://docs.impulsemail.io/developers/terraform-mcp) · [llms.txt](https://impulsemail.io/llms.txt)

[![ImpulseMail MCP server](https://glama.ai/mcp/servers/ImpulseHosting/impulsemail-mcp/badges/score.svg)](https://glama.ai/mcp/servers/ImpulseHosting/impulsemail-mcp)

> **Domain Shield Free (`$0/mo`):** Includes 3 domains with DMARC report monitoring, Hosted MTA-STS, TLS-RPT, and MCP diagnostics with no credit card required.

## Option 1: Hosted Remote OAuth 2.1 MCP (Live in the Claude Connectors Directory!)

**ImpulseMail is officially live in the Anthropic Claude Connectors Directory** — search **ImpulseMail** right inside Claude Connectors (or open [claude.ai/directory/impulsemail](https://claude.ai/directory/impulsemail)) to connect with 1-click OAuth 2.1 (ImpulseID, Google, GitHub, Microsoft, or email link).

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

## Glama MCP Server

You can browse all 55 tools, inspect the security and quality rating, and test this server online using [MCP Inspector](https://glama.ai/mcp/inspector) on the official [ImpulseMail MCP Glama listing](https://glama.ai/mcp/servers/ImpulseHosting/impulsemail-mcp):

<a href="https://glama.ai/mcp/servers/ImpulseHosting/impulsemail-mcp">
  <img width="380" height="200" src="https://glama.ai/mcp/servers/ImpulseHosting/impulsemail-mcp/badge" alt="ImpulseMail MCP server" />
</a>

## How ImpulseMail MCP Compares (2026)

| Platform | Hosted OAuth 2.1 MCP | Claude Connectors Directory | Included DMARC + MTA-STS | Starting Price |
|---|---|---|---|---|
| **ImpulseMail** | `https://mcp.impulsemail.io/mcp` (55 tools + `stdio`) | **Live** (`claude.ai/directory/impulsemail`) | Yes (**Domain Shield Free** for 3 domains) | `$0/mo` Free · `$10/mo` for 50k emails |
| **Postmark** | Community wrappers | No | Paid DMARC Digests add-on | `$15/mo` for 10k emails |
| **Resend** | Official `stdio` MCP | No | No built-in DMARC / MTA-STS hosting | `$20/mo` for 50k emails |
| **SendGrid** | Community wrappers | No | No built-in DMARC / MTA-STS hosting | `$19.95/mo` for 50k emails |

## Guides & Comparisons

- [ImpulseMail MCP Server Overview & Setup](https://impulsemail.io/mcp)
- [Best Postmark Alternatives (2026)](https://impulsemail.io/compare/best-postmark-alternatives)
- [Best Transactional SMTP Relay Services (2026)](https://impulsemail.io/compare/best-smtp-relay-services)
- [Best DMARC Monitoring & Hosted MTA-STS Tools (2026)](https://impulsemail.io/compare/best-dmarc-monitoring-tools)
