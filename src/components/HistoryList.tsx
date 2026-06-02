import type { HistoryEntry } from "../utils/storage";

interface Props {
  entries: HistoryEntry[];
  onOpen: (entry: HistoryEntry) => void;
  onClear: () => void;
}

function formatWhen(ts: number): string {
  try {
    return new Date(ts).toLocaleString("de-DE", {
      day: "2-digit",
      month: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "";
  }
}

export default function HistoryList({ entries, onOpen, onClear }: Props) {
  if (entries.length === 0) {
    return (
      <p className="rounded-2xl border border-dashed border-zinc-300 px-4 py-8 text-center text-sm text-zinc-500 dark:border-zinc-700 dark:text-zinc-400">
        Noch keine Diagnosen. Starte oben eine neue.
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-bold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
          Verlauf
        </h3>
        <button
          type="button"
          onClick={onClear}
          className="min-h-tap px-2 text-xs font-medium text-zinc-400 hover:text-red-500"
        >
          Leeren
        </button>
      </div>

      <ul className="flex flex-col gap-2">
        {entries.map((e) => {
          const vehicle = [e.vehicle?.make, e.vehicle?.model]
            .filter(Boolean)
            .join(" ");
          return (
            <li key={e.id}>
              <button
                type="button"
                onClick={() => onOpen(e)}
                className="flex min-h-tap w-full flex-col gap-1 rounded-xl border border-zinc-200 bg-white px-4 py-3 text-left active:scale-[0.99] dark:border-zinc-800 dark:bg-zinc-900"
              >
                <span className="line-clamp-1 text-sm font-medium text-zinc-900 dark:text-zinc-100">
                  {e.input}
                </span>
                <span className="text-xs text-zinc-500 dark:text-zinc-400">
                  {[vehicle, formatWhen(e.createdAt)].filter(Boolean).join(" · ")}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
