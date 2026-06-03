/**
 * One-time indexer: reads a text-based workshop manual PDF and writes a
 * per-page text index to server/data/manual-index.json.
 *
 * Usage:
 *   npm run index-manual -- "C:\\pfad\\zum\\handbuch.pdf"            (Windows)
 *   npm run index-manual -- ./handbuch.pdf "VW Golf 7 1.4 TSI"      (with model label)
 *
 * Costs nothing (no API call) — pure local text extraction.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
// Legacy build runs in Node without a separate worker.
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const pdfPath = process.argv[2];
const modelLabel = process.argv[3] ?? "Unbekanntes Modell";

if (!pdfPath) {
  console.error(
    'Aufruf: npm run index-manual -- "<pfad/zum/handbuch.pdf>" ["Modellname"]',
  );
  process.exit(1);
}
if (!fs.existsSync(pdfPath)) {
  console.error(`PDF nicht gefunden: ${pdfPath}`);
  process.exit(1);
}

const outDir = path.resolve(__dirname, "..", "server", "data");
const outFile = path.join(outDir, "manual-index.json");

interface ManualPage {
  page: number;
  text: string;
}

async function main() {
  console.log(`Lese PDF: ${pdfPath}`);
  const data = new Uint8Array(fs.readFileSync(pdfPath));
  const doc = await getDocument({
    data,
    useSystemFonts: true,
    isEvalSupported: false,
  }).promise;

  const pages: ManualPage[] = [];
  let emptyPages = 0;
  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i);
    const content = await page.getTextContent();
    const text = content.items
      .map((it) => ("str" in it ? it.str : ""))
      .join(" ")
      .replace(/\s+/g, " ")
      .trim();
    if (text.length === 0) emptyPages++;
    pages.push({ page: i, text });
    if (i % 25 === 0) console.log(`  ...${i}/${doc.numPages} Seiten`);
  }

  if (emptyPages === doc.numPages) {
    console.error(
      "\nFEHLER: Keine einzige Seite enthielt extrahierbaren Text. " +
        "Das PDF ist vermutlich eingescannt (nur Bilder) — dann braucht es OCR. " +
        "Sag dem Entwickler Bescheid.",
    );
    process.exit(2);
  }
  if (emptyPages > 0) {
    console.warn(
      `\nHinweis: ${emptyPages} von ${doc.numPages} Seiten ohne Text (evtl. Bildseiten).`,
    );
  }

  fs.mkdirSync(outDir, { recursive: true });
  const index = {
    model: modelLabel,
    pageCount: doc.numPages,
    createdAt: new Date().toISOString(),
    pages,
  };
  fs.writeFileSync(outFile, JSON.stringify(index));
  console.log(
    `\nFertig: ${doc.numPages} Seiten indexiert → ${outFile}\nModell: ${modelLabel}`,
  );
}

main().catch((err) => {
  console.error("Indexierung fehlgeschlagen:", err);
  process.exit(1);
});
