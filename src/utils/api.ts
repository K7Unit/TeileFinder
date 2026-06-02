import type { Diagnosis, DiagnoseRequest } from "../types/diagnosis";

/** Calls the backend diagnose endpoint. Throws Error with a German message on failure. */
export async function diagnose(req: DiagnoseRequest): Promise<Diagnosis> {
  let res: Response;
  try {
    res = await fetch("/api/diagnose", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(req),
    });
  } catch {
    throw new Error("Keine Verbindung zum Server. Netzwerk prüfen.");
  }

  if (!res.ok) {
    let message = "Die Diagnose ist fehlgeschlagen.";
    try {
      const data = (await res.json()) as { error?: string };
      if (data?.error) message = data.error;
    } catch {
      // ignore JSON parse error, keep default message
    }
    throw new Error(message);
  }

  return (await res.json()) as Diagnosis;
}
