import { test } from "node:test";
import assert from "node:assert/strict";
import { makeSnippet, rankPages, type ManualPage } from "./manual.js";

// Small mock manual index (stand-in for manual-index.json).
const PAGES: ManualPage[] = [
  { page: 1, text: "Inhaltsverzeichnis und allgemeine Sicherheitshinweise." },
  {
    page: 2,
    text: "Fehlercode P0301 Zündaussetzer Zylinder 1. Zündspule prüfen und tauschen. Teilenummer 12 13 7 594 937.",
  },
  { page: 3, text: "Bremsbeläge vorne wechseln, Drehmoment der Schrauben beachten." },
  { page: 4, text: "Zündkerzen Wechselintervall sowie Hinweise zu Zündaussetzern am Zylinder." },
];

test("OBD code returns the matching page as top hit", () => {
  const results = rankPages(PAGES, "P0301", 3);
  assert.ok(results.length > 0, "should return at least one page");
  assert.equal(results[0].page, 2, "page 2 contains P0301 and must rank first");
  assert.ok(results[0].score >= 50, "exact code match should score highly");
});

test("OEM part number (grouped digits) matches despite spaces", () => {
  const results = rankPages(PAGES, "12137594937", 3);
  assert.equal(results[0].page, 2, "page 2 holds the part number 12 13 7 594 937");
});

test("keyword query ranks the most relevant page first and sorts by score desc", () => {
  const results = rankPages(PAGES, "Zündaussetzer Zylinder", 4);
  assert.equal(results[0].page, 2, "page 2 mentions the symptom most directly");
  assert.ok(results.map((r) => r.page).includes(4), "page 4 also mentions the symptom");
  for (let i = 1; i < results.length; i++) {
    assert.ok(results[i - 1].score >= results[i].score, "scores must be descending");
  }
});

test("no match returns an empty list", () => {
  assert.equal(rankPages(PAGES, "xyznichtvorhanden", 3).length, 0);
});

test("snippet contains the matched code", () => {
  const snippet = makeSnippet(PAGES[1].text, "P0301");
  assert.ok(snippet.includes("P0301"), "snippet should be built around the match");
});
