import { useState } from "react";
import type { SearchResult } from "../types/search";

export default function PageResultCard({ result }: { result: SearchResult }) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
      <div className="flex items-center justify-between gap-3">
        <span className="inline-flex items-center gap-1 text-sm font-bold text-wsk-accent-dark dark:text-wsk-accent">
          📖 Handbuch, Seite {result.page}
        </span>
        <span className="text-[11px] font-medium text-zinc-400 dark:text-zinc-500">
          Relevanz {result.score}
        </span>
      </div>

      <p className="mt-2 text-sm leading-relaxed text-zinc-700 dark:text-zinc-300">
        {expanded ? result.text : result.snippet}
      </p>

      {result.text.length > result.snippet.length && (
        <button
          type="button"
          onClick={() => setExpanded((e) => !e)}
          className="mt-3 min-h-tap text-sm font-semibold text-wsk-accent-dark dark:text-wsk-accent"
        >
          {expanded ? "Weniger anzeigen" : "Ganze Seite anzeigen"}
        </button>
      )}
    </div>
  );
}
