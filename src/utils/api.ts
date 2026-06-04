import type { SearchRequest, SearchResponse } from "../types/search";

/** Calls the offline manual-search endpoint. Throws Error (German) on failure. */
export async function searchManual(req: SearchRequest): Promise<SearchResponse> {
  let res: Response;
  try {
    res = await fetch("/api/search", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(req),
    });
  } catch {
    throw new Error("Keine Verbindung zum Server. Läuft die App (npm run dev)?");
  }

  if (!res.ok) {
    let message = "Die Suche ist fehlgeschlagen.";
    try {
      const data = (await res.json()) as { error?: string };
      if (data?.error) message = data.error;
    } catch {
      // keep default message
    }
    throw new Error(message);
  }

  return (await res.json()) as SearchResponse;
}
