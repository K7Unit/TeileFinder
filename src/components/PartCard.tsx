import type { Part } from "../types/diagnosis";

export default function PartCard({ part }: { part: Part }) {
  const hasPartNumber = part.partNumber !== null;

  return (
    <div className="rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
      <div className="flex items-start justify-between gap-3">
        <h4 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
          {part.name}
        </h4>
        <span
          className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide ${
            part.oem
              ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400"
              : "bg-zinc-500/15 text-zinc-600 dark:text-zinc-400"
          }`}
        >
          {part.oem ? "OEM" : "Zubehör"}
        </span>
      </div>

      <dl className="mt-3 grid grid-cols-1 gap-2 text-sm">
        <div className="flex items-center justify-between gap-2">
          <dt className="text-zinc-500 dark:text-zinc-400">Teilenummer</dt>
          <dd>
            {hasPartNumber ? (
              <span className="font-mono font-medium text-zinc-900 dark:text-zinc-100">
                {part.partNumber}
              </span>
            ) : (
              <span className="text-amber-600 dark:text-amber-400">
                Keine verlässliche Teilenummer gefunden
              </span>
            )}
          </dd>
        </div>

        <div className="flex items-center justify-between gap-2">
          <dt className="text-zinc-500 dark:text-zinc-400">Preis</dt>
          <dd className="font-medium text-zinc-900 dark:text-zinc-100">
            {part.priceRange ?? (
              <span className="text-zinc-400 dark:text-zinc-500">—</span>
            )}
          </dd>
        </div>
      </dl>

      {part.sourceUrl ? (
        <a
          href={part.sourceUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-3 inline-flex min-h-tap items-center gap-1 text-sm font-semibold text-wsk-accent-dark dark:text-wsk-accent"
        >
          Quelle ansehen →
        </a>
      ) : (
        <p className="mt-3 text-xs text-zinc-400 dark:text-zinc-500">
          Keine Quelle verfügbar
        </p>
      )}
    </div>
  );
}
