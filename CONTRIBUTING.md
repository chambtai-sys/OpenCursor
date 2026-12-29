# Contributing

## Adding a provider

1. Add a preset in `providers.js` with a unique ID, label, default model, environment variable name, and adapter kind.
2. Reuse the `chat` kind for OpenAI-compatible Chat Completions endpoints. Add a request branch in `createSession` for a different wire format.
3. Send the latest screenshot and the action contract to the model. Return decisions through `parseDecision` so every action is validated.
4. Add mocked request and response tests in `providers.test.js`. Test error handling and avoid logging keys or screenshots.
5. Document the endpoint and model requirements in the README.

Run `node --test test.js providers.test.js` before submitting changes. Windows users can also run `node smoke-bridge.js` to verify local screen capture.
