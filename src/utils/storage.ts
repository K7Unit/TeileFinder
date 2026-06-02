import type { Diagnosis, Vehicle } from "../types/diagnosis";

const KEY = "teilefinder.history.v1";
const MAX_ENTRIES = 10;

export interface HistoryEntry {
  id: string;
  input: string;
  vehicle?: Vehicle;
  diagnosis: Diagnosis;
  createdAt: number;
}

export function loadHistory(): HistoryEntry[] {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as HistoryEntry[]) : [];
  } catch {
    return [];
  }
}

/** Prepends an entry and keeps only the most recent MAX_ENTRIES. Returns the new list. */
export function addHistory(entry: Omit<HistoryEntry, "id" | "createdAt">): HistoryEntry[] {
  const list = loadHistory();
  const full: HistoryEntry = {
    ...entry,
    id:
      typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID()
        : String(Date.now()),
    createdAt: Date.now(),
  };
  const next = [full, ...list].slice(0, MAX_ENTRIES);
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // storage full / unavailable — ignore
  }
  return next;
}

export function clearHistory(): HistoryEntry[] {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // ignore
  }
  return [];
}
