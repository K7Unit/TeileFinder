import { useState } from "react";
import { isObdCode } from "../utils/obd";

interface Props {
  onSubmit: (input: string) => void;
}

export default function SearchInput({ onSubmit }: Props) {
  const [input, setInput] = useState("");

  const trimmed = input.trim();
  const obd = isObdCode(trimmed);
  const canSubmit = trimmed.length > 0;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <label className="text-sm font-medium text-zinc-600 dark:text-zinc-400">
          Fehlercode, Teilenummer oder Stichwort
        </label>
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          rows={3}
          placeholder="z.B. P0301, 12 13 7 594 937 oder: Zündaussetzer Zylinder 1"
          className="w-full resize-none rounded-2xl border border-zinc-300 bg-white p-4 text-lg leading-relaxed text-zinc-900 placeholder-zinc-400 outline-none focus:border-wsk-accent dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:placeholder-zinc-500"
          autoCapitalize="sentences"
          autoCorrect="off"
        />
        {obd && (
          <span className="inline-flex w-fit items-center gap-1 rounded-full bg-wsk-accent/15 px-3 py-1 text-xs font-semibold text-wsk-accent-dark dark:text-wsk-accent">
            ● OBD-Code erkannt
          </span>
        )}
      </div>

      <button
        type="button"
        onClick={() => canSubmit && onSubmit(trimmed)}
        disabled={!canSubmit}
        className="min-h-tap w-full rounded-2xl bg-wsk-accent px-6 py-4 text-lg font-bold text-white shadow-lg shadow-wsk-accent/20 transition active:scale-[0.98] disabled:opacity-40 disabled:shadow-none"
      >
        Im Handbuch suchen
      </button>
    </div>
  );
}
