# NISCO Agentic AI — Architecture and delivery roadmap

## Objective
Extend NISCO's existing business assistant into a controlled multi-agent business operations platform. Reuse the existing Cloudflare and GitHub foundation, while keeping orchestration isolated until independently reviewed.

## Existing baseline inspected
The repository contains a public NISCO AI Cloudflare Worker using Workers AI and curated bilingual knowledge, Cloudflare D1 lead storage with explicit-consent capture, an authenticated MCP endpoint for enquiry management, and a GitHub Actions workflow that deploys the existing Worker from main. The current public assistant is not a multi-agent orchestrator and is not replaced by this work.

## Target architecture
Private NISCO Agent Console -> owner-authenticated Agent API -> orchestrator and policy engine -> Business Development, Project Management, Development, Marketing and Customer Support agents -> validated task plans and approval queue -> least-privilege tool adapters.

## Deployment boundary
- Implementation branch — agentic-ai-staging.
- Initial changes are limited to new nisco-ai/agentic modules and documentation.
- Do not change the production Worker entry point, production D1 schema, production secrets, DNS, Pages settings or deployment workflow in this phase.
- The existing deployment workflow deploys only from main. Do not merge this feature branch to main as a shortcut to test it.
- Any future staging deployment must use a separate Worker name, separate D1 database and separate secrets. It must never point at the production lead database.
- Production release requires an explicit owner decision after security review and staging acceptance.

## Delivery phases
### Phase 1 — Foundation (current)
Agent registry, deterministic workflow planner, action classifications, approval policy and unit tests. No model calls or external side effects.

### Phase 2 — Model-backed planning
Add a provider adapter behind a strict interface. Request structured plans, not executable instructions. Validate agent IDs, capabilities, task limits, schemas and untrusted input boundaries. Keep deterministic planning as fallback. Add prompt-injection and malformed-output tests.

### Phase 3 — Persistence and audit
Add an additive staging-only D1 schema for agent runs, tasks, approvals and audit events. Add idempotency keys, bounded retries and run leases. Never persist secrets or unnecessary sensitive customer data.

### Phase 4 — Private console and owner API
Require owner authentication before personal or customer data access. Support run creation, task review, approval/rejection, cancellation and audit history. No public route to orchestration.

### Phase 5 — Controlled tools
Start with read-only tools. Add draft-only proposal, code and customer-response outputs. Gate writes and external communication on exact recorded approval. Keep destructive actions disabled until separately reviewed.

### Phase 6 — Staging validation
Run automated unit, integration, security and browser tests. Verify isolation from production D1/R2 and public NISCO chat. Test retries, concurrent runs, failures, audit completeness and approval bypass attempts.

### Phase 7 — Production decision
Prepare release and rollback plans. Review cost, privacy, data retention, threat model and operational ownership. Deploy only after explicit owner approval. No automatic promotion.

## Acceptance criteria
- All five agents are registered with bounded capabilities.
- Plans are deterministic for a given goal and run ID.
- Invalid plans and unknown actions fail closed.
- Writes and external actions cannot execute without matching approval.
- Production deployment cannot proceed without explicit approval for the exact target.
- Tests prove approval gates and run-state transitions.
- No staging component can access production customer data or production secrets.
