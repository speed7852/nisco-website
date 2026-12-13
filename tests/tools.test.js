import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const [html, css, js] = await Promise.all([
  readFile(new URL("../tools.html", import.meta.url), "utf8"),
  readFile(new URL("../tools.css", import.meta.url), "utf8"),
  readFile(new URL("../tools.js", import.meta.url), "utf8")
]);

const tools = [
  "Tax / VAT calculator", "Profit margin calculator", "Markup calculator",
  "Project cost estimator", "Hourly rate calculator", "Break-even calculator",
  "Loan EMI calculator", "Take-home salary estimator", "Working days calculator",
  "Project end-date planner", "Team capacity planner", "RAID log entry builder",
  "Project RAG status report", "Meeting minutes generator", "CV keyword match checker",
  "SEO title preview", "Meta description checker", "Social caption starter",
  "UTM link builder", "Website launch checklist"
];

test("free tools page exposes all 20 named tools", () => {
  for (const phrase of tools) assert.ok(html.includes(phrase), phrase);
  assert.match(html, /No sign-up\. No cost/);
  assert.match(html, /Your entries stay in your browser/);
  assert.match(html, /not tax, accounting, legal, financial, recruitment or investment advice/);
});

test("all interactive calculators have result regions and matching handlers", () => {
  for (const id of [
    "tax-result","margin-result","markup-result","project-result","rate-result",
    "be-result","emi-result","salary-result","workdays-result","timeline-result",
    "capacity-result","raid-result","rag-result","minutes-result","cv-result",
    "seo-title-result","meta-result","social-result","utm-result","checklist-result"
  ]) assert.match(html, new RegExp(`id="${id}" aria-live="polite"`));
  for (const handler of ["tax","margin","markup","project","rate","breakeven","emi","salary","workdays","timeline","capacity","raid","rag","minutes","cvcheck","seotitle","metadesc","social","utm"]) {
    assert.match(js, new RegExp(`${handler}\\(\\)`), handler);
  }
  assert.match(js, /addEventListener\("click"/);
  assert.match(js, /addEventListener\("change"/);
});

test("user-entered tool data stays in browser and is rendered as text", () => {
  assert.match(js, /textContent = message/);
  assert.doesNotMatch(js, /fetch\s*\(|XMLHttpRequest|sendBeacon|innerHTML/);
  assert.match(html, /calculator inputs are not sent to NISCO|Your entries stay in your browser/);
});

test("tools page remains responsive, accessible and linked to NISCO", () => {
  assert.match(html, /href="index\.html#services"/);
  assert.match(html, /href="index\.html#consultation"/);
  assert.match(html, /aria-live="polite"/);
  assert.match(css, /@media\(max-width:620px\)/);
  assert.match(css, /textarea:focus/);
  assert.match(css, /\.checklist/);
});
