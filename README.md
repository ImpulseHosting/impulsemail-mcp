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

## Available Tools (26)

| Category | Tools |
| --- | --- |
| **Domains & DNS** | `list_domains`, `get_domain`, `add_domain`, `update_domain`, `verify_domain`, `audit_domain`, `delete_domain` |
| **Webhooks** | `list_webhooks`, `create_webhook`, `update_webhook`, `test_webhook`, `delete_webhook` |
| **Sending & Scheduling** | `send_email` (supports `@sink.test` & templates), `get_message`, `resend_email`, `list_scheduled`, `cancel_scheduled` |
| **Deliverability & Compliance** | `list_events`, `list_suppressions`, `add_suppression`, `remove_suppression`, `get_dmarc_reports` |
| **Templates** | `list_templates`, `get_template`, `save_template`, `delete_template` |

## Documentation

Full guide: [https://docs.impulsemail.io/developers/terraform-mcp](https://docs.impulsemail.io/developers/terraform-mcp)
