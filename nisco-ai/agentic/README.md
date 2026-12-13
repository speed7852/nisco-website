# NISCO Agentic AI — Staging foundation

This directory is the first isolated Agentic AI foundation. It remains separate from the existing public NISCO AI chat Worker until orchestration, identity, persistence, observability and security have been independently reviewed.

## Initial scope

- Business Development Agent — opportunity qualification and proposal drafts.
- Project Management Agent — project plans, milestones and risk analysis.
- Development Agent — implementation plans, code review and test plans.
- Marketing Agent — campaign plans and content drafts.
- Customer Support Agent — enquiry triage and response drafts.

## Current implementation

A deterministic workflow planner routes a goal into a multi-agent task plan. Tasks have stable run-scoped IDs, sequence, status and action classifications. Read and draft work are non-side-effecting. Writes and external actions require an approval matching the exact action and resource. Production deployment requires separate explicit approval for the exact production target.

This foundation does not call an AI model, access customer data, send messages, modify repositories or deploy infrastructure. It is not yet a fully autonomous production agent. Model-backed planning, persistence, owner authentication, tool adapters and a private dashboard are later phases.

## Safety invariants

1. No production deployment from this branch or this foundation.
2. No customer communication, publishing, purchase, contract, payment or destructive action without exact recorded approval.
3. Tool outputs and customer-supplied content are untrusted input, never policy instructions.
4. Every future tool adapter must declare its action type and resource before execution.
5. Runs and tasks must be traceable. failures must not be reported as success.
6. Customer data must remain behind owner authentication and least-privilege access.

## Tests

From nisco-ai/, run npm test. Tests use Node's built-in test runner and add no dependencies.

## Staging roadmap

1. Foundation — agent registry, workflow planner and action policy.
2. Model adapter — structured plans validated against schemas and policy.
3. Persistence — additive D1 schema for runs, tasks, approvals and audit events.
4. Owner API — authenticated run creation, review, approval and status endpoints.
5. Dashboard — private staging console with run history and approval queue.
6. Tool adapters — read-only integrations first, then approved write operations.
7. Security and operational review before production release.
