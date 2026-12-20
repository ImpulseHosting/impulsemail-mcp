# @impulsemail/mcp

Official zero-dependency **Model Context Protocol (MCP)** server for [ImpulseMail](https://impulsemail.io). Connect Claude Code, Cursor, Codex, Antigravity, and Windsurf directly to your ImpulseMail workspace (or any self-hosted ImpulseMail server via `IMPULSEMAIL_BASE_URL`).

## Quick Start

Add to your MCP configuration (`claude_desktop_config.json`, `.cursor/mcp.json`, or Claude Code MCP settings):

```json
{
  "mcpServers": {
    "impulsemail": {
      "command": "npx",
      "args": ["-y", "@impulsemail/mcp"],
      "env": {
        "IMPULSEMAIL_API_KEY": "imk_your_full_scope_api_key",
        "IMPULSEMAIL_BASE_URL": "https://api.impulsemail.io"
      }
    }
  }
}
```

## Available Tools (30)

| Category | Tools |
| --- | --- |
| **Domains & DNS** | `list_domains`, `get_domain`, `add_domain`, `update_domain`, `verify_domain`, `audit_domain`, `delete_domain` |
| **Webhooks** | `list_webhooks`, `get_webhook`, `create_webhook`, `update_webhook`, `test_webhook`, `delete_webhook` |
| **Tracking Settings** | `get_tracking_settings`, `update_tracking_settings` |
| **Sending & Scheduling** | `send_email` (supports `@sink.test` & templates), `send_batch`, `get_message`, `resend_email`, `list_scheduled`, `cancel_scheduled` |
| **Deliverability & Compliance** | `list_events`, `list_suppressions`, `add_suppression`, `remove_suppression`, `get_dmarc_reports` |
| **Templates** | `list_templates`, `get_template`, `save_template`, `delete_template` |

## Documentation & Related Resources

- **Full Terraform & MCP Guide:** [docs.impulsemail.io/developers/terraform-mcp](https://docs.impulsemail.io/developers/terraform-mcp)
- **AI Agents, `SKILL.md` & OpenAPI 3.1:** [impulsemail.io/features/ai-agents-mcp](https://impulsemail.io/features/ai-agents-mcp) · [api.impulsemail.io/SKILL.md](https://api.impulsemail.io/SKILL.md)
- **Free Deliverability Tools:** [Live DNS Grader](https://impulsemail.io/tools/dns-check) · [BIMI SVG Tiny PS Converter](https://impulsemail.io/tools/bimi-converter) · [DMARC XML Viewer](https://impulsemail.io/tools/dmarc-viewer) · [SMTP Error Decoder](https://impulsemail.io/tools/smtp-codes)
- **Compare ImpulseMail vs. Postmark, SendGrid, Resend & Mailgun:** [impulsemail.io/compare](https://impulsemail.io/compare)

## Glama MCP Server Listing

[![ImpulseHosting/impulsemail-mcp MCP server](https://glama.ai/mcp/servers/ImpulseHosting/impulsemail-mcp/badges/score.svg)](https://glama.ai/mcp/servers/ImpulseHosting/impulsemail-mcp)

View the [impulsemail-mcp listing on Glama](https://glama.ai/mcp/servers/ImpulseHosting/impulsemail-mcp) to browse the server's tools, inspect its quality score, or test it online with [MCP Inspector](https://glama.ai/mcp/inspector).
