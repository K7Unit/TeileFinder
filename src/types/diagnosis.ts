// Shared diagnosis types — used by both the frontend and (informally) the
// backend prompt. Keep in sync with the JSON schema in server/prompt.ts.

export type Probability = "hoch" | "mittel" | "niedrig";

export interface LikelyCause {
  cause: string;
  probability: Probability;
}

export interface Part {
  name: string;
  /** OEM/aftermarket part number, or null when not found in the manual. */
  partNumber: string | null;
  oem: boolean;
  /** e.g. "45–80 €", or null when no price was found in the manual. */
  priceRange: string | null;
  /** Citation backing the data, e.g. "Handbuch, Seite 123". null when none. */
  source: string | null;
}

export interface Diagnosis {
  interpretation: string;
  likelyCauses: LikelyCause[];
  parts: Part[];
  installHints: string[];
  warnings: string[];
}

export interface Vehicle {
  make?: string;
  model?: string;
  year?: string;
  engine?: string;
}

export interface DiagnoseRequest {
  input: string;
  vehicle?: Vehicle;
}

export interface DiagnoseError {
  error: string;
}
