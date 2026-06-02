// OBD-II codes: one letter (P/B/C/U) + 4 hex-ish digits, e.g. P0301, U0100.
const OBD_RE = /^[PBCU][0-9][0-9A-F]{3}$/i;

export function isObdCode(input: string): boolean {
  return OBD_RE.test(input.trim());
}
