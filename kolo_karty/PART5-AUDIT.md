# Part 5 — audit report

## Scope and architecture found

This repository is a set of standalone HTML pages plus a Windows WebView2 launcher and a Cloudflare Worker. It is not a React/TypeScript application. There are no account tables, database migrations, SQL queries, RLS policies, shared user sessions, or server-authoritative CS2 case-opening endpoint. The Worker currently stores shared card-image manifests/files in the GitHub repository; it is not the platform backend.

## Changes completed

- Centralized local demo-point changes in `changeBalance`: records before/after, reason, timestamp and operation ID, rejects negative balances, and ignores repeated operation IDs. Applied to case opening, selling, daily reward, mission, giveaway, VIP, Battle Pass, promo and level rewards.
- Added the local ledger to the economy screen and backup export.
- Allowed zero-cost custom cases, kept the existing default price for built-in cases, and applied a custom case's entered demo price when selected/opened.
- Completed local custom-case create/edit/delete and kept its probability validator and side-effect-free 100-roll preview.
- Added Node's built-in test runner with checks for inline script syntax across the five app pages, manifest, and Worker CORS, routes, upload validation and admin deletion gates.
- Added `.dev.vars.example` with placeholders only. No credentials are included.

## Verified

Run `npm test` from the repository root. Fifteen tests cover inline script parsing, animation/interaction guards, PWA manifest, and a small set of real Worker request outcomes. `node build-updates.js` builds the existing content update ZIP and includes files under `kolo_karty`.

## Open production blockers

- No real user authentication, shared database, schema, RLS, user-owned inventory, server-side case opening, global search, or shared economy exists. The CS case opening remains a local demo random result, so it cannot meet the backend-authoritative opening requirement.
- Referral counts, clans, tournaments, marketplace, trading, chat, user-to-user notifications, global admin CMS, feature flags, external skin API, audit trails, admin analytics and scheduled off-site backups remain unimplemented until a backend is selected and configured.
- The Worker image upload endpoint can write to the GitHub repository using its server token. Payload size and gallery count are limited, but there is no durable per-user/IP rate limiter or authenticated uploader. A production rollout needs abuse controls (for example a Durable Object rate limiter) and operational monitoring.
- The deletion gate compares a secret supplied by the client. Keep it as a Worker secret, rotate any short/shared value to a high-entropy secret, and never place it in the HTML or repository. A secret known by the client is not equivalent to an authenticated admin account.
- No visual browser/device matrix run was completed in this environment. No claim is made for WCAG AA or Core Web Vitals.
- PWA installation only applies when hosted on HTTPS/localhost; the Windows file-based launcher remains the supported local app route.

## Outcome

The local demo has a more consistent and auditable economy, and the static build/tests pass. The project is not production-ready as a shared gaming platform until the backend and security controls above exist.
