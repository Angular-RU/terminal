# Angular Terminal

Render Angular components in a Node.js terminal. No browser, React or DOM emulator.

## Try the counter

Use Node.js 24.15+ and pnpm 11.25.0. The package is unpublished.

```sh
pnpm install --frozen-lockfile
pnpm demo
```

Press ↑ or ↓ to change the count. Ctrl+C restores your terminal.
Run `node dist/examples/demo.js > frame.txt` to capture one plain-text frame.

## How it works

```mermaid
flowchart TD
  K[Keyboard] --> S[Angular signals]
  S --> T[AOT template]
  T --> R[Renderer2]
  R --> N[In-memory nodes]
  N --> F{Output}
  F --> A[Interactive screen]
  F --> P[Plain text]
  F --> H[Test snapshot]
```

[Counter](examples/counter.ts) uses `inject(Terminal).onKey(...)` and
`<term-text color="cyan">Count {{ count() }}</term-text>`.
Compile with `ngc` and start with `bootstrapTerminalApplication(Counter)`.

## Tests

```sh
pnpm test
python3 tests/interactive.py  # Linux, after pnpm test
```

Use `{ headless: true }` to render in memory. Call `app.press({ name: 'up' })`,
await `app.whenStable()`, then inspect `app.text()`. Call `app.destroy()` when done.

## Limits

- Experimental. Angular 22.2.6 is pinned because [startup](src/platform.ts) uses
  two internal tokens for root injection and image diagnostics. A null style
  host satisfies Angular's document injection token.
- One interactive app per terminal. Each term-text adds a line. Long lines wrap
  and only the last screenful is visible. No CSS layout or DOM events.
- Colors are cyan, red, green and yellow. Set `NO_COLOR=1` to disable them.
