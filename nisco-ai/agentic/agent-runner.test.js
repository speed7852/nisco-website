import test from "node:test";
import assert from "node:assert/strict";
import { executeDraftPlan } from "./agent-runner.js";

const plan = {tasks:[
  {id:"r-1",agentId:"business",action:"qualify",actionType:"read",title:"Qualify opportunity",description:"Identify the business need."},
  {id:"r-2",agentId:"project",action:"plan",actionType:"draft",title:"Draft roadmap",description:"Create milestones from the opportunity."},
  {id:"r-3",agentId:"development",action:"design",actionType:"draft",title:"Draft implementation",description:"Recommend a technical approach."}
]};

test("executes specialist agents sequentially, passes context and consolidates a proposal", async () => {
  const calls=[];
  const ai={run:async(_model,args)=>{
    const input=JSON.parse(args.messages[1].content);
    calls.push(input);
    if (!input.assignedTask) return {response:"Consolidated client proposal with assumptions, roadmap and open questions."};
    return {response:"Output from "+input.assignedTask.title};
  }};
  const result=await executeDraftPlan({plan,goal:"Build a supermarket website",ai});
  assert.equal(result.status,"completed");
  assert.equal(result.tasks.length,3);
  assert.equal(result.tasks[2].status,"completed");
  assert.match(calls[2].previousAgentOutputs,/Qualify opportunity/);
  assert.match(calls[2].previousAgentOutputs,/Draft roadmap/);
  assert.equal(calls.length,4);
  assert.match(result.proposal,/Consolidated client proposal/);
  assert.equal(result.executionMode,"sequential-agent-drafts-with-consolidation");
});
test("rejects side-effecting tasks before running them", async () => {
  let called=false;
  const ai={run:async()=>{called=true;return {response:"x"};}};
  await assert.rejects(()=>executeDraftPlan({plan:{tasks:[{...plan.tasks[0],actionType:"deploy"}]},goal:"x",ai}),/Side-effecting/);
  assert.equal(called,false);
});
test("fails closed when the model returns an empty result", async () => {
  const ai={run:async()=>({response:"  "})};
  await assert.rejects(()=>executeDraftPlan({plan:{tasks:[plan.tasks[0]]},goal:"x",ai}),/empty result/);
});
test("requires a valid plan and AI binding", async () => {
  await assert.rejects(()=>executeDraftPlan({plan,goal:"x",ai:null}),/binding/);
  await assert.rejects(()=>executeDraftPlan({plan:{tasks:[]},goal:"x",ai:{run(){}}}),/validated plan/);
});
