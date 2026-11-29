import test from "node:test";
import assert from "node:assert/strict";
import { completeTask, evaluateActionPolicy, listAgents, planRun } from "./index.js";

test("registers all five specialised agents", () => {
  assert.deepEqual(listAgents().map(agent => agent.id), ["business","project","development","marketing","support"]);
});
test("plans website delivery across business, project and development", () => {
  const run = planRun({goal:"Build a business website",runId:"test-website-1"});
  assert.equal(run.workflowId,"website_delivery");
  assert.deepEqual([...new Set(run.tasks.map(task => task.agentId))],["business","project","development"]);
  assert.ok(run.tasks.every(task => task.status === "planned"));
});
test("plans marketing, support and business workflows", () => {
  assert.equal(planRun({goal:"Prepare an SEO campaign",runId:"m1"}).workflowId,"marketing_campaign");
  assert.equal(planRun({goal:"Respond to a customer complaint",runId:"s1"}).workflowId,"customer_support");
  assert.equal(planRun({goal:"Prepare a client proposal",runId:"b1"}).workflowId,"business_opportunity");
});
test("rejects missing goals and run IDs", () => {
  assert.throws(() => planRun({runId:"x"}),/goal/);
  assert.throws(() => planRun({goal:"Plan work"}),/runId/);
});
test("read and draft actions are non-side-effecting", () => {
  assert.equal(evaluateActionPolicy({actionType:"read"}).allowed,true);
  assert.equal(evaluateActionPolicy({actionType:"draft"}).allowed,true);
});
test("write and external actions require exact attributable approval", () => {
  const approval={approved:true,action:"send_customer_email",resource:"lead-123",approvedBy:"owner",approvalId:"approval-123"};
  assert.equal(evaluateActionPolicy({actionType:"external",action:"send_customer_email",resource:"lead-123"}).allowed,false);
  assert.equal(evaluateActionPolicy({actionType:"external",action:"send_customer_email",resource:"lead-123",approval}).allowed,true);
  assert.equal(evaluateActionPolicy({actionType:"external",action:"send_customer_email",resource:"lead-456",approval}).allowed,false);
});
test("production deployment requires explicit approval for exact target", () => {
  const input={actionType:"deploy",environment:"production",action:"deploy_worker",resource:"nisco-ai"};
  assert.equal(evaluateActionPolicy(input).allowed,false);
  assert.equal(evaluateActionPolicy({...input,approval:{approved:true,environment:"production",action:"deploy_worker",resource:"nisco-ai",approvedBy:"owner",approvalId:"prod-1"}}).allowed,true);
});
test("completes tasks and advances run state", () => {
  const run=planRun({goal:"Prepare a proposal",runId:"run-1"});
  completeTask(run,run.tasks[0].id,{summary:"Scope reviewed"});
  assert.equal(run.status,"in_progress");
  for (const task of run.tasks.slice(1)) completeTask(run,task.id,{ready:true});
  assert.equal(run.status,"completed");
  assert.throws(() => completeTask(run,run.tasks[0].id),/Only planned/);
});
