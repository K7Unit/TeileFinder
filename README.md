# TeileFinder — Offline-Handbuch-Suche

Mobile-first Web-App für Kfz-Mechaniker. Du gibst einen **OBD-Fehlercode**
(z.B. `P0301`), eine **Teilenummer** oder ein **Stichwort** ein — die App zeigt
dir sofort die **passenden Seiten aus deinem Werkstatthandbuch (PDF)**, mit
Textauszug und Seitenzahl.

> **Komplett offline. Kein API-Key, keine KI, keine Internet-Verbindung nötig.**
> Das Handbuch wird einmal lokal indexiert; danach läuft die Suche rein auf
> deinem Rechner.

## Architektur

- **Frontend:** React + TypeScript + Vite + Tailwind (dark mode, touch-optimiert, iOS safe-area)
- **Backend:** Node + Express — reine Textsuche über den Seiten-Index, kein externer Dienst
- **Suche:** exakter Code-/Teilenummer-Treffer + Stichwort-Häufigkeit, Treffer nach Relevanz sortiert
- **Verlauf:** letzte 10 Suchen im `localStorage` (keine Datenbank)

```
scripts/
  index-manual.ts   PDF → server/data/manual-index.json (einmalig, offline)
server/
  index.ts          Express, POST /api/search
  manual.ts         Index laden, Seiten ranken, Textauszug bauen
src/
  components/  SearchInput, PageResultCard, HistoryList
  utils/       api.ts, storage.ts, obd.ts
  types/       search.ts
  App.tsx
```

## Setup

1. Abhängigkeiten installieren:
   ```bash
   npm install
   ```
2. **Handbuch indexieren** (einmalig, offline — kein Key, kostet nichts):
   ```bash
   npm run index-manual -- "/pfad/zum/handbuch.pdf"
   ```
   Erzeugt `server/data/manual-index.json`. Die Datei und das PDF werden **nicht**
   committet (gitignored). Voraussetzung: Text-PDF (Text markierbar; keine reinen Scans).
3. App starten:
   ```bash
   npm run dev
   ```
   - Frontend: http://localhost:5173
   - Backend: http://localhost:3001

## Produktion

```bash
npm run build      # tsc + vite → dist/
npm start          # Express serviert dist/ und /api auf PORT (default 3001)
```

## API

`POST /api/search`

```jsonc
// Request
{ "input": "P0301" }

// Response
{
  "query": "P0301",
  "results": [
    { "page": 42, "score": 51, "snippet": "…Fehlercode P0301 …", "text": "<ganze Seite>" }
  ]
}
```

Status: `400` (leere Eingabe), `503` (Handbuch noch nicht indexiert).

## Test

```bash
npm test    # Unit-Tests für das Ranking (server/manual.ts)

# End-to-end ohne Key:
npm run index-manual -- "/pfad/zum/handbuch.pdf"
npm run dev
curl -s http://localhost:3001/api/search \
  -H 'Content-Type: application/json' -d '{"input":"P0301"}' | jq
```

`curl -s http://localhost:3001/api/health` zeigt `manualLoaded` und `manualPages`.
