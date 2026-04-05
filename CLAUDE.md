# CLAUDE.md — Canvas Loop Framecapper

This file describes the codebase for AI assistants (Claude Code and similar tools). Read this before making changes.

## What This Project Is

**Canvas Loop Framecapper** is a React + TypeScript demo application that renders an animation timer on an HTML5 canvas inside a modal dialog. Its primary purpose is to demonstrate:

- `requestAnimationFrame`-based animation loops with fixed frame rate capping
- Double-buffered canvas rendering (prevents flicker)
- A singleton manager pattern for animation state integrated with React via `useSyncExternalStore`
- Custom React hooks for subscribing to the animation loop

## Development Commands

```bash
npm run dev      # Start Vite dev server at http://localhost:3000
npm run build    # Production build → dist/
npm run preview  # Serve the production build locally
```

No test runner is configured. There is no lint script in `package.json`.

## Tech Stack

| Layer | Tool | Version |
|---|---|---|
| Framework | React | 19.1.1 |
| Language | TypeScript | 5.8.2 |
| Build | Vite | 6.2.0 |
| Styling | Tailwind CSS (CDN) | via `index.html` |
| React JSX | `react-jsx` automatic runtime | — |

Tailwind is loaded via CDN in `index.html` — there is no PostCSS or `tailwind.config.js`. Do not add a build-time Tailwind setup unless explicitly asked.

## Repository Structure

```
/
├── components/
│   ├── TimerCanvas.tsx      # Canvas rendering with double-buffering
│   ├── LoopControls.tsx     # Play / Pause / Reset + FPS slider
│   ├── LoopManager.tsx      # Context provider (currently unused — see below)
│   └── Modal.tsx            # Animated modal wrapper
├── contexts/
│   └── LoopContext.tsx      # React Context type definition (currently unused)
├── hooks/
│   └── useLoop.ts           # useLoop hook consuming LoopContext (currently unused)
├── lib/
│   └── frameLoopManager.ts  # Core singleton — the heart of the app
├── App.tsx                  # Root component; sets 60 FPS on mount
├── index.tsx                # ReactDOM.createRoot entry point
├── index.html               # HTML shell (includes Tailwind CDN)
├── types.ts                 # Shared TypeScript types
├── vite.config.ts           # Vite config (port 3000, alias @/ → root)
├── tsconfig.json            # TS config (ES2022, bundler resolution)
├── package.json
└── metadata.json            # Human-readable project metadata
```

## Core Architecture

### `lib/frameLoopManager.ts` — The Singleton

This is the most critical file. `FrameLoopManager` is a singleton class (`export const frameLoopManager`) that owns the `requestAnimationFrame` loop.

Key design decisions:
- **The loop always runs** when any callbacks are registered (even while paused). Pausing skips the callback execution but keeps `rAF` alive to avoid re-start latency.
- **Fixed frame rate** uses an accumulator: `_elapsedTimeAccumulator` accumulates real elapsed ms. Callbacks fire only when the accumulator exceeds `_msPerFrame`. Setting FPS to `0` disables capping (runs at display refresh rate).
- **Two callback sets**: `_syncCallbacks` run synchronously each frame; `_asyncCallbacks` are deferred via `Promise.resolve().then(...)`. Canvas rendering uses async callbacks (`useFrameLoop` registers to `_asyncCallbacks`).
- **React integration**: `subscribe()` + `useSyncExternalStore` pattern — `useFrameLoopManager` triggers re-renders when `isPaused` or frame rate changes.
- **`reset()` also pauses** — resetting stops the timer.

### `components/TimerCanvas.tsx` — Double-Buffered Canvas

Two `<canvas>` elements: one visible, one hidden (`aria-hidden`). Each frame, the timer text is drawn to the hidden canvas, then copied to the visible one via `drawImage`. This prevents partial-frame flicker.

The `useFrameLoop` hook (from `frameLoopManager.ts`) registers the draw callback. The callback receives the manager instance and reads `manager.totalTime` (in seconds, floating point).

Time is formatted as `MM:SS:mmm`.

### `components/LoopControls.tsx`

Uses `useFrameLoopManager()` to subscribe to state changes and get the manager instance. Calls `frameLoopManager.resume()`, `.pause()`, `.reset()`, and `.setFixedFrameRate()` imperatively. The FPS slider range is `0–120`; value `0` means uncapped.

### `App.tsx`

Sets `frameLoopManager.setFixedFrameRate(60)` once on mount via `useEffect`. Controls modal open/close state.

## Known Dead Code (Do Not Remove Without Discussion)

| File | Status | Notes |
|---|---|---|
| `components/LoopManager.tsx` | Unused | Alternative context-based loop implementation. Not imported anywhere. |
| `contexts/LoopContext.tsx` | Unused | React context type for the above. |
| `hooks/useLoop.ts` | Unused | Hook consuming the above context. |

These exist as an alternative approach that was not wired up. They are intentional artifacts of the demo.

## Path Alias

`@/` resolves to the repository root. Use it for imports instead of relative `../../` paths when the relative path would be more than one level deep.

```ts
import { frameLoopManager } from '@/lib/frameLoopManager';
```

## TypeScript Conventions

- `tsconfig.json` targets ES2022 with `"moduleResolution": "bundler"` — no `.js` extensions needed in imports.
- Components use `React.FC<Props>` with explicit prop interfaces above the component.
- Refs storing canvas contexts are typed `useRef<CanvasRenderingContext2D | null>(null)` and must null-check before use.
- The `FrameLoopManager` class uses `private` prefixed with `_` for internal members, `public` for the API surface.

## Accessibility Conventions

- The visible `<canvas>` has `role="timer"` and `aria-label`.
- The hidden canvas has `aria-hidden="true"`.
- The modal close button has an `aria-label`.
- Keep ARIA attributes when modifying these components.

## Vite / Environment Notes

- Dev server binds to `0.0.0.0:3000` (accessible externally in sandbox environments).
- `vite.config.ts` defines `process.env.GEMINI_API_KEY` and `process.env.API_KEY` from a `.env` file. These are not currently used by the app — they are leftover from a project template. Do not remove them unless you are sure.
- The `@` alias is defined in both `vite.config.ts` and `tsconfig.json` (required for both runtime bundling and type resolution).

## Git Workflow

- Feature branch for current work: `claude/add-claude-documentation-5sDvv`
- The `main` branch contains the initial implementation commit.
- Push with `git push -u origin <branch-name>`.

## What to Watch Out For

1. **`useFrameLoop` vs `useFrameLoopManager`**: `useFrameLoop` registers a per-frame callback (for rendering). `useFrameLoopManager` subscribes to state changes (for React re-renders). Do not confuse them.
2. **`_asyncCallbacks` vs `_syncCallbacks`**: Canvas draws are async (registered via `useFrameLoop` → `registerAsyncCallback`). Adding synchronous heavy work to `_syncCallbacks` can block the rAF callback.
3. **`reset()` sets `isPaused = true`**: After a reset, the user must explicitly call `resume()` to restart — or the UI play button must do so.
4. **No error boundary**: The app has no React error boundary. Canvas context retrieval failures (e.g., null `getContext`) will silently no-op due to null checks, but they will not be surfaced to the user.
5. **Tailwind via CDN**: Adding new Tailwind utility classes works immediately (CDN scans the DOM). Build-time purging is not configured, so unused class warnings from editors are expected.
