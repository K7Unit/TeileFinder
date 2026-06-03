import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const INDEX_PATH = path.resolve(__dirname, "data", "manual-index.json");

export interface ManualPage {
  page: number;
  text: string;
}

export interface RankedPage extends ManualPage {
  score: number;
}

let cache: ManualPage[] | null | undefined;

/** Loads the manual index (flat array) from disk, cached. null if not generated. */
export function loadManualIndex(): ManualPage[] | null {
  if (cache !== undefined) return cache;
  try {
    const raw = fs.readFileSync(INDEX_PATH, "utf-8");
    const parsed: unknown = JSON.parse(raw);
    cache = Array.isArray(parsed) ? (parsed as ManualPage[]) : null;
  } catch {
    cache = null;
  }
  return cache;
}

// OBD-II fault codes, e.g. P0301, U0100, C1234.
const OBD_RE = /\b[PBCU][0-9][0-9A-F]{3}\b/gi;

const STOPWORDS = new Set([
  "der", "die", "das", "und", "oder", "ein", "eine", "einen", "beim", "bei",
  "mit", "für", "den", "dem", "ist", "im", "in", "am", "auf", "zu", "von",
  "wird", "wenn", "the", "and", "for", "with",
]);

/** Splits a query into lowercased, meaningful keyword tokens. */
function tokenize(s: string): string[] {
  return s
    .toLowerCase()
    .split(/[^a-zäöüß0-9]+/i)
    .filter((t) => t.length >= 3 && !STOPWORDS.has(t));
}

/** Removes spaces/dots/hyphens so grouped part numbers match (e.g. "11 42 7 508 969"). */
function compact(s: string): string {
  return s.replace(/[\s.\-]/g, "");
}

/** Pulls exact-match tokens out of the query: OBD codes + OEM-style digit runs. */
function extractExactTokens(query: string): { codes: string[]; partNumbers: string[] } {
  const codes = (query.match(OBD_RE) ?? []).map((c) => c.toUpperCase());
  const partNumbers = compact(query).match(/[0-9]{7,}/g) ?? [];
  return { codes, partNumbers };
}

function countOccurrences(haystack: string, needle: string): number {
  if (needle.length === 0) return 0;
  return haystack.split(needle).length - 1;
}

/**
 * Ranks the given pages against a query (pure — testable without disk I/O).
 * Scoring: (a) exact OBD-code / OEM part-number matches are weighted heavily,
 * (b) keyword frequency for the remaining query tokens.
 * Returns pages with score > 0, sorted by score descending.
 */
export function rankPages(pages: ManualPage[], query: string, topN = 8): RankedPage[] {
  const { codes, partNumbers } = extractExactTokens(query);
  const lowerCodes = codes.map((c) => c.toLowerCase());
  const terms = tokenize(query);

  const ranked: RankedPage[] = pages.map((p) => {
    const lower = p.text.toLowerCase();
    const compacted = compact(lower);
    let score = 0;

    for (const code of lowerCodes) {
      score += countOccurrences(lower, code) * 50;
    }
    for (const num of partNumbers) {
      score += countOccurrences(compacted, num) * 50;
    }
    for (const term of terms) {
      score += Math.min(countOccurrences(lower, term), 5);
    }

    return { page: p.page, text: p.text, score };
  });

  return ranked
    .filter((p) => p.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, topN);
}

/**
 * Builds a short, readable excerpt around the first query match on a page,
 * for display in the result list. Falls back to the page start if no token
 * position can be located.
 */
export function makeSnippet(text: string, query: string, radius = 160): string {
  const lower = text.toLowerCase();
  const { codes } = extractExactTokens(query);
  const needles = [...codes.map((c) => c.toLowerCase()), ...tokenize(query)];

  let pos = -1;
  for (const n of needles) {
    const i = lower.indexOf(n);
    if (i !== -1 && (pos === -1 || i < pos)) pos = i;
  }
  if (pos === -1) pos = 0;

  const start = Math.max(0, pos - radius);
  const end = Math.min(text.length, pos + radius);
  let snippet = text.slice(start, end).trim();
  if (start > 0) snippet = "…" + snippet;
  if (end < text.length) snippet = snippet + "…";
  return snippet;
}

/** Loads the index and returns the top-N relevant pages for a query. */
export function searchManual(query: string, topN = 8): RankedPage[] {
  const pages = loadManualIndex();
  if (!pages) return [];
  return rankPages(pages, query, topN);
}
