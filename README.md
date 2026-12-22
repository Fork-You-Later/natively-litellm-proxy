# Natively — LiteLLM Proxy

A local LLM provider plugin for the Natively app, delivered through the extension host's `llm-provider` capability. It routes requests through a self-hosted [LiteLLM](https://github.com/BerriAI/litellm) proxy, letting you reach many providers behind one OpenAI-compatible endpoint.

## What it is

- **Type:** `llm-provider`
- **Id:** `litellm-proxy`
- **Version:** 0.1.0
- **Requires Natively:** `>=3.3.1`
- **Permissions:** `network.localhost` (loopback only)
- **Entrypoint:** `dist/index.js`

## Install

Settings → Plugins → **Install from folder**, select this plugin folder. Natively reads `extension.json` and registers the provider; set the proxy base URL, API key, and model list under the plugin's settings.

## Configuration

From the plugin manifest (`extension.json`), the config block defines:

| Key | Default | Meaning |
| --- | --- | --- |
| `baseUrl` | `"http://127.0.0.1:4000/v1"` | LiteLLM proxy base URL (default LiteLLM port 4000) |
| `apiKey` | `""` | Proxy API key, if required |
| `models` | `["gpt-4o-mini", "llama-3.1-8b-instruct"]` | Models exposed through the proxy |

## Model & license

No bundled model weights — requests are forwarded to the proxy at `baseUrl`. No third-party model artifact is downloaded, so no additional model license applies.