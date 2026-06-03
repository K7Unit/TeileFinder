/**
 * One-time local indexer: reads a text-based manual PDF and writes a flat
 * per-page text index to server/data/manual-index.json — an array of
 * { page: number, text: string }.
 *
 * PDF path comes from an arg or the MANUAL_PDF env var:
 *   npm run index-manual -- "C:\\pfad\\zum\\handbuch.pdf"
 *   MANUAL_PDF=./handbuch.pdf npm run index-manual
 *
 * Costs nothing (no API call) — pure local text extraction. Both the PDF and
 * the generated JSON are gitignored; the user's document stays private.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
// Legacy build runs in Node without a separate worker.
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const pdfPath = process.argv[2] ?? process.env.MANUAL_PDF;
if (!pdfPath) {
  console.error(
    'Aufruf: npm run index-manual -- "<pfad/zum/handbuch.pdf>"  (oder MANUAL_PDF setzen)',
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

async function main(): Promise<void> {
  console.log(`Lese PDF: ${pdfPath}`);
  const data = new Uint8Array(fs.readFileSync(pdfPath as string));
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
        "Das PDF ist vermutlich eingescannt (nur Bilder) — dann braucht es OCR.",
    );
    process.exit(2);
  }
  if (emptyPages > 0) {
    console.warn(
      `\nHinweis: ${emptyPages} von ${doc.numPages} Seiten ohne Text (evtl. Bildseiten).`,
    );
  }

  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(outFile, JSON.stringify(pages));
  console.log(`\nFertig: ${doc.numPages} Seiten indexiert → ${outFile}`);
}

main().catch((err) => {
  console.error("Indexierung fehlgeschlagen:", err);
  process.exit(1);
});
