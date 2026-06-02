import type { Diagnosis, Probability } from "../types/diagnosis";
import PartCard from "./PartCard";

const probStyles: Record<Probability, string> = {
  hoch: "bg-red-500/15 text-red-700 dark:text-red-400",
  mittel: "bg-amber-500/15 text-amber-700 dark:text-amber-400",
  niedrig: "bg-zinc-500/15 text-zinc-600 dark:text-zinc-400",
};

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="flex flex-col gap-3">
      <h3 className="text-sm font-bold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
        {title}
      </h3>
      {children}
    </section>
  );
}

export default function ResultView({ diagnosis }: { diagnosis: Diagnosis }) {
  const { interpretation, likelyCauses, parts, installHints, warnings } = diagnosis;

  return (
    <div className="flex flex-col gap-7">
      {/* Interpretation — prominent */}
      <div className="rounded-2xl border border-wsk-accent/30 bg-wsk-accent/5 p-4">
        <h2 className="text-base font-bold text-zinc-900 dark:text-zinc-100">
          Interpretation
        </h2>
        <p className="mt-2 text-[15px] leading-relaxed text-zinc-800 dark:text-zinc-200">
          {interpretation}
        </p>
      </div>

      {warnings.length > 0 && (
        <div className="rounded-2xl border border-red-400/40 bg-red-500/10 p-4">
          <h3 className="flex items-center gap-2 text-sm font-bold text-red-700 dark:text-red-400">
            ⚠ Warnungen
          </h3>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-red-800 dark:text-red-300">
            {warnings.map((w, i) => (
              <li key={i}>{w}</li>
            ))}
          </ul>
        </div>
      )}

      {likelyCauses.length > 0 && (
        <Section title="Wahrscheinliche Ursachen">
          <ul className="flex flex-col gap-2">
            {likelyCauses.map((c, i) => (
              <li
                key={i}
                className="flex items-center justify-between gap-3 rounded-xl border border-zinc-200 bg-white px-4 py-3 dark:border-zinc-800 dark:bg-zinc-900"
              >
                <span className="text-sm text-zinc-800 dark:text-zinc-200">
                  {c.cause}
                </span>
                <span
                  className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold uppercase ${probStyles[c.probability]}`}
                >
                  {c.probability}
                </span>
              </li>
            ))}
          </ul>
        </Section>
      )}

      {parts.length > 0 && (
        <Section title="Teile">
          <div className="flex flex-col gap-3">
            {parts.map((p, i) => (
              <PartCard key={i} part={p} />
            ))}
          </div>
        </Section>
      )}

      {installHints.length > 0 && (
        <Section title="Einbauhinweise">
          <ol className="flex flex-col gap-2">
            {installHints.map((h, i) => (
              <li
                key={i}
                className="flex gap-3 rounded-xl border border-zinc-200 bg-white px-4 py-3 dark:border-zinc-800 dark:bg-zinc-900"
              >
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-wsk-accent/15 text-xs font-bold text-wsk-accent-dark dark:text-wsk-accent">
                  {i + 1}
                </span>
                <span className="text-sm text-zinc-800 dark:text-zinc-200">{h}</span>
              </li>
            ))}
          </ol>
        </Section>
      )}
    </div>
  );
}
