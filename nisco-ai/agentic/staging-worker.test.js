import test from "node:test";
import assert from "node:assert/strict";
import worker from "./staging-worker.js";

const env = { NISCO_AGENTIC_STAGING_TOKEN: "x".repeat(48) };

test("serves the dashboard shell without exposing API access", async () => {
  const response = await worker.fetch(new Request("https://staging.example/dashboard"), env);
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type"), /text\/html/);
  const body = await response.text();
  assert.match(body, /NISCO Agent Control Centre/);
  assert.match(body, /Private staging access token/);
  assert.match(body, /session|memory/i);\n  assert.match(body, /id="copyAll"/);\n  assert.match(body, /Copy all results/);\n  assert.match(body, /SPECIALIST OUTPUTS/);
});

test("protects health endpoint when no bearer token is supplied", async () => {
  const response = await worker.fetch(new Request("https://staging.example/health"), env);
  assert.equal(response.status, 401);
});

test("returns staging health only to an authenticated caller", async () => {
  const response = await worker.fetch(new Request("https://staging.example/health", {
    headers: { Authorization: "Bearer " + env.NISCO_AGENTIC_STAGING_TOKEN }
  }), env);
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.equal(body.service, "nisco-agentic-staging");
  assert.equal(body.productionAccess, false);
});

test("rejects unauthenticated run creation", async () => {
  const response = await worker.fetch(new Request("https://staging.example/runs", {
    method: "POST", headers: {"Content-Type":"application/json"},
    body: JSON.stringify({goal:"Prepare a business proposal"})
  }), {...env, AI:{run:async()=>({response:"{}"})}});
  assert.equal(response.status, 401);
});
