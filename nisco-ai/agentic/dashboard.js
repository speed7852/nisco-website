export const DASHBOARD_HTML = String.raw`<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="theme-color" content="#101827"><title>NISCO Agent Control Centre</title>
<style>
:root{color-scheme:dark;font-family:Inter,ui-sans-serif,system-ui,-apple-system,Segoe UI,sans-serif;background:#0b1220;color:#eef3fb}
*{box-sizing:border-box}body{margin:0;background:radial-gradient(ellipse at top,#1b3150 0,#0b1220 55%);min-height:100vh}
main{max-width:980px;margin:auto;padding:28px 18px 64px}.top{display:flex;justify-content:space-between;align-items:center;gap:16px;flex-wrap:wrap}
.brand{display:flex;align-items:center;gap:12px}.mark{width:42px;height:42px;border-radius:13px;background:linear-gradient(135deg,#38bdf8,#2563eb);display:grid;place-items:center;font-weight:900;font-size:20px}
h1{font-size:clamp(25px,5vw,38px);margin:24px 0 6px}.muted{color:#a8b7cb}.sub{margin:0 0 24px}
.panel{background:#111d2e;border:1px solid #2a3b52;border-radius:18px;padding:20px;margin:16px 0;box-shadow:0 12px 32px #0002}
.row{display:flex;gap:10px;align-items:center;flex-wrap:wrap}.grow{flex:1;min-width:220px}
label{display:block;font-size:13px;color:#b9c8da;margin:0 0 8px}input,textarea{width:100%;background:#0a1423;color:#f8fbff;border:1px solid #40536d;border-radius:11px;padding:13px;font:inherit}
textarea{min-height:110px;resize:vertical}button{border:0;border-radius:11px;padding:12px 17px;font-weight:700;font-size:14px;cursor:pointer;background:#2563eb;color:white}button.secondary{background:#24364e;color:#e8f0fb}button:disabled{opacity:.55;cursor:wait}
.status{font-size:13px;padding:7px 10px;border-radius:99px;background:#273449;color:#d8e6f7}.status.ok{background:#123b32;color:#86efc1}.status.bad{background:#4a2028;color:#fecaca}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:10px}.agent{background:#0c1727;border:1px solid #2a3c53;border-radius:13px;padding:14px}.agent b{display:block;margin-bottom:5px}.agent small{color:#a8b7cb;line-height:1.45}
.task{border-left:3px solid #38bdf8;background:#0c1727;padding:13px 15px;border-radius:8px;margin:10px 0}.task h3{font-size:15px;margin:0 0 6px}.task p{margin:0;color:#b9c8da;line-height:1.5}.meta{font-size:12px;color:#8fa5c0;margin-top:8px}
pre{white-space:pre-wrap;overflow-wrap:anywhere;color:#cbd5e1;background:#08111e;padding:12px;border-radius:10px}
footer{font-size:12px;color:#8fa1b8;text-align:center;margin-top:28px}
[hidden]{display:none!important}
</style></head>
<body><main>
<header class="top"><div class="brand"><div class="mark">N</div><div><strong>NISCO AI</strong><div class="muted" style="font-size:12px">Agent Control Centre · Staging</div></div></div><span id="connection" class="status">Not connected</span></header>
<h1>Coordinate work with AI agents.</h1><p class="muted sub">Create structured plans across five specialist agents. This staging dashboard plans and drafts only; it does not send messages, change systems or deploy production.</p>
<section class="panel">
<h2 style="font-size:18px;margin:0 0 14px">Secure connection</h2>
<div class="row"><div class="grow"><label for="token">Private staging access token</label><input id="token" type="password" autocomplete="off" placeholder="Paste your NISCO staging token"></div><button id="connect">Connect</button></div>
<p class="muted" style="font-size:12px;margin:10px 0 0">Your token stays in this page's memory and is not saved to browser storage. You will need to enter it again after refreshing.</p><p id="message" role="status" class="muted" style="margin-bottom:0">Open the connection using your staging token.</p>
</section>
<section class="panel"><h2 style="font-size:18px;margin:0 0 14px">Your specialist agents</h2><div class="grid" id="agents">
<div class="agent"><b>Business Development</b><small>Qualifies opportunities and drafts proposals.</small></div>
<div class="agent"><b>Project Management</b><small>Plans milestones, delivery and risks.</small></div>
<div class="agent"><b>Development</b><small>Prepares implementation and test plans.</small></div>
<div class="agent"><b>Marketing</b><small>Drafts campaign plans and content.</small></div>
<div class="agent"><b>Customer Support</b><small>Classifies enquiries and drafts replies.</small></div>
</div></section>
<section class="panel"><h2 style="font-size:18px;margin:0 0 12px">Start an agent run</h2><label for="goal">What would you like NISCO AI to plan?</label><textarea id="goal" maxlength="2000" placeholder="Example: Prepare a proposal and delivery plan for a customer who needs an e-commerce website."></textarea><div class="row" style="justify-content:space-between;margin-top:12px"><span class="muted" style="font-size:12px">Maximum 2,000 characters · Plan-only mode</span><button id="run" disabled>Create AI plan</button></div></section>
<section class="panel" id="proposalPanel" hidden><h2 style="font-size:18px;margin:0 0 12px">Consolidated client proposal</h2><pre id="proposal"></pre></section>
<section class="panel" id="resultPanel" hidden><div class="row" style="justify-content:space-between"><h2 style="font-size:18px;margin:0">Agent plan</h2><div class="row"><span id="runStatus" class="status"></span><button id="copyAll" class="secondary" type="button">Copy all results</button></div></div><p id="copyMessage" class="muted" role="status" aria-live="polite" style="font-size:12px;margin:8px 0" hidden></p><p id="summary" class="muted"></p><div id="tasks"></div><details style="margin-top:14px"><summary class="muted">Technical response</summary><pre id="raw"></pre></details></section>
<footer>NISCO Agentic AI · Isolated staging environment · Production access disabled</footer>
</main>
<script>
(()=> {
let accessToken = "";
let latestResult = null;
const $ = id => document.getElementById(id);
function setMessage(text, kind) { $("message").textContent=text; $("connection").textContent=kind==="ok"?"Connected":kind==="bad"?"Connection failed":"Not connected"; $("connection").className="status "+(kind||""); }
function authHeaders(){return {"Authorization":"Bearer "+accessToken};}
$("connect").addEventListener("click", async()=>{
 const candidate=$("token").value.trim();
 if(!candidate){setMessage("Enter your staging token to connect.","bad");return;}
 $("connect").disabled=true;
 try{
  const response=await fetch("/health",{headers:{"Authorization":"Bearer "+candidate},cache:"no-store"});
  const data=await response.json();
  if(!response.ok) throw new Error(data.error||"Authentication failed.");
  accessToken=candidate; $("token").value=""; $("run").disabled=false;
  setMessage("Connected to "+data.service+". Mode: "+data.mode+".","ok");
 }catch(error){accessToken="";$("run").disabled=true;setMessage(error.message||"Could not connect.","bad");}
 finally{$("connect").disabled=false;}
});
$("copyAll").addEventListener("click",async()=>{
 if(!latestResult)return;
 const data=latestResult;
 const lines=[
  "NISCO AI — COMPLETE AGENT RUN",
  "Goal: "+(data.goal||""),
  "Status: "+(data.status||""),
  "Environment: "+(data.environment||""),
  "Execution mode: "+(data.executionMode||""),
  "",
  "SUMMARY",
  data.summary||"",
  "",
  "SPECIALIST OUTPUTS",
  ...(data.tasks||[]).flatMap((task,index)=>[
   "",
   (index+1)+". "+(task.title||task.action||"Specialist task"),
   "Agent: "+(task.agentId||""),
   "Status: "+(task.status||""),
   "Task: "+(task.description||""),
   "Output:",
   (task.result||"No output returned.")
  ]),
  "",
  "NOTE",
  data.note||""
 ];
 const text=lines.join("\n");
 const feedback=$("copyMessage");
 try{
  if(navigator.clipboard&&navigator.clipboard.writeText){
   await navigator.clipboard.writeText(text);
  }else{
   const area=document.createElement("textarea");
   area.value=text;area.setAttribute("readonly","");
   area.style.position="fixed";area.style.opacity="0";
   document.body.append(area);area.select();
   const copied=document.execCommand("copy");area.remove();
   if(!copied)throw new Error("Clipboard access is unavailable in this browser.");
  }
  feedback.textContent="All agent outputs copied. Paste the complete result into ChatGPT.";
  feedback.hidden=false;
 }catch(error){
  feedback.textContent="Could not access clipboard. Please allow clipboard access in your browser and try again.";
  feedback.hidden=false;
 }
});
$("run").addEventListener("click",async()=>{
 const goal=$("goal").value.trim(); if(!goal)return;
 $("run").disabled=true;$("run").textContent="Planning…";
 $("resultPanel").hidden=true;
 try{
  const response=await fetch("/runs",{method:"POST",headers:{...authHeaders(),"Content-Type":"application/json"},body:JSON.stringify({goal}),cache:"no-store"});
  const data=await response.json(); if(!response.ok)throw new Error(data.error||"Planning failed.");
  latestResult=data; $("copyAll").disabled=false; $("copyMessage").hidden=true;
  $("runStatus").textContent=data.status+" · "+data.environment+" · "+data.executionMode;
  $("summary").textContent=data.summary||data.note||"Plan prepared.";
  const tasks=$("tasks");tasks.replaceChildren();
  for(const task of (data.tasks||[])){
   const article=document.createElement("article");article.className="task";
   const title=document.createElement("h3");title.textContent=task.title||task.action;
   const desc=document.createElement("p");desc.textContent=task.description||"";
   const meta=document.createElement("div");meta.className="meta";meta.textContent=(task.agentId||"agent")+" · "+(task.actionType||"draft")+" · "+(task.status||"planned");
   article.append(title,desc,meta);
   if(task.result){const output=document.createElement("p");output.style.marginTop="12px";output.style.whiteSpace="pre-wrap";output.textContent=task.result;article.append(output);}
   tasks.append(article);
  }
  $("raw").textContent=JSON.stringify(data,null,2);$("resultPanel").hidden=false;
  $("proposal").textContent=data.proposal||"Consolidated proposal was not returned.";
  $("proposalPanel").hidden=!data.proposal;
 }catch(error){setMessage(error.message||"Request failed.","bad");}
 finally{$("run").disabled=!accessToken;$("run").textContent="Create AI plan";}
});
})();
</script></body></html>`;
