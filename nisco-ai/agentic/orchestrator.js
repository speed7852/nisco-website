import { AGENTS } from "./agents.js";

const WORKFLOWS = [
  { id: "website_delivery", match: /\b(website|web app|web application|e-commerce|ecommerce|landing page)\b/i, tasks: [["business","qualify_scope","read"],["project","create_delivery_plan","draft"],["development","prepare_implementation_plan","draft"],["development","prepare_test_plan","draft"]] },
  { id: "marketing_campaign", match: /\b(marketing|campaign|seo|social media|content calendar|advertising)\b/i, tasks: [["business","clarify_business_objective","read"],["marketing","prepare_campaign_brief","draft"],["marketing","prepare_content_calendar","draft"],["project","prepare_measurement_plan","draft"]] },
  { id: "customer_support", match: /\b(customer|support|complaint|enquiry|inquiry|ticket|service request)\b/i, tasks: [["support","classify_request","read"],["support","prepare_response_draft","draft"],["business","identify_follow_up_opportunity","draft"]] },
  { id: "business_opportunity", match: /\b(proposal|quotation|lead|prospect|client|business|opportunity)\b/i, tasks: [["business","qualify_opportunity","read"],["business","prepare_proposal_draft","draft"],["project","prepare_estimate_inputs","draft"]] },
  { id: "software_delivery", match: /\b(code|bug|deploy|deployment|application|software|automation|integration)\b/i, tasks: [["development","analyse_technical_request","read"],["development","prepare_implementation_plan","draft"],["project","prepare_delivery_checklist","draft"]] }
];
const DEFAULT_WORKFLOW = { id: "general_business", tasks: [["business","clarify_goal","read"],["project","prepare_next_steps","draft"]] };
function clean(value, max = 2000) { return typeof value === "string" ? value.trim().slice(0,max) : ""; }

export function planRun({ goal, runId, requestedBy = "owner", context = {}, createdAt = new Date().toISOString() } = {}) {
  const cleanGoal = clean(goal);
  if (!cleanGoal) throw new TypeError("A non-empty goal is required.");
  const workflow = WORKFLOWS.find(item => item.match.test(cleanGoal)) || DEFAULT_WORKFLOW;
  const id = clean(runId,100);
  if (!id) throw new TypeError("A runId is required for traceability.");
  const tasks = workflow.tasks.map(([agentId, action, actionType], index) => ({
    id: id + "-task-" + (index + 1), sequence: index + 1, agentId, action, actionType,
    status: "planned", approvalRequired: actionType !== "read" && actionType !== "draft", result: null
  }));
  return { id, workflowId: workflow.id, goal: cleanGoal, requestedBy: clean(requestedBy,120) || "owner",
    createdAt, context: context && typeof context === "object" && !Array.isArray(context) ? context : {},
    status: "planned", tasks };
}

export function evaluateActionPolicy({ actionType, environment = "staging", approval = null, action, resource } = {}) {
  if (!["read","draft","write","external","deploy"].includes(actionType)) return { allowed: false, reason: "unknown_action_type" };
  if (actionType === "read" || actionType === "draft") return { allowed: true, reason: "non_side_effecting_action" };
  const exactApproval = approval && approval.approved === true && approval.action === action &&
    approval.resource === resource && typeof approval.approvedBy === "string" && approval.approvedBy.trim() &&
    typeof approval.approvalId === "string" && approval.approvalId.trim();
  if (environment === "production" && actionType === "deploy") {
    return exactApproval && approval.environment === "production"
      ? { allowed: true, reason: "explicit_production_approval" }
      : { allowed: false, reason: "production_deployment_requires_explicit_approval" };
  }
  return exactApproval
    ? { allowed: true, reason: "explicit_action_approval" }
    : { allowed: false, reason: "explicit_approval_required" };
}

export function completeTask(run, taskId, result) {
  if (!run || !Array.isArray(run.tasks)) throw new TypeError("A valid run is required.");
  const task = run.tasks.find(item => item.id === taskId);
  if (!task) throw new Error("Task not found.");
  if (task.status !== "planned" && task.status !== "in_progress") throw new Error("Only planned or in-progress tasks can be completed.");
  task.status = "completed"; task.result = result ?? null;
  run.status = run.tasks.every(item => item.status === "completed") ? "completed" : "in_progress";
  return run;
}
export function listAgents() {
  return Object.values(AGENTS).map(({id,name,purpose,capabilities}) => ({id,name,purpose,capabilities:[...capabilities]}));
}
