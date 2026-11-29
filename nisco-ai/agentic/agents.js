export const AGENTS = Object.freeze({
  business: { id: "business", name: "Business Development Agent", purpose: "Qualify opportunities and prepare proposal drafts.", capabilities: ["opportunity_qualification", "proposal_drafting", "scope_summary"], allowedActions: ["read", "draft"] },
  project: { id: "project", name: "Project Management Agent", purpose: "Prepare project plans, milestones and risk registers.", capabilities: ["project_planning", "milestone_planning", "risk_analysis"], allowedActions: ["read", "draft"] },
  development: { id: "development", name: "Development Agent", purpose: "Prepare implementation plans, code reviews and test plans.", capabilities: ["implementation_planning", "code_review", "test_planning"], allowedActions: ["read", "draft"] },
  marketing: { id: "marketing", name: "Marketing Agent", purpose: "Prepare campaign concepts and content drafts.", capabilities: ["campaign_planning", "content_drafting", "content_review"], allowedActions: ["read", "draft"] },
  support: { id: "support", name: "Customer Support Agent", purpose: "Triage enquiries and prepare support replies.", capabilities: ["enquiry_summary", "reply_drafting", "support_triage"], allowedActions: ["read", "draft"] }
});
export function getAgent(agentId) { return AGENTS[agentId] || null; }
