import { useState } from "react";
import type { Vehicle } from "../types/diagnosis";

interface Props {
  vehicle: Vehicle;
  onChange: (v: Vehicle) => void;
}

const field =
  "w-full min-h-tap rounded-xl border border-zinc-300 bg-white px-4 text-base text-zinc-900 placeholder-zinc-400 outline-none focus:border-wsk-accent dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:placeholder-zinc-500";

export default function VehicleSelector({ vehicle, onChange }: Props) {
  const [open, setOpen] = useState(false);

  const summary =
    [vehicle.make, vehicle.model, vehicle.year, vehicle.engine]
      .filter(Boolean)
      .join(" · ") || "optional";

  const set = (key: keyof Vehicle, value: string) =>
    onChange({ ...vehicle, [key]: value });

  return (
    <div className="rounded-2xl border border-zinc-200 bg-white/60 dark:border-zinc-800 dark:bg-zinc-900/40">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex min-h-tap w-full items-center justify-between px-4 py-3 text-left"
        aria-expanded={open}
      >
        <span className="flex flex-col">
          <span className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
            Fahrzeug
          </span>
          <span className="text-xs text-zinc-500 dark:text-zinc-400">{summary}</span>
        </span>
        <span
          className={`text-zinc-400 transition-transform ${open ? "rotate-180" : ""}`}
          aria-hidden
        >
          ▾
        </span>
      </button>

      {open && (
        <div className="grid grid-cols-2 gap-3 px-4 pb-4">
          <input
            className={field}
            placeholder="Marke"
            value={vehicle.make ?? ""}
            onChange={(e) => set("make", e.target.value)}
            autoCapitalize="words"
          />
          <input
            className={field}
            placeholder="Modell"
            value={vehicle.model ?? ""}
            onChange={(e) => set("model", e.target.value)}
            autoCapitalize="words"
          />
          <input
            className={field}
            placeholder="Baujahr"
            inputMode="numeric"
            value={vehicle.year ?? ""}
            onChange={(e) => set("year", e.target.value)}
          />
          <input
            className={field}
            placeholder="Motor"
            value={vehicle.engine ?? ""}
            onChange={(e) => set("engine", e.target.value)}
          />
        </div>
      )}
    </div>
  );
}
