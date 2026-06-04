import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";
import fs from "node:fs";
import { loadManualIndex, makeSnippet, searchManual } from "./manual.js";
import type {
  SearchRequest,
  SearchResponse,
  SearchResult,
} from "../src/types/search.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// How many manual pages to return per search.
const TOP_PAGES = 8;

const app = express();
app.use(express.json({ limit: "1mb" }));

// Pure offline manual search — no AI, no API key, no network.
app.post("/api/search", (req, res) => {
  const body = req.body as SearchRequest;
  if (!body || typeof body.input !== "string" || body.input.trim().length === 0) {
    return res.status(400).json({ error: "Feld 'input' fehlt oder ist leer." });
  }
  if (!loadManualIndex()) {
    return res.status(503).json({
      error:
        "Kein Handbuch indexiert. Bitte zuerst 'npm run index-manual -- <pfad/zum/handbuch.pdf>' ausführen.",
    });
  }

  const input = body.input.trim();
  const results: SearchResult[] = searchManual(input, TOP_PAGES).map((r) => ({
    page: r.page,
    score: r.score,
    snippet: makeSnippet(r.text, input),
    text: r.text,
  }));

  return res.json({ query: input, results } satisfies SearchResponse);
});

app.get("/api/health", (_req, res) => {
  const index = loadManualIndex();
  res.json({
    ok: true,
    manualLoaded: Boolean(index),
    manualPages: index?.length ?? 0,
  });
});

// In production, serve the built frontend from dist/.
const distDir = path.resolve(__dirname, "..", "dist");
if (process.env.NODE_ENV === "production" && fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get("*", (_req, res) => {
    res.sendFile(path.join(distDir, "index.html"));
  });
}

const port = Number(process.env.PORT) || 3001;
app.listen(port, () => {
  console.log(`[TeileFinder] Offline-Handbuch-Suche auf http://localhost:${port}`);
});
