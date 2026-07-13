# AGENTS.md — TeileFinder

Guidance for AI coding agents (OpenAI Codex, ChatGPT, etc.) working on this repo.

## What this project is

**TeileFinder** is a mobile-first web app for car mechanics. You type an OBD
fault code (e.g. `P0301`), an OEM part number, or a keyword, and it shows the
matching pages from a workshop **manual PDF** — with a text excerpt and page
number.

**Critical fact: this app is 100% offline. It uses NO AI, NO API key, and makes
NO network calls.** The manual is indexed once locally into a JSON file, and
search is a pure text-ranking function over that index. Do not add an LLM/API
dependency unless explicitly asked — that would break the core design goal.

(Historical note: earlier iterations used the Anthropic/Claude API with
`web_search`; that was intentionally removed. The current `main` is the
key-free offline variant.)

## Tech stack

- **Frontend:** React 18 + TypeScript 5.7 + Vite 6 + Tailwind CSS 3 (dark mode, mobile-first, iOS safe-area)
- **Backend:** Node (>= 20; developed on 22) + Express 4, run with `tsx` (no build step for the server)
- **PDF text extraction:** `pdfjs-dist` (legacy build), used only by the one-time indexer script
- **Module system:** ESM throughout (`"type": "module"`). Server/Node imports use `.js` specifiers that resolve to `.ts` via `tsx`.
- **Tests:** Node's built-in test runner (`node:test`) run through `tsx`.

## Setup

```bash
npm install
# Index a text-based manual PDF once (creates server/data/manual-index.json):
npm run index-manual -- "/absolute/path/to/handbuch.pdf"
npm run dev
```

- Frontend dev server: http://localhost:5173 (Vite; proxies `/api` → backend)
- Backend: http://localhost:3001
- **No `.env`, no API key required.**

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | Runs backend (`tsx watch server/index.ts`) + Vite frontend concurrently |
| `npm run build` | `tsc -b && vite build` → `dist/` (frontend). Run this to verify types + bundle. |
| `npm start` | Production: serves built `dist/` + `/api` from Express on `PORT` (default 3001) |
| `npm test` | Runs unit tests (`server/manual.test.ts`) via `tsx --test` |
| `npm run typecheck` | `tsc -b --noEmit` (frontend) + `tsc -p server/tsconfig.json --noEmit` (server) |
| `npm run index-manual -- "<pdf>"` | One-time: extract per-page text from a PDF into `server/data/manual-index.json` |
| `npm run preview` | Vite preview of the built frontend |

## Architecture / file map

```
scripts/
  index-manual.ts     One-time indexer: PDF -> server/data/manual-index.json ({page,text}[]).
                      Offline, no API. Errors out if the PDF is image-only (needs OCR).
server/
  index.ts            Express app. POST /api/search, GET /api/health. Serves dist/ in prod.
  manual.ts           Core logic: loadManualIndex(), rankPages() [pure], makeSnippet(), searchManual().
  manual.test.ts      Unit tests for rankPages/makeSnippet (node:test).
  data/               (gitignored) manual-index.json lives here after indexing.
src/
  main.tsx            React entry.
  App.tsx             Screen state machine: input -> loading -> results; wires search + history.
  components/
    SearchInput.tsx   Text field + OBD-code hint + "Im Handbuch suchen" button.
    PageResultCard.tsx One result: page number, snippet, "Ganze Seite anzeigen" expand.
    HistoryList.tsx   Last 10 searches (localStorage).
  utils/
    api.ts            fetch wrapper for POST /api/search.
    storage.ts        localStorage search history (max 10).
    obd.ts            OBD-code regex detection (P/B/C/U + 4 chars).
  types/
    search.ts         SearchResult / SearchResponse / SearchRequest.
  index.css           Tailwind + iOS safe-area helpers.
```

## Data flow

```
User input (code / part number / keyword)
  -> POST /api/search  (server/index.ts)
  -> searchManual()    (server/manual.ts): load index, rankPages(), makeSnippet()
  -> { query, results: [{ page, score, snippet, text }] }
  -> React renders the result list (App.tsx + PageResultCard.tsx)
```

### Ranking (server/manual.ts `rankPages`)
Pure function over the page array:
- Exact OBD-code match (regex `[PBCU][0-9][0-9A-F]{3}`) → +50 per occurrence.
- OEM part number (digit run ≥ 7, matched after stripping spaces/dots/hyphens) → +50 per occurrence.
- Keyword frequency for remaining tokens (len ≥ 3, minus stopwords) → +min(count, 5).
- Returns pages with score > 0, sorted by score descending, capped at `topN` (8).

## API contract

`POST /api/search`
```jsonc
// request
{ "input": "P0301" }
// 200 response
{ "query": "P0301", "results": [ { "page": 42, "score": 51, "snippet": "…", "text": "<full page>" } ] }
```
- `400` — empty `input`.
- `503` — no manual indexed yet (run `index-manual` first).

`GET /api/health` → `{ ok, manualLoaded, manualPages }`.

## Conventions

- **TypeScript strict; avoid `any`.** Shared types live in `src/types/`.
- **ESM import specifiers:** in `server/` and `scripts/`, import sibling modules with a `.js` extension (e.g. `import { rankPages } from "./manual.js"`) — `tsx` resolves it to the `.ts` source. Do NOT import with a `.ts` extension (breaks `tsc`).
- **UI language is German** (workshop tone). Keep user-facing copy German.
- **React:** function components, hooks, Tailwind utility classes. Touch targets ≥ 44px, dark mode via `prefers-color-scheme`, iOS safe-area (`safe-top`/`safe-bottom`).
- **No secrets in the repo.** There are none currently and the app needs none.

## Testing

- Run `npm test`. Tests use `node:test` + `node:assert/strict`, executed by `tsx`.
- `rankPages` and `makeSnippet` are pure — unit-test them by passing a small mock
  `ManualPage[]` (see `server/manual.test.ts`); no disk or network needed.
- Add tests next to the code as `*.test.ts` under `server/` and reference them in
  the `test` script (or generalize the glob).

## Gotchas

- **`server/data/` is gitignored** (the user's manual is private). A fresh clone
  has no index — `/api/search` returns `503` until `npm run index-manual` runs.
- **The PDF must be text-based** (selectable text). A scanned image-only PDF makes
  the indexer exit with a "nur Bilder / needs OCR" message. OCR is not implemented.
- **Ports:** Vite 5173 proxies `/api` to Express 3001 in dev. In prod, Express
  serves everything on `PORT` (default 3001).
- **No build step for the server** — it runs via `tsx`. Only the frontend is bundled (`vite build`).

## Definition of done for a change

Before considering a change complete, run and pass:
```bash
npm run typecheck
npm test
npm run build
```
