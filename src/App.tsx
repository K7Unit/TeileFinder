import { useEffect, useRef, useState } from "react";
import type { Diagnosis, Vehicle } from "./types/diagnosis";
import { diagnose } from "./utils/api";
import { addHistory, clearHistory, loadHistory } from "./utils/storage";
import type { HistoryEntry } from "./utils/storage";
import DiagnoseInput from "./components/DiagnoseInput";
import ResultView from "./components/ResultView";
import HistoryList from "./components/HistoryList";

type Screen = "input" | "loading" | "result";

const LOADING_STEPS = [
  "Fehler wird analysiert…",
  "Durchsuche Handbuch…",
  "Lese passende Seiten…",
  "Fasse Ergebnisse zusammen…",
];

function LoadingScreen() {
  const [step, setStep] = useState(0);
  useEffect(() => {
    const id = setInterval(
      () => setStep((s) => Math.min(s + 1, LOADING_STEPS.length - 1)),
      2500,
    );
    return () => clearInterval(id);
  }, []);

  return (
    <div className="flex flex-col items-center gap-6 py-20">
      <div className="h-12 w-12 animate-spin rounded-full border-4 border-zinc-300 border-t-wsk-accent dark:border-zinc-700 dark:border-t-wsk-accent" />
      <div className="flex flex-col items-center gap-1">
        <p className="text-base font-semibold text-zinc-800 dark:text-zinc-200">
          {LOADING_STEPS[step]}
        </p>
        <p className="text-xs text-zinc-500 dark:text-zinc-400">
          Diagnose aus dem Werkstatthandbuch.
        </p>
      </div>
    </div>
  );
}

export default function App() {
  const [screen, setScreen] = useState<Screen>("input");
  const [diagnosis, setDiagnosis] = useState<Diagnosis | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const lastQuery = useRef<{ input: string; vehicle: Vehicle } | null>(null);

  useEffect(() => {
    setHistory(loadHistory());
  }, []);

  const runDiagnose = async (input: string, vehicle: Vehicle) => {
    lastQuery.current = { input, vehicle };
    setError(null);
    setScreen("loading");
    try {
      const result = await diagnose({ input, vehicle });
      setDiagnosis(result);
      setHistory(addHistory({ input, vehicle, diagnosis: result }));
      setScreen("result");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unbekannter Fehler.");
      setScreen("input");
    }
  };

  const openHistory = (entry: HistoryEntry) => {
    setDiagnosis(entry.diagnosis);
    lastQuery.current = { input: entry.input, vehicle: entry.vehicle ?? {} };
    setError(null);
    setScreen("result");
  };

  const reset = () => {
    setScreen("input");
    setError(null);
  };

  return (
    <div className="mx-auto flex min-h-full max-w-xl flex-col">
      <header className="safe-top sticky top-0 z-10 border-b border-zinc-200/60 bg-zinc-100/80 backdrop-blur dark:border-zinc-800/60 dark:bg-zinc-950/80">
        <div className="flex items-center justify-between px-4 py-3">
          <button
            type="button"
            onClick={reset}
            className="flex items-center gap-2"
          >
            <span className="text-xl">🔧</span>
            <span className="text-lg font-extrabold tracking-tight text-zinc-900 dark:text-zinc-100">
              TeileFinder
            </span>
          </button>
          {screen === "result" && (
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
                {lastQuery.current && (
                  <button
                    type="button"
                    onClick={() =>
                      runDiagnose(
                        lastQuery.current!.input,
                        lastQuery.current!.vehicle,
                      )
                    }
                    className="ml-2 font-semibold underline"
                  >
                    Erneut versuchen
                  </button>
                )}
              </div>
            )}
            <DiagnoseInput onSubmit={runDiagnose} />
            <HistoryList
              entries={history}
              onOpen={openHistory}
              onClear={() => setHistory(clearHistory())}
            />
          </>
        )}

        {screen === "loading" && <LoadingScreen />}

        {screen === "result" && diagnosis && <ResultView diagnosis={diagnosis} />}
      </main>
    </div>
  );
}
