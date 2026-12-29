# OpenCursor agent guide

## Project

OpenCursor is a Windows desktop agent. The local Node server is in `server.js`, provider adapters are in `providers.js`, and desktop input is handled by `bridge.ps1` and `Desktop.cs`. The browser workspace is in `index.html`, `app.js`, and `style.css`.

## Working on changes

- Read the relevant code and existing tests before editing.
- Keep provider credentials, screenshots, and local settings out of commits and logs.
- Validate all model-generated actions before executing desktop input.
- Run `npm test` for changes to the server or providers. On an interactive Windows desktop, `node smoke-bridge.js` checks screen capture locally.
- Update the README when setup, providers, or user-facing behavior changes.

## GitHub workflow

Use a feature branch and a pull request for proposed changes. Describe the change, tests run, and any limitations in the pull request. Keep merges, releases, and changes to repository visibility under the owner's control.
