# TeileFinder

Mobile-first iPhone-Web-App für Kfz-Mechaniker. Ein OBD-Fehlercode (z.B. `P0301`)
oder eine Symptombeschreibung wird eingegeben; Claude interpretiert den Fehler,
identifiziert betroffene Bauteile und Reparaturschritte — **ausschließlich auf
Basis des eingelesenen Original-Werkstatthandbuchs (PDF)**, mit Seitenverweis als
Quelle.

> **Keine Halluzinationen:** Teilenummern, Preise und Reparaturhinweise stammen
> ausschließlich aus den indexierten Handbuch-Seiten und werden mit der Seitenzahl
> belegt (`source`, z.B. „Handbuch, Seite 123"). Steht etwas nicht im Handbuch,
> wird `null` bzw. „Keine Teilenummer im Handbuch" angezeigt statt geraten.

## Architektur

- **Frontend:** React + TypeScript + Vite + Tailwind (dark mode, touch-optimiert, iOS safe-area)
- **Backend:** Node + Express + Anthropic SDK — der API-Key bleibt server-seitig
- **Modell:** `claude-sonnet-4-6`, geerdet auf den relevanten Handbuch-Seiten (kein Web-Zugriff)
- **Retrieval:** lexikalische Suche über den Seiten-Index (gratis, offline); nur die Treffer-Seiten gehen an Claude
- **Verlauf:** letzte 10 Diagnosen im `localStorage` (keine Datenbank)

```
scripts/
  index-manual.ts   PDF → server/data/manual-index.json (einmalig, lokal, ohne API)
server/
  index.ts          Express + Anthropic SDK, POST /api/diagnose
  manual.ts         Index laden + relevante Seiten finden
  prompt.ts         System-Prompt + striktes JSON-Schema (handbuch-geerdet)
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
3. **Handbuch indexieren** (einmalig, kostet nichts — reine Textextraktion):
   ```bash
   npm run index-manual -- "/pfad/zum/handbuch.pdf" "VW Golf 7 1.4 TSI"
   ```
   Erzeugt `server/data/manual-index.json`. Die Datei wird **nicht** committet
   (gitignored). Voraussetzung: Text-PDF (Text markierbar; keine reinen Scans).
4. Entwicklung starten (Backend + Frontend gleichzeitig):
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
{ "input": "P0301" }

// Response
{
  "interpretation": "…",
  "likelyCauses": [{ "cause": "…", "probability": "hoch|mittel|niedrig" }],
  "parts": [{ "name": "…", "partNumber": "…|null", "oem": true, "priceRange": "…|null", "source": "Handbuch, Seite 123|null" }],
  "installHints": ["…"],
  "warnings": ["…"]
}
```

Status: `400` (leere Eingabe), `503` (Handbuch noch nicht indexiert),
`500` (Key fehlt). Bei ungültiger JSON-Antwort wird genau einmal erneut
versucht, danach folgt eine saubere Fehlermeldung.

## Test mit echtem Fehlercode

Nach Key + indexiertem Handbuch lässt sich das Kernstück direkt prüfen:

```bash
npm run dev   # in einem Terminal
curl -s http://localhost:3001/api/diagnose \
  -H 'Content-Type: application/json' \
  -d '{"input":"P0301"}' | jq
```

Health-Check zeigt, ob Key und Handbuch geladen sind:

```bash
curl -s http://localhost:3001/api/health | jq
# { ok, model, keyConfigured, manualLoaded, manualModel, manualPages }
```
