# CLAUDE.md — Canvas Loop Framecapper

This file describes the codebase for AI assistants (Claude Code and similar tools). Read this before making changes.

## What This Project Is

**Canvas Loop Framecapper** is two things in one repo:

1. **An npm package** (`@tuomashatakka/canvas-loop-framecapper`) — a tiny React library providing a `requestAnimationFrame` loop with cappable FPS, published to the GitHub npm registry. The public API lives entirely in `lib/frameLoopManager.ts`.
2. **A demo/docs site** (`App.tsx` + `components/`) — a React app deployed to GitHub Pages that documents the package and lets visitors try a live canvas timer.

## Development Commands

```bash
npm run dev        # Start Vite dev server at http://localhost:3000
npm run build      # Build the demo app → dist/ (used by GitHub Pages)
npm run build:lib  # Build the npm package → dist/ (ESM + CJS + .d.ts)
npm run preview    # Serve the production demo app locally
```

`prepublishOnly` automatically runs `build:lib` before `npm publish`.

No test runner is configured. There is no lint script in `package.json`.

## Tech Stack

| Layer | Tool | Version |
|---|---|---|
| Framework | React | 19.1.1 |
| Language | TypeScript | 5.8.2 |
| Build | Vite | 6.2.0 |
| Declarations | vite-plugin-dts | 4.5.x |
| Styling | Tailwind CSS (CDN) | via `index.html` |
| React JSX | `react-jsx` automatic runtime | — |

Tailwind is loaded via CDN in `index.html` — there is no PostCSS or `tailwind.config.js`. Do not add a build-time Tailwind setup unless explicitly asked.

## Repository Structure

```
/
├── lib/
│   └── frameLoopManager.ts  # ← THE PACKAGE. Core singleton + React hooks.
│
├── index.ts                 # Package entry — re-exports from lib/ only
│
├── components/              # Demo app only — NOT part of the package
│   ├── TimerCanvas.tsx      # Canvas rendering with double-buffering
│   ├── LoopControls.tsx     # Play / Pause / Reset + FPS slider
│   ├── LoopManager.tsx      # Context provider (unused — see below)
│   └── Modal.tsx            # Animated modal wrapper
├── contexts/
│   └── LoopContext.tsx      # React Context type definition (unused)
├── hooks/
│   └── useLoop.ts           # useLoop hook (unused)
│
├── App.tsx                  # Demo/docs landing page
├── index.tsx                # ReactDOM.createRoot entry point
├── index.html               # HTML shell (includes Tailwind CDN)
├── types.ts                 # Shared TypeScript types (used by demo only)
│
├── vite.config.ts           # App build config (port 3000, GitHub Pages base)
├── vite.lib.config.ts       # Library build config (ESM + CJS + dts)
├── tsconfig.json            # TS config for bundler/dev use
├── tsconfig.lib.json        # TS config scoped to lib/ for declaration emit
├── package.json
└── .github/
    └── workflows/
        ├── publish.yml      # Publishes to GitHub npm registry on v* tag push
        └── pages.yml        # Deploys demo app to GitHub Pages on push to main
```

## Package Public API (`lib/frameLoopManager.ts`)

This is the only file that ships in the package. Do not add imports from `components/`, `contexts/`, or `hooks/` to `index.ts`.

```ts
// Global singleton — use imperatively from anywhere
export const frameLoopManager: FrameLoopManager;

// Register a per-frame render/side-effect callback (async, deferred)
export const useFrameLoop: (callback: (manager: FrameLoopManager) => void) => void;

// Subscribe a component to pause/FPS state changes; returns the manager
export const useFrameLoopManager: () => FrameLoopManager;
```

### `FrameLoopManager` key members

| Member | Type | Notes |
|---|---|---|
| `totalTime` | `number` | Seconds elapsed while running |
| `deltaTime` | `number` | Seconds elapsed last frame |
| `isPaused` | `boolean` | Read-only intent; mutated by `resume()`/`pause()`/`reset()` |
| `resume()` | method | Starts advancing time |
| `pause()` | method | Stops advancing time; loop keeps running |
| `reset()` | method | Zeroes time **and** sets `isPaused = true` |
| `setFixedFrameRate(fps)` | method | `0` = uncapped |
| `getFramerate()` | method | Returns current cap |

Key design decisions:
- **The loop always runs** when any callbacks are registered (even while paused). Pausing skips callback execution but keeps `rAF` alive to avoid re-start latency.
- **Fixed frame rate** uses an accumulator: `_elapsedTimeAccumulator` builds up real elapsed ms. Callbacks fire only when it exceeds `_msPerFrame`.
- **Two callback sets**: `_syncCallbacks` run synchronously each frame; `_asyncCallbacks` are deferred via `Promise.resolve().then(...)`. `useFrameLoop` registers to `_asyncCallbacks`.
- **React integration**: `subscribe()` + `useSyncExternalStore` — `useFrameLoopManager` triggers re-renders when `isPaused` or frame rate changes, not every frame.

## Demo App (`App.tsx` + `components/`)

`App.tsx` is the GitHub Pages landing page. It documents the package (install command, API reference, how-it-works) and embeds a live canvas timer demo in a modal.

### `components/TimerCanvas.tsx` — Double-Buffered Canvas

Two `<canvas>` elements: one visible, one hidden (`aria-hidden`). Each frame, the timer text is drawn to the hidden canvas, then copied to the visible one via `drawImage`. Prevents partial-frame flicker.

Uses `useFrameLoop` and reads `manager.totalTime` (seconds, floating-point). Time is formatted as `MM:SS:mmm`.

### `components/LoopControls.tsx`

Uses `useFrameLoopManager()` to subscribe to state and calls `frameLoopManager.resume()`, `.pause()`, `.reset()`, `.setFixedFrameRate()`. FPS slider range is `0–120`; `0` = uncapped.

### `App.tsx`

Sets `frameLoopManager.setFixedFrameRate(60)` once on mount. Controls modal open/close state. Contains the package documentation inline (no separate docs site).

## Known Dead Code (Do Not Remove Without Discussion)

| File | Status | Notes |
|---|---|---|
| `components/LoopManager.tsx` | Unused | Alternative context-based loop implementation |
| `contexts/LoopContext.tsx` | Unused | React context type for the above |
| `hooks/useLoop.ts` | Unused | Hook consuming the above context |

These exist as an alternative approach that was not wired up. They are intentional artifacts of the demo.

## Build Separation

There are two distinct builds:

| Command | Config | Output | Purpose |
|---|---|---|---|
| `npm run build` | `vite.config.ts` | `dist/` | GitHub Pages demo app |
| `npm run build:lib` | `vite.lib.config.ts` | `dist/` | npm package (ESM + CJS + `.d.ts`) |

Both write to `dist/` — **never commit `dist/`**. The npm package is published from CI; the demo app is deployed from CI. Neither is committed to the repository.

The app build sets `base: '/canvas-loop-framecapper/'` when the env var `GITHUB_PAGES=true` is set (done automatically by the `pages.yml` workflow). Locally it uses `base: '/'`.

## Publishing

**npm package**: Push a `v*` tag (e.g. `v1.0.1`) to trigger `publish.yml`. It runs `npm publish` which triggers `prepublishOnly` → `build:lib`. The `publishConfig` in `package.json` and the `.npmrc` scope mapping point to `https://npm.pkg.github.com`.

**GitHub Pages**: Any push to `main` triggers `pages.yml`, which builds the demo app with `GITHUB_PAGES=true` and deploys `dist/` to the `github-pages` environment.

## Path Alias

`@/` resolves to the repository root. Use it for imports deeper than one level.

```ts
import { frameLoopManager } from '@/lib/frameLoopManager';
```

## TypeScript Conventions

- `tsconfig.json` targets ES2022 with `"moduleResolution": "bundler"` — no `.js` extensions needed.
- `tsconfig.lib.json` extends it but disables `allowImportingTsExtensions` and enables `emitDeclarationOnly` for the declaration build.
- Components use `React.FC<Props>` with explicit prop interfaces above the component.
- Refs storing canvas contexts are typed `useRef<CanvasRenderingContext2D | null>(null)` with null-checks before use.
- `FrameLoopManager` uses `private _` prefix for internals, plain `public` for the API surface.

## Accessibility Conventions

- The visible `<canvas>` has `role="timer"` and `aria-label`.
- The hidden canvas has `aria-hidden="true"`.
- The modal close button has an `aria-label`.
- Keep these attributes when modifying those components.

## What to Watch Out For

1. **`useFrameLoop` vs `useFrameLoopManager`**: `useFrameLoop` registers a per-frame callback (for rendering). `useFrameLoopManager` subscribes to state changes (for React re-renders). Do not confuse them.
2. **`_asyncCallbacks` vs `_syncCallbacks`**: Canvas draws are async (via `useFrameLoop`). Putting heavy work in `_syncCallbacks` blocks the rAF callback.
3. **`reset()` sets `isPaused = true`**: After a reset the user must explicitly call `resume()`.
4. **`dist/` is not committed**: Both CI workflows write to `dist/` but it is in `.gitignore`. Don't commit it.
5. **Tailwind via CDN**: New utility classes work immediately. Build-time purging is not configured.
6. **No error boundary**: Canvas context failures silently no-op due to null checks but are not surfaced to the user.
