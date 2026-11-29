import test from "node:test";
import assert from "node:assert/strict";
import { createModelPlan, validateModelPlan } from "./model-planner.js";

const valid = {workflowId:"test",summary:"Prepare a plan",tasks:[
  {agentId:"business",action:"qualify_scope",actionType:"read",title:"Review scope",description:"Identify requested outcomes."},
  {agentId:"project",action:"prepare_plan",actionType:"draft",title:"Draft plan",description:"Prepare milestones and risks."},
  {agentId:"development",action:"prepare_technical_plan",actionType:"draft",title:"Draft technical plan",description:"Prepare technical recommendations."},
  {agentId:"marketing",action:"prepare_marketing_plan",actionType:"draft",title:"Draft marketing plan",description:"Prepare promotion recommendations."},
  {agentId:"support",action:"prepare_support_plan",actionType:"draft",title:"Draft support plan",description:"Prepare customer support recommendations."}
]};

test("validates a structured plan and assigns stable task IDs", () => {
  const plan = validateModelPlan(valid,"run-1");
  assert.equal(plan.tasks.length,5);
  assert.equal(plan.tasks[0].id,"run-1-task-1");
  assert.equal(plan.tasks[1].approvalRequired,false);
});
test("rejects unknown agents and unsupported actions", () => {
  assert.throws(() => validateModelPlan({...valid,tasks:[{...valid.tasks[0],agentId:"root"}]},"r"),/unknown agent/);
  assert.throws(() => validateModelPlan({...valid,tasks:[{...valid.tasks[0],actionType:"deploy"}]},"r"),/side-effecting/);
});
test("rejects excessive tasks and malformed model output", () => {
  assert.throws(() => validateModelPlan({tasks:Array(9).fill(valid.tasks[0])},"r"),/exactly five/);
  assert.throws(() => validateModelPlan({tasks:valid.tasks.slice(0,2)},"r"),/exactly five/);
  assert.throws(() => validateModelPlan("not json","r"),/valid JSON/);
});
test("model adapter sends a constrained prompt and validates its response", async () => {
  let captured;
  const ai = {run:async (model,args) => {captured={model,args};return {response:JSON.stringify(valid)};}};
  const plan = await createModelPlan({goal:"Plan a website",runId:"r-1",ai});
  assert.equal(plan.tasks.length,5);
  assert.match(captured.args.messages[0].content,/only JSON/);
  assert.match(captured.args.messages[0].content,/Never request write/);
});
test("model adapter fails closed without AI binding", async () => {
  await assert.rejects(() => createModelPlan({goal:"x",runId:"r",ai:null}),/binding/);
});
