# EDITH AI Assistant

A responsive, cinematic AI chat app with an EDITH-inspired tactical HUD aesthetic. It works as a general-purpose assistant through the OpenAI Chat Completions API; the API key stays on the server and is never shipped to the browser.

## Run locally

Requires Node.js 18.17 or newer and an OpenAI API key.

```bash
# Set your key in the shell (do not put it in public files)
export OPENAI_API_KEY="your-api-key"

# Optional: select a model; defaults to gpt-4o-mini
export OPENAI_MODEL="gpt-4o-mini"

npm start
```

Then open [http://localhost:3000](http://localhost:3000). On PowerShell, set the key with `$env:OPENAI_API_KEY="your-api-key"` before running `npm start`.

## Features

- General-purpose AI chat with conversation context
- Responsive EDITH-inspired interface, quick prompts, and new-chat control
- Keyboard support: Enter to send, Shift+Enter for a newline, and Ctrl/Cmd+K for a new conversation
- Server-side API proxy so provider credentials are not exposed in the frontend
- No framework or runtime dependencies

## Configuration

| Environment variable | Purpose | Default |
| --- | --- | --- |
| `OPENAI_API_KEY` | Required API credential | — |
| `OPENAI_MODEL` | Chat model name | `gpt-4o-mini` |
| `PORT` | HTTP server port | `3000` |

The assistant is a fan-inspired interface and is not affiliated with Marvel or Sony. It does not have access to fictional EDITH systems, device controls, web browsing, or external tools. Do not commit API keys. For a public deployment, use HTTPS and configure appropriate hosting-level rate limits and secrets.
