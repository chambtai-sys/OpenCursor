<p align="center">
  <img src="docs/banner.svg" alt="OpenCursor desktop agent" width="100%">
</p>

<p align="center">
  <strong>Windows desktop automation · Multiple AI providers · MIT License</strong>
</p>

OpenCursor is a free, open-source desktop agent for Windows. Describe a task in text or by voice, choose an AI provider, and follow the agent’s proposed actions in a local workspace.

## Features

- **Desktop control** — Screenshot-based mouse, keyboard, scrolling, and drag actions.
- **Provider choice** — OpenAI, Google AI Studio, OpenRouter, Anthropic, Mistral, Groq, xAI, Ollama, and custom OpenAI-compatible endpoints.
- **Action review** — Approve proposed actions, send guidance, or stop a task.
- **Visual setup** — Per-user Windows installer with optional desktop shortcut and first-run guidance.
- **Local workspace** — Credentials entered in Settings stay in server memory for the current session.

## Install on Windows

Download **OpenCursor-Setup.exe** from the repository’s Releases page when a release is available. Run it, review the MIT license, and choose an installation folder. The installer includes a Node.js runtime and installs for the current user without administrator rights.

The installer is unsigned. Windows may display a publisher warning. Review the release source and checksum before deciding whether to run it.

After installation, launch OpenCursor from the Start menu. The first-run guide explains provider setup. Open **Settings**, select a provider and model, and enter your API key if needed. Return to **Desktop**, enter a task, and switch to the target application within five seconds.

## Provider setup

| Provider | API |
| --- | --- |
| OpenAI | Responses API with native computer tool |
| Google AI Studio | Gemini GenerateContent |
| OpenRouter | Vision Chat Completions |
| Anthropic | Claude Messages |
| Mistral and Groq | Vision Chat Completions |
| xAI | Responses API with image input |
| Ollama | Local OpenAI-compatible server |
| Custom | OpenAI-compatible Chat Completions endpoint |

Choose a vision-capable model that can return JSON. Model availability varies by account. Ollama can run without a key. Custom endpoints require HTTPS, except for localhost.

Keys can also be supplied through environment variables. See [provider configuration](docs/providers.md) for details.

## Privacy and control

Screenshots are sent to the selected provider during tasks. They may contain private information. Keep secrets off screen and leave action review enabled for sensitive work. Automatic execution can interact with any visible app. Stop prevents subsequent actions, although the current input may finish first.

Voice input uses browser speech recognition and may contact the browser provider’s speech service. Cloud AI usage can incur separate charges. OpenCursor itself is free under the MIT License.

This independent prototype uses screenshot-based turns and controls the primary display. Model judgments can be imperfect. It is not affiliated with any AI provider.

## Build from source

For development, install Node.js 20 or newer and Windows PowerShell, then run

```sh
npm test
node launcher.js
```

No npm dependencies are required. To build the standalone Windows x64 installer, run

```sh
node installer/build.js
```

The build requires Windows, .NET Framework’s C# compiler, `tar.exe`, and `curl.exe`. It downloads a pinned Node.js archive and verifies its SHA-256. The output is `dist/OpenCursor-Setup.exe`. Use `--archive=path` for a previously downloaded archive and `--output=path` to change the destination.

For a local screen-capture check, run `node smoke-bridge.js` on an unlocked Windows desktop. Tests use mocked provider responses and do not require API keys.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for provider changes and testing. Coding agents can refer to [AGENTS.md](AGENTS.md). GitHub Actions runs the test suite on Windows and Linux.

## License

OpenCursor is available under the [MIT License](LICENSE). The bundled Node.js runtime includes its own license notices.

For MacOS and Linux soon!
