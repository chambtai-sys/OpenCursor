# Provider configuration

Select a provider and model in Settings. Keys entered there remain in the local server process until it exits. Each provider has its own key.

Environment variables can configure the server at launch.

| Provider ID | Key variable |
| --- | --- |
| `openai` | `OPENAI_API_KEY` |
| `gemini` | `GEMINI_API_KEY` or `GOOGLE_API_KEY` |
| `openrouter` | `OPENROUTER_API_KEY` |
| `anthropic` | `ANTHROPIC_API_KEY` |
| `mistral` | `MISTRAL_API_KEY` |
| `groq` | `GROQ_API_KEY` |
| `xai` | `XAI_API_KEY` |
| `custom` | `OPENAI_COMPATIBLE_API_KEY` |
| `ollama` | No key required |

Set `OPENCURSOR_PROVIDER` to a provider ID to select the initial provider. Set `OPENAI_MODEL` to override the OpenAI model. Other models and custom base URLs can be changed in Settings.

For Ollama, start the local server and install a vision model. The preset uses `http://localhost:11434/v1` and `qwen2.5vl:7b`. For custom services, enter a base URL such as `https://example.com/v1`. OpenCursor appends `/chat/completions` and sends a base64 image in the message.

Model support and pricing are controlled by each provider. If a model rejects image input or returns invalid JSON, select another vision-capable model.
