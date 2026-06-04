import { useEffect, useRef, useState } from "react";
import type { SearchResult } from "./types/search";
import { searchManual } from "./utils/api";
import { addHistory, clearHistory, loadHistory } from "./utils/storage";
import type { HistoryEntry } from "./utils/storage";
import SearchInput from "./components/SearchInput";
import PageResultCard from "./components/PageResultCard";
import HistoryList from "./components/HistoryList";

type Screen = "input" | "loading" | "results";

function LoadingScreen() {
  return (
    <div className="flex flex-col items-center gap-6 py-20">
      <div className="h-12 w-12 animate-spin rounded-full border-4 border-zinc-300 border-t-wsk-accent dark:border-zinc-700 dark:border-t-wsk-accent" />
      <p className="text-base font-semibold text-zinc-800 dark:text-zinc-200">
        Durchsuche Handbuch…
      </p>
    </div>
  );
}

export default function App() {
  const [screen, setScreen] = useState<Screen>("input");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [query, setQuery] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const lastInput = useRef<string | null>(null);

  useEffect(() => {
    setHistory(loadHistory());
  }, []);

  const runSearch = async (input: string) => {
    lastInput.current = input;
    setError(null);
    setScreen("loading");
    try {
      const res = await searchManual({ input });
      setQuery(res.query);
      setResults(res.results);
      setHistory(addHistory({ query: res.query, results: res.results }));
      setScreen("results");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unbekannter Fehler.");
      setScreen("input");
    }
  };

  const openHistory = (entry: HistoryEntry) => {
    lastInput.current = entry.query;
    setQuery(entry.query);
    setResults(entry.results);
    setError(null);
    setScreen("results");
  };

  const reset = () => {
    setScreen("input");
    setError(null);
  };

  return (
    <div className="mx-auto flex min-h-full max-w-xl flex-col">
      <header className="safe-top sticky top-0 z-10 border-b border-zinc-200/60 bg-zinc-100/80 backdrop-blur dark:border-zinc-800/60 dark:bg-zinc-950/80">
        <div className="flex items-center justify-between px-4 py-3">
          <button type="button" onClick={reset} className="flex items-center gap-2">
            <span className="text-xl">🔧</span>
            <span className="text-lg font-extrabold tracking-tight text-zinc-900 dark:text-zinc-100">
              TeileFinder
            </span>
          </button>
          {screen === "results" && (
            <button
              type="button"
              onClick={reset}
              className="min-h-tap rounded-xl px-3 text-sm font-semibold text-wsk-accent-dark dark:text-wsk-accent"
            >
              Neu
            </button>
          )}
        </div>
      </header>

      <main className="safe-bottom flex flex-1 flex-col gap-8 px-4 py-5">
        {screen === "input" && (
          <>
            {error && (
              <div className="rounded-2xl border border-red-400/40 bg-red-500/10 px-4 py-3 text-sm text-red-700 dark:text-red-300">
                {error}
                {lastInput.current && (
                  <button
                    type="button"
                    onClick={() => runSearch(lastInput.current!)}
                    className="ml-2 font-semibold underline"
                  >
                    Erneut versuchen
                  </button>
                )}
              </div>
            )}
            <SearchInput onSubmit={runSearch} />
            <HistoryList
              entries={history}
              onOpen={openHistory}
              onClear={() => setHistory(clearHistory())}
            />
          </>
        )}

        {screen === "loading" && <LoadingScreen />}

        {screen === "results" && (
          <div className="flex flex-col gap-4">
            <p className="text-sm text-zinc-500 dark:text-zinc-400">
              {results.length > 0
                ? `${results.length} Treffer für „${query}"`
                : `Keine Treffer für „${query}" im Handbuch.`}
            </p>
            {results.map((r) => (
              <PageResultCard key={r.page} result={r} />
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
