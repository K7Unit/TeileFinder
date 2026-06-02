// Shared diagnosis types — used by both the frontend and (informally) the
// backend prompt. Keep in sync with the JSON schema in server/prompt.ts.

export type Probability = "hoch" | "mittel" | "niedrig";

export interface LikelyCause {
  cause: string;
  probability: Probability;
}

export interface Part {
  name: string;
  /** OEM/aftermarket part number, or null when no reliable source was found. */
  partNumber: string | null;
  oem: boolean;
  /** e.g. "45–80 €", or null when no reliable price source was found. */
  priceRange: string | null;
  /** Source URL backing the part number / price. null when none. */
  sourceUrl: string | null;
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
