import "dotenv/config";
import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";
import fs from "node:fs";
import Anthropic from "@anthropic-ai/sdk";
import { SYSTEM_PROMPT, buildUserMessage } from "./prompt.js";
import type {
  Diagnosis,
  DiagnoseRequest,
  Part,
  LikelyCause,
} from "../src/types/diagnosis.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const MODEL = "claude-sonnet-4-6";
const MAX_TOKENS = 8000;
// Server-side web_search can pause the sampling loop; allow a few resumes.
const MAX_CONTINUATIONS = 6;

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
 * Calls Claude with the web_search tool enabled and returns the concatenated
 * text of the final assistant message. Handles the server-side `pause_turn`
 * loop that web_search can trigger.
 */
async function callClaude(input: string, vehicle?: DiagnoseRequest["vehicle"]): Promise<string> {
  const messages: Anthropic.MessageParam[] = [
    { role: "user", content: buildUserMessage(input, vehicle) },
  ];

  let response = await client.messages.create({
    model: MODEL,
    max_tokens: MAX_TOKENS,
    system: SYSTEM_PROMPT,
    tools: [{ type: "web_search_20250305", name: "web_search", max_uses: 5 }],
    messages,
  });

  let continuations = 0;
  while (response.stop_reason === "pause_turn" && continuations < MAX_CONTINUATIONS) {
    continuations++;
    messages.push({ role: "assistant", content: response.content });
    response = await client.messages.create({
      model: MODEL,
      max_tokens: MAX_TOKENS,
      system: SYSTEM_PROMPT,
      tools: [{ type: "web_search_20250305", name: "web_search", max_uses: 5 }],
      messages,
    });
  }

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
      sourceUrl:
        typeof p.sourceUrl === "string" && /^https?:\/\//i.test(p.sourceUrl)
          ? p.sourceUrl
          : null,
    }))
    .filter((p) => p.name.length > 0)
    .map((p) =>
      // A part number / price without a source must not be trusted.
      p.sourceUrl ? p : { ...p, partNumber: null, priceRange: null },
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

  const input = body.input.trim();

  // Try once, then retry once on parse failure.
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      const raw = await callClaude(input, body.vehicle);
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
  res.json({ ok: true, model: MODEL, keyConfigured: Boolean(apiKey) });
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
