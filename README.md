# TeileFinder

Mobile-first iPhone-Web-App für Kfz-Mechaniker. Ein OBD-Fehlercode (z.B. `P0301`)
oder eine Symptombeschreibung wird eingegeben; Claude interpretiert den Fehler,
identifiziert betroffene Bauteile und sucht per **web_search** nach echten
Teilenummern und Preisen — mit Quellenangabe.

> **Keine Halluzinationen:** Teilenummern und Preise stammen ausschließlich aus
> echten Web-Quellen und sind immer mit einer `sourceUrl` belegt. Findet das
> Modell keine verlässliche Quelle, wird ausdrücklich „Keine verlässliche
> Teilenummer gefunden" angezeigt statt geraten.

## Architektur

- **Frontend:** React + TypeScript + Vite + Tailwind (dark mode, touch-optimiert, iOS safe-area)
- **Backend:** Node + Express + Anthropic SDK — der API-Key bleibt server-seitig
- **Modell:** `claude-sonnet-4-6` mit aktiviertem `web_search`-Tool
- **Verlauf:** letzte 10 Diagnosen im `localStorage` (keine Datenbank)

```
server/
  index.ts     Express + Anthropic SDK + web_search, POST /api/diagnose
  prompt.ts    System-Prompt + striktes JSON-Schema
src/
  components/  DiagnoseInput, VehicleSelector, ResultView, PartCard, HistoryList
  utils/       api.ts, storage.ts, obd.ts
  types/       diagnosis.ts
  App.tsx
```

## Setup

1. Abhängigkeiten installieren:
   ```bash
   npm install
   ```
2. API-Key konfigurieren:
   ```bash
   cp .env.example .env
   # ANTHROPIC_API_KEY in .env eintragen
   ```
3. Entwicklung starten (Backend + Frontend gleichzeitig):
   ```bash
   npm run dev
   ```
   - Frontend: http://localhost:5173 (Vite, proxyt `/api` → Backend)
   - Backend: http://localhost:3001

## Produktion

```bash
npm run build      # tsc + vite → dist/
npm start          # Express serviert dist/ und /api auf PORT (default 3001)
```

## API

`POST /api/diagnose`

```jsonc
// Request
{ "input": "P0301", "vehicle": { "make": "VW", "model": "Golf", "year": "2014", "engine": "1.4 TSI" } }

// Response
{
  "interpretation": "…",
  "likelyCauses": [{ "cause": "…", "probability": "hoch|mittel|niedrig" }],
  "parts": [{ "name": "…", "partNumber": "…|null", "oem": true, "priceRange": "…|null", "sourceUrl": "…|null" }],
  "installHints": ["…"],
  "warnings": ["…"]
}
```

Bei ungültiger JSON-Antwort wird genau einmal erneut versucht, danach folgt eine
saubere Fehlermeldung.

## Test mit echtem Fehlercode

Nach Eintragen des Keys lässt sich das Kernstück direkt prüfen:

```bash
npm run dev   # in einem Terminal
curl -s http://localhost:3001/api/diagnose \
  -H 'Content-Type: application/json' \
  -d '{"input":"P0301","vehicle":{"make":"VW","model":"Golf","year":"2014","engine":"1.4 TSI"}}' | jq
```
