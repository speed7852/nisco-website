import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const [html, css, js] = await Promise.all([
  readFile(new URL("../tools.html", import.meta.url), "utf8"),
  readFile(new URL("../tools.css", import.meta.url), "utf8"),
  readFile(new URL("../tools.js", import.meta.url), "utf8")
]);

test("free tools page exposes the five intended calculators", () => {
  for (const phrase of ["Tax / VAT calculator", "Profit margin calculator", "Markup calculator", "Project cost estimator", "Hourly rate calculator"]) assert.ok(html.includes(phrase), phrase);
  assert.match(html, /No sign-up\. No cost/);
  assert.match(html, /not tax, accounting, legal or investment advice/);
});

test("calculators have accessible labels, result regions and browser-only calculations", () => {
  for (const id of ["tax-result", "margin-result", "markup-result", "project-result", "rate-result"]) assert.match(html, new RegExp(`id="${id}" aria-live="polite"`));
  assert.match(html, /Your result will appear here/);
  assert.match(js, /addEventListener\("click"/);
  assert.match(js, /Intl\.NumberFormat/);
  assert.doesNotMatch(js, /fetch\s*\(|XMLHttpRequest|sendBeacon/);
});

test("tools page is responsive and links back to NISCO services", () => {
  assert.match(html, /href="index\.html#services"/);
  assert.match(html, /href="index\.html#consultation"/);
  assert.match(css, /@media\(max-width:620px\)/);
  assert.match(css, /:focus/);
});
