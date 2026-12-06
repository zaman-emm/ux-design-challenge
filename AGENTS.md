# AGENTS.md

Instructions for AI coding assistants (Claude Code, Cursor, Codex, Copilot) working in this repo.

## What this repo is

A front-end only prototype of one screen in Bevel: an AI agent's chat, and the review of the
changes it proposed to a course. There is no backend, no API and no database. Everything on
screen comes from typed mock data in `src/data/`.

The app shows the same moment two ways, switched from the strip at the top: **Current** (today's
UI) and **Your design** (an empty slot for the redesign).

## Layout

| Path | What it holds | Edit it? |
|---|---|---|
| `src/data/` | Typed mock data: the scenario the UI renders | No: treat as the API response |
| `src/frame/` | The agent's chat view both designs sit in (`AgentFrame`) | Out of scope: leave it unless your design truly needs a change there |
| `src/current/` | Today's UI, rebuilt in simplified form, for reference | No |
| `src/yours/` | The redesign. Start at `YourReview.tsx` | Yes: all new work goes here |
| `src/lib/` | Small shared helpers (`cn` for class names) | Add helpers if useful |
| `src/App.tsx` | Shell with a toggle between Current and Your design | Only if needed |

## Commands

```bash
npm install
npm run dev        # http://localhost:5173
npm run check      # typecheck + lint: run before calling work done
npm run build      # production build
```

## Stack

- React 19 + TypeScript (strict) + Vite
- Tailwind CSS v4 (utility classes; no config file, theme via `@theme` in `src/index.css`)
- `lucide-react` for icons
- `cn()` from `@/lib/cn` to merge class names
- Theme tokens from the real app in `src/index.css` (`bg-muted`, `text-muted-foreground`,
  `border-border`, `bg-primary-700`, ...) and `.course-html` for rendering course content
- `diff` and `@benedicte/html-diff` are installed; the current UI uses them for its Compare view
- Import alias: `@/` → `src/`

## Conventions

- Do not edit `src/data/`. It's the source data behind both views, standing in for the API
  response. `src/data/types.ts` explains each field.
- No new backend, fetch calls or persistence. Local React state is enough.
- Adding a small npm package is fine.
- `npm run check` must pass.
