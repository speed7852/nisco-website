import test from "node:test";
import assert from "node:assert/strict";
import worker from "./index.js";

const ORIGIN = "https://nisco-website.pages.dev";
const DEVICE = "0f8b6c2e-1d3a-4c5b-9e7f-a1b2c3d4e5f6";

function harness({ limited = false } = {}) {
  const writes = [];
  const env = {
    ALLOWED_ORIGIN: ORIGIN,
    VEHICLE_COMMENT_RATE_LIMITER: { limit: async () => ({ success: !limited }) },
    DB: { prepare(sql) { return { bind(...values) { return {
      async all() {
        if (sql.includes("FROM page_comments")) return { results: [{ id: "c1", item: "kvistsms", author: "Noor", comment: "Nice", created_at: "2026-12-17T10:00:00.000Z" }] };
        if (sql.includes("FROM page_shortlists")) return { results: [{ item: "kvistsms", name: "Noor", created_at: "2026-12-17T10:00:00.000Z" }] };
        return { results: [] };
      },
      async run() { writes.push({ sql, values }); return { success: true, meta: { changes: 1 } }; }
    }; } }; } }
  };
  async function call(path, { method = "GET", body, origin = ORIGIN } = {}) {
    const init = { method, headers: { Origin: origin } };
    if (body !== undefined) { init.headers["Content-Type"] = "application/json"; init.body = JSON.stringify(body); }
    const res = await worker.fetch(new Request("https://worker.test" + path, init), env);
    return { status: res.status, body: await res.json().catch(() => ({})) };
  }
  return { call, writes };
}

test("lists comments and shortlists for a known page without exposing device ids", async () => {
  const h = harness();
  const r = await h.call("/page-comments?page=endeavour-tn");
  assert.equal(r.status, 200);
  assert.equal(r.body.comments[0].author, "Noor");
  assert.equal(r.body.shortlists[0].item, "kvistsms");
  assert.equal("device" in r.body.shortlists[0], false);
});

test("rejects unknown pages and foreign origins", async () => {
  const h = harness();
  assert.equal((await h.call("/page-comments?page=other")).status, 400);
  assert.equal((await h.call("/page-comments?page=endeavour-tn", { origin: "https://evil.test" })).status, 403);
});

test("saves a comment with a default author", async () => {
  const h = harness();
  const r = await h.call("/page-comments", { method: "POST", body: { page: "endeavour-tn", item: "kvistsms", comment: "  Call this one first  " } });
  assert.equal(r.status, 201);
  assert.equal(r.body.comment.author, "Guest");
  assert.match(h.writes[0].sql, /INSERT INTO page_comments/);
  assert.deepEqual(h.writes[0].values.slice(1, 5), ["endeavour-tn", "kvistsms", "Guest", "Call this one first"]);
});

test("validates comment payloads", async () => {
  const h = harness();
  assert.equal((await h.call("/page-comments", { method: "POST", body: { page: "endeavour-tn", item: "Bad Item!", comment: "x" } })).status, 400);
  assert.equal((await h.call("/page-comments", { method: "POST", body: { page: "endeavour-tn", item: "kvistsms", comment: "   " } })).status, 400);
  assert.equal((await h.call("/page-comments", { method: "POST", body: { page: "endeavour-tn", item: "kvistsms", comment: "x".repeat(2001) } })).status, 400);
  assert.equal(h.writes.length, 0);
});

test("adds and removes a shortlist for one device", async () => {
  const h = harness();
  const add = await h.call("/page-shortlist", { method: "POST", body: { page: "endeavour-tn", item: "kvistsms", device: DEVICE, name: "Noor", on: true } });
  assert.equal(add.status, 200);
  assert.match(h.writes[0].sql, /INSERT INTO page_shortlists[\s\S]*ON CONFLICT/);
  const remove = await h.call("/page-shortlist", { method: "POST", body: { page: "endeavour-tn", item: "kvistsms", device: DEVICE, on: false } });
  assert.equal(remove.status, 200);
  assert.match(h.writes[1].sql, /DELETE FROM page_shortlists/);
  assert.deepEqual(h.writes[1].values, ["endeavour-tn", "kvistsms", DEVICE]);
});

test("validates shortlist payloads and applies the rate limit", async () => {
  const h = harness();
  assert.equal((await h.call("/page-shortlist", { method: "POST", body: { page: "endeavour-tn", item: "kvistsms", device: "nope", on: true } })).status, 400);
  assert.equal((await h.call("/page-shortlist", { method: "POST", body: { page: "endeavour-tn", item: "kvistsms", device: DEVICE, on: "yes" } })).status, 400);
  const limited = harness({ limited: true });
  assert.equal((await limited.call("/page-shortlist", { method: "POST", body: { page: "endeavour-tn", item: "kvistsms", device: DEVICE, on: true } })).status, 429);
});

test("leaves the existing vehicle comments route unchanged", async () => {
  const h = harness();
  assert.equal((await h.call("/vehicle-comments?vehicle_id=99")).status, 400);
});
