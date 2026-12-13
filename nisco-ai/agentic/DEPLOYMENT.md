# NISCO Agentic AI staging deployment

This is an isolated Cloudflare Worker named `nisco-agentic-staging`. It has a Workers AI binding only — no production D1, R2, email, MCP, DNS or public-site bindings are configured.

## Required GitHub configuration

Create a GitHub Actions environment named `agentic-staging` and configure these environment secrets:

- `CLOUDFLARE_API_TOKEN` — Cloudflare API token with permission to deploy Workers and use Workers AI in the intended account.
- `CLOUDFLARE_ACCOUNT_ID` — the target Cloudflare account ID.
- After deployment, configure the Worker secret `NISCO_AGENTIC_STAGING_TOKEN` with a random value of at least 32 characters.

Do not reuse the production admin token. Do not add production D1 credentials or bindings to this Worker.

## API

All endpoints require `Authorization — Bearer <NISCO_AGENTIC_STAGING_TOKEN>`.

- `GET /health` — returns service readiness and confirms plan-only mode.
- `POST /runs` — JSON body `{"goal":"Prepare a proposal for a business website"}`. returns a validated multi-agent plan.

The Worker only plans tasks. It does not execute external actions, send messages, modify GitHub, write customer data or deploy production.

## Deployment

The branch-specific GitHub Actions workflow runs tests first and deploys only the separate staging Worker. It never merges to main or deploys the production `nisco-ai` Worker.
