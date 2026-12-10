# Kaz Warehouse Solutions — Digital Platform

Monorepo for the public B2B warehouse website, secure lead intake, EspoCRM customization, analytics, marketing and deployment.

## Modules

- `apps/website/` — public Next.js site with Russian informational pages and an approval-gated content catalog.
- `services/integration-api/` — server-side CRM adapter and lead delivery.
- `crm/extensions/` and `crm/configuration/` — custom EspoCRM extensions and metadata; EspoCRM itself is installed separately.
- `infrastructure/docker/`, `infrastructure/deployment/` — deployment and operations.
- `analytics/tracking-plan/` — measurement and attribution contract.
- `marketing/campaigns/`, `marketing/seo/` — B2B lead generation and search strategy.
- `docs/business/`, `docs/architecture/`, `docs/requirements/`, `docs/testing/` — approved specifications and QA.

## Current status

The website runs locally from `apps/website/` and on a protected Vercel Preview. Preview accepts synthetic leads in a dedicated database and records mock CRM receipts. The public domain and real CRM delivery are pending.

[Website setup](apps/website/README.md) · [Acceptance report](docs/testing/ACCEPTANCE.md) · [Deployment runbook](infrastructure/deployment/README.md)

## Build sequence

1. Validate actual property data, tariffs, brand assets, contacts and domain.
2. Implement public site with accessible, indexable service and property pages.
3. Configure EspoCRM Community separately and integrate leads server-to-server.
4. Add privacy-conscious tracking, automated tests, staging and deployment.
5. Run controlled B2B marketing experiments and optimize by qualified leads and signed leases.

See `docs/requirements/PROMPT_ENGINEER_WEBSITE.md` for the website master prompt.
