import { useState } from "react";
import type { Vehicle } from "../types/diagnosis";
import { isObdCode } from "../utils/obd";
import VehicleSelector from "./VehicleSelector";

interface Props {
  onSubmit: (input: string, vehicle: Vehicle) => void;
}

export default function DiagnoseInput({ onSubmit }: Props) {
  const [input, setInput] = useState("");
  const [vehicle, setVehicle] = useState<Vehicle>({});

  const trimmed = input.trim();
  const obd = isObdCode(trimmed);
  const canSubmit = trimmed.length > 0;

  const handleSubmit = () => {
    if (!canSubmit) return;
    onSubmit(trimmed, vehicle);
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <label className="text-sm font-medium text-zinc-600 dark:text-zinc-400">
          Fehlercode oder Symptom
        </label>
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          rows={4}
          placeholder="z.B. P0301 oder: Motor ruckelt beim Beschleunigen, Zylinder 3"
          className="w-full resize-none rounded-2xl border border-zinc-300 bg-white p-4 text-lg leading-relaxed text-zinc-900 placeholder-zinc-400 outline-none focus:border-wsk-accent dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:placeholder-zinc-500"
          autoCapitalize="sentences"
          autoCorrect="on"
        />
        {obd && (
          <span className="inline-flex w-fit items-center gap-1 rounded-full bg-wsk-accent/15 px-3 py-1 text-xs font-semibold text-wsk-accent-dark dark:text-wsk-accent">
            ● OBD-Code erkannt
          </span>
        )}
      </div>

      <VehicleSelector vehicle={vehicle} onChange={setVehicle} />

      <button
        type="button"
        onClick={handleSubmit}
        disabled={!canSubmit}
        className="min-h-tap w-full rounded-2xl bg-wsk-accent px-6 py-4 text-lg font-bold text-white shadow-lg shadow-wsk-accent/20 transition active:scale-[0.98] disabled:opacity-40 disabled:shadow-none"
      >
        Diagnose starten
      </button>
    </div>
  );
}
