import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export interface ManualPage {
  page: number;
  text: string;
}

export interface ManualIndex {
  model: string;
  pageCount: number;
  createdAt: string;
  pages: ManualPage[];
}

const INDEX_PATH = path.resolve(__dirname, "data", "manual-index.json");

let cached: ManualIndex | null | undefined;

/** Loads the manual index from disk (cached). Returns null if not yet generated. */
export function loadManualIndex(): ManualIndex | null {
  if (cached !== undefined) return cached;
  try {
    const raw = fs.readFileSync(INDEX_PATH, "utf-8");
    const parsed = JSON.parse(raw) as ManualIndex;
    cached = Array.isArray(parsed.pages) ? parsed : null;
  } catch {
    cached = null;
  }
  return cached;
}

const OBD_RE = /\b[PBCU][0-9][0-9A-F]{3}\b/gi;
const STOPWORDS = new Set([
  "der","die","das","und","oder","ein","eine","einen","beim","bei","mit","für",
  "den","dem","ist","im","in","am","auf","zu","von","wird","wenn","the","and",
]);

/** Splits a query into lowercased, meaningful terms. */
function tokenize(s: string): string[] {
  return s
    .toLowerCase()
    .split(/[^a-zäöüß0-9]+/i)
    .filter((t) => t.length >= 3 && !STOPWORDS.has(t));
}

/**
 * Ranks manual pages by relevance to the query using lexical scoring:
 * exact OBD-code matches are weighted heavily, plus term-frequency overlap.
 * Returns the top `k` pages, sorted by page number for readable context.
 */
export function retrieveRelevantPages(
  index: ManualIndex,
  query: string,
  k = 8,
): ManualPage[] {
  const codes = (query.match(OBD_RE) ?? []).map((c) => c.toUpperCase());
  const terms = tokenize(query);

  const scored = index.pages.map((p) => {
    const lower = p.text.toLowerCase();
    let score = 0;

    // Strong boost for exact fault-code occurrences.
    for (const code of codes) {
      const occurrences = lower.split(code.toLowerCase()).length - 1;
      score += occurrences * 50;
    }

    // Term-frequency overlap for symptom words.
    for (const term of terms) {
      const occurrences = lower.split(term).length - 1;
      if (occurrences > 0) score += Math.min(occurrences, 5);
    }

    return { page: p, score };
  });

  return scored
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, k)
    .sort((a, b) => a.page.page - b.page.page)
    .map((s) => s.page);
}
