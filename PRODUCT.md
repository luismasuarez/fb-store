# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

**Solo operator / freelancer** — one person running their own Facebook Marketplace business. They manage sourcing products from Facebook Groups, processing them, and publishing listings — all from a single dashboard. They need automation to replace manual copy-paste workflows.

## Product Purpose

FB Store is a full-platform management tool for Facebook Marketplace sellers. It enables a solo operator to source products from Facebook Groups at scale, process them through AI, schedule automated scraping, review and approve listings, and publish to Marketplace — all from one dashboard.

## Positioning

FB Store is not a scraper tool that happens to publish — it's a store management platform that sources from Groups. The meaningfully different mechanism is the end-to-end pipeline: browser-based scraping → AI enrichment → listing management → publishing. Competitors do one piece; FB Store connects all of them for a solo operator running a real business.

## Operating Context

- The operator works from a browser dashboard (the Astro/React app)
- Scraping runs via Playwright-automated browsers managed by the backend
- Facebook accounts are managed as browser profiles (login sessions stored locally)
- AI processing enriches raw scraped posts into structured listing data
- The operator reviews, approves, or rejects listings before they go live
- Scheduled scraping keeps inventory fresh without manual intervention

## Capabilities and Constraints

Confirmed:
- Facebook Group scraping via Playwright browser automation
- Multi-account management (browser profiles)
- AI-powered post processing and classification
- Listing review/approve/reject workflow
- Scheduled automatic scraping
- Activity logs and monitoring
- PostgreSQL persistence via Prisma
- API access via Hono REST API

Explicitly undecided:
- Multi-user / team support scope
- Specific Facebook Marketplace publishing mechanism
- Pricing/licensing model
- Mobile app or mobile-optimized experience

## Brand Commitments

- Name: **FB Store**
- No existing visual brand identity, logo, or design system beyond the shadcn/Tailwind defaults in the codebase
- Spanish as default interface language (html lang="es")

## Evidence on Hand

- Full dashboard implementation at `apps/dashboard/` (Astro + React)
- Backend API at `packages/scraper/` (Hono + Playwright + Prisma)
- AI processor at `packages/ai-processor/`
- Shared types at `packages/shared/`
- No user testimonials, case studies, press, or assets

## Product Principles

1. **One-person efficiency first** — every workflow assumes a solo operator. Minimize clicks, batch operations, and make the default path the fast path. Multi-user capabilities are future scope.
2. **Pipeline transparency** — the operator must always know where each post is in the pipeline: scraped, processing, reviewed, approved, rejected, or published. Never a black box.
3. **Fail gracefully with context** — scraping runs against a live, changing platform (Facebook). Errors are expected; surface them clearly with enough context for the operator to decide what to do, not just "something went wrong."
4. **Offline-resilient automation** — scraping sessions can be long. The system should handle interruptions, resume intelligently, and never lose data.
5. **Privacy-first by default** — account credentials, browser profiles, and scraped data are sensitive. Default to local storage, never phone home, and make data deletion straightforward.

## Accessibility & Inclusion

No product-specific accessibility requirements established. The dashboard uses standard web accessibility patterns via shadcn/Radix UI primitives.
