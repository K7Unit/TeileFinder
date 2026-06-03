import "dotenv/config";
import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";
import fs from "node:fs";
import Anthropic from "@anthropic-ai/sdk";
import { SYSTEM_PROMPT, buildUserMessage } from "./prompt.js";
import { loadManualIndex, retrieveRelevantPages } from "./manual.js";
import type { ManualPage } from "./manual.js";
import type {
  Diagnosis,
  DiagnoseRequest,
  Part,
  LikelyCause,
} from "../src/types/diagnosis.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const MODEL = "claude-sonnet-4-6";
const MAX_TOKENS = 8000;
// How many manual pages to feed Claude as grounding context per request.
const TOP_PAGES = 8;

const apiKey = process.env.ANTHROPIC_API_KEY;
if (!apiKey) {
  console.warn(
    "[TeileFinder] WARNING: ANTHROPIC_API_KEY is not set. /api/diagnose will fail until you add it to .env",
  );
}

const client = new Anthropic({ apiKey });

const app = express();
app.use(express.json({ limit: "1mb" }));

/**
 * Calls Claude with the relevant manual pages as grounding context (no tools)
 * and returns the concatenated text of the assistant message.
 */
async function callClaude(input: string, pages: ManualPage[]): Promise<string> {
  const response = await client.messages.create({
    model: MODEL,
    max_tokens: MAX_TOKENS,
    system: SYSTEM_PROMPT,
    messages: [{ role: "user", content: buildUserMessage(input, pages) }],
  });

  return response.content
    .filter((b): b is Anthropic.TextBlock => b.type === "text")
    .map((b) => b.text)
    .join("\n")
    .trim();
}

/** Strips ```json fences and grabs the outermost {...} object. */
function extractJson(raw: string): string {
  let text = raw.trim();
  // Remove leading/trailing markdown code fences if present.
  const fenceMatch = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenceMatch) {
    text = fenceMatch[1].trim();
  }
  // Fall back to the first { ... last } if there's surrounding prose.
  const first = text.indexOf("{");
  const last = text.lastIndexOf("}");
  if (first !== -1 && last !== -1 && last > first) {
    text = text.slice(first, last + 1);
  }
  return text;
}

const VALID_PROBABILITIES = new Set(["hoch", "mittel", "niedrig"]);

/** Validates and normalizes a parsed object into a clean Diagnosis. Throws on bad shape. */
function validateDiagnosis(obj: unknown): Diagnosis {
  if (!obj || typeof obj !== "object") {
    throw new Error("Antwort ist kein Objekt");
  }
  const o = obj as Record<string, unknown>;

  if (typeof o.interpretation !== "string") {
    throw new Error("Feld 'interpretation' fehlt oder ist ungültig");
  }

  const causesRaw = Array.isArray(o.likelyCauses) ? o.likelyCauses : [];
  const likelyCauses: LikelyCause[] = causesRaw
    .filter((c): c is Record<string, unknown> => !!c && typeof c === "object")
    .map((c) => ({
      cause: String(c.cause ?? ""),
      probability: VALID_PROBABILITIES.has(c.probability as string)
        ? (c.probability as LikelyCause["probability"])
        : "mittel",
    }))
    .filter((c) => c.cause.length > 0);

  const partsRaw = Array.isArray(o.parts) ? o.parts : [];
  const parts: Part[] = partsRaw
    .filter((p): p is Record<string, unknown> => !!p && typeof p === "object")
    .map((p) => ({
      name: String(p.name ?? ""),
      partNumber:
        typeof p.partNumber === "string" && p.partNumber.trim().length > 0
          ? p.partNumber.trim()
          : null,
      oem: Boolean(p.oem),
      priceRange:
        typeof p.priceRange === "string" && p.priceRange.trim().length > 0
          ? p.priceRange.trim()
          : null,
      source:
        typeof p.source === "string" && p.source.trim().length > 0
          ? p.source.trim()
          : null,
    }))
    .filter((p) => p.name.length > 0)
    .map((p) =>
      // A part number / price without a manual citation must not be trusted.
      p.source ? p : { ...p, partNumber: null, priceRange: null },
    );

  const installHints = (Array.isArray(o.installHints) ? o.installHints : [])
    .map((h) => String(h))
    .filter((h) => h.trim().length > 0);

  const warnings = (Array.isArray(o.warnings) ? o.warnings : [])
    .map((w) => String(w))
    .filter((w) => w.trim().length > 0);

  return { interpretation: o.interpretation, likelyCauses, parts, installHints, warnings };
}

app.post("/api/diagnose", async (req, res) => {
  const body = req.body as DiagnoseRequest;
  if (!body || typeof body.input !== "string" || body.input.trim().length === 0) {
    return res.status(400).json({ error: "Feld 'input' fehlt oder ist leer." });
  }
  if (!apiKey) {
    return res
      .status(500)
      .json({ error: "Server ist nicht konfiguriert (ANTHROPIC_API_KEY fehlt)." });
  }

  const index = loadManualIndex();
  if (!index) {
    return res.status(503).json({
      error:
        "Kein Handbuch indexiert. Bitte zuerst 'npm run index-manual -- <pfad/zum/handbuch.pdf>' ausführen.",
    });
  }

  const input = body.input.trim();
  const pages = retrieveRelevantPages(index, input, TOP_PAGES);
  if (pages.length === 0) {
    return res.status(200).json({
      interpretation:
        "Im Handbuch wurde keine passende Stelle zu dieser Eingabe gefunden. Bitte Fehlercode prüfen oder Symptom anders formulieren.",
      likelyCauses: [],
      parts: [],
      installHints: [],
      warnings: [],
    } satisfies Diagnosis);
  }

  // Try once, then retry once on parse failure.
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      const raw = await callClaude(input, pages);
      if (!raw) throw new Error("Leere Antwort vom Modell");
      const json = extractJson(raw);
      const parsed = JSON.parse(json);
      const diagnosis = validateDiagnosis(parsed);
      return res.json(diagnosis);
    } catch (err) {
      console.error(`[diagnose] attempt ${attempt} failed:`, err);
      if (attempt === 2) {
        const isAnthropicErr = err instanceof Anthropic.APIError;
        return res.status(isAnthropicErr ? 502 : 500).json({
          error:
            "Die Diagnose konnte nicht erstellt werden. Bitte versuche es erneut oder formuliere die Eingabe um.",
        });
      }
    }
  }
});

app.get("/api/health", (_req, res) => {
  const index = loadManualIndex();
  res.json({
    ok: true,
    model: MODEL,
    keyConfigured: Boolean(apiKey),
    manualLoaded: Boolean(index),
    manualModel: index?.model ?? null,
    manualPages: index?.pageCount ?? 0,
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
  console.log(`[TeileFinder] API listening on http://localhost:${port}`);
});
