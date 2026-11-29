import { createModelPlan } from "./model-planner.js";
import { executeDraftPlan } from "./agent-runner.js";
import { DASHBOARD_HTML } from "./dashboard.js";

function response(data, status = 200, extraHeaders = {}) {
  return Response.json(data, {status, headers: {"Cache-Control":"no-store", "X-Content-Type-Options":"nosniff", "Referrer-Policy":"no-referrer", ...extraHeaders}});
}
function htmlResponse() {
  return new Response(DASHBOARD_HTML, {
    status: 200,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "no-referrer",
      "X-Frame-Options": "DENY",
      "Content-Security-Policy": "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'"
    }
  });
}
async function readBody(request, maxBytes = 6000) {
  const length = Number(request.headers.get("Content-Length") || 0);
  if (length > maxBytes) return {error:"Request too large.",status:413};
  const text = await request.text();
  if (new TextEncoder().encode(text).byteLength > maxBytes) return {error:"Request too large.",status:413};
  try { return {data:JSON.parse(text)}; } catch { return {error:"Invalid JSON.",status:400}; }
}
function authorized(request, env) {
  const expected = env.NISCO_AGENTIC_STAGING_TOKEN;
  const supplied = request.headers.get("Authorization") || "";
  return typeof expected === "string" && expected.length >= 32 &&
    supplied.startsWith("Bearer ") && supplied.slice(7) === expected;
}
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method === "GET" && (url.pathname === "/" || url.pathname === "/dashboard")) {
      return htmlResponse();
    }
    if (!authorized(request, env)) return response({error:"Unauthorized"},401);
    if (request.method === "GET" && url.pathname === "/health") {
      return response({service:"nisco-agentic-staging",status:"ready",mode:"plan-only",productionAccess:false});
    }
    if (request.method !== "POST" || url.pathname !== "/runs") {
      return response({error:"Not found"},404);
    }
    if (!env.AI) return response({error:"Workers AI binding is unavailable."},503);
    if (!(request.headers.get("Content-Type") || "").toLowerCase().includes("application/json")) {
      return response({error:"Content-Type must be application/json."},415);
    }
    const parsed = await readBody(request);
    if (parsed.error) return response({error:parsed.error},parsed.status);
    const goal = parsed.data?.goal;
    if (typeof goal !== "string" || !goal.trim() || goal.length > 2000) {
      return response({error:"A goal between 1 and 2,000 characters is required."},400);
    }
    const runId = crypto.randomUUID();
    try {
      const plan = await createModelPlan({goal:goal.trim(),runId,ai:env.AI});
      const execution = await executeDraftPlan({plan,goal:goal.trim(),ai:env.AI});
      return response({
        id:runId,
        goal:goal.trim(),
        status:execution.status,
        environment:"staging",
        executionMode:execution.executionMode,
        note:"Specialist agents completed sequential analysis and draft work only. No external actions or production deployment were executed.",
        workflowId:plan.workflowId,
        summary:plan.summary,
        tasks:execution.tasks,
        proposal:execution.proposal
      });
    } catch (error) {
      console.error("NISCO Agentic planning failed", error);
      return response({error:"The agent plan could not be validated. No tasks were executed."},502);
    }
  }
};
