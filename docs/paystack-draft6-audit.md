# Draft PR #6 (`paystack-integration-hardening`) — Payment-Safety & Test-Mode Audit

**Repository:** `samuelbukumni/themiddleman`  
**Audit Date:** 2026-12-31  
**Target PR Audited (read-only):** Draft PR **#6** — *"Harden Paystack checkout and payment verification"* (`paystack-integration-hardening`, head `77a47f5`, base `a621c0b`)  
**Comparison Baseline:** Current `main` (`a694dcb`) and open PR **#11** (`feat/motion-polish-night-shift`, read-only)  
**Purpose:** Give the owner an evidence-backed review to decide safely **whether** and **how** to fix and validate Draft PR #6 in **Paystack Test Mode only**.

> **Honest Scope Note (Read First):** This is a **docs-only** audit. It modifies **no** application code, payment code, checkout flow, Paystack integration, escrow logic, auth, database schema, migrations, config, or package files. Draft PR #6 and PR #11 were **read only** and left completely untouched. No live Paystack API, live Supabase database, or Vercel deployment was contacted, and no payments (live or test) were executed. Draft PR #6 remains an unmerged draft awaiting the owner's decision.

---

## Executive Summary

Draft PR #6 is a **substantial security upgrade over `main`** for payment **intake** (creating an unpaid order and confirming Paystack payment into `in_escrow`): it replaces `main`'s broken browser-side order insert and legacy `/api/payments/verify` route with a server-authoritative `POST /api/orders` endpoint, hardened `POST /api/payments/verify`, HMAC-SHA512-signed `POST /api/payments/webhook`, and an atomic Postgres RPC (`record_paystack_payment`).

However, **Draft PR #6 is NOT safe to merge as-is**, even after Test Mode validation, for five concrete reasons observed directly in the diff:

1. **Client verification error swallowing:** `app/gigs/[id]/PageClient.tsx` throws on `!res.ok` from `/api/payments/verify`, then immediately catches the error with `.catch(() => ...)` (ignoring the error argument), overwriting **every** specific server error (`401`, `402`, `403`, `404`, `500`, `502`, `503`) with one generic string.
2. **Retry-after-decline reference trap:** `app/gigs/[id]/PageClient.tsx` keeps the same `Idempotency-Key` ref on retry, reusing the same `order.id` and deterministic Paystack reference `mm_<order.id>`. After a declined or failed attempt, Paystack rejects reusing an already-attempted reference (`Duplicate Transaction Reference`), trapping the buyer until they reload the page.
3. **Unrelated UI scope bundled from PR #7:** PR #7 (`fix/mobile-header-login-appearance-*`) was merged into PR #6's branch rather than `main`, bundling `app/globals.css` and `components/SiteHeader.tsx` edits that semantically overlap with open PR #11's `/signup` contrast stylesheet (`app/signup/signup-contrast.css`).
4. **Tests are not wired into CI:** PR #6 adds 4 test files (claiming 18 passing tests), but neither `package.json` nor `.github/workflows/ci.yml` executes them; CI's last run on PR #6 (`2026-10-10`) only ran lint, `tsc`, and `next build` against an older `main`.
5. **Payment intake only — post-escrow lifecycle & payouts are still missing:** PR #6 protects `pending_payment` → `in_escrow`, but explicitly does **not** implement Phase D lifecycle guards, deliverable handover, seller payouts, or refunds, and `app/orders/PageClient.js` on `main` still fails to show sellers their incoming orders.

---

## 1. What Draft PR #6 Changes (File by File) & Staleness vs. Current `main`

### Branch & Commit Snapshot

| Attribute | Value |
| --- | --- |
| PR #6 branch / state | `paystack-integration-hardening` → `main` (**OPEN, Draft**) |
| Created / Last updated | `2026-09-28` / `2026-10-10` |
| PR #6 commits (3) | `b8db04c` (`feat: harden Paystack checkout and payment verification`), `ad8dd05` (`fix: improve mobile menu bar and login input contrast`), `77a47f5` (`Merge pull request #7 ...`) |
| Merge base with `main` | `a621c0b` (`security: sanitize devcontainer environment configuration`) |
| Commits on `main` since base | **6 commits (3 merged PRs):** PR #10 (`ace9b12`, home dashboard redesign), PR #9 (`7b91429`, remove signup password `localStorage` persistence), PR #8 (`a694dcb`, 2026-12-28 status audit) |
| Last CI run on PR #6 | `2026-10-10` (`quality`: Install, Lint, Type-check, Build — **SUCCESS**, run against `a621c0b`; **did not run `tests/`**) |

### File-by-File Breakdown (All 21 Files in Draft PR #6)

#### A. Server API Routes (3 files)

| File | Change | Plain-Language Summary |
| --- | --- | --- |
| `app/api/orders/route.ts` | Added (`+136`) | New authenticated `POST /api/orders` endpoint (Node.js runtime). Enforces same-origin JSON check, validates UUID `Idempotency-Key` header and `gigId` body, authenticates buyer via `@supabase/ssr` cookies, looks up active gig price and seller from Supabase using `SUPABASE_SERVICE_ROLE_KEY`, blocks self-purchase (`sellerProfile.user_id === user.id`), and inserts an order with `status: 'pending_payment'` and server-authoritative `amount`. Handles retries and `23505` unique-violation races idempotently. |
| `app/api/payments/verify/route.js` | Modified (`+27 / -90`) | Replaces `main`'s legacy unauthenticated route (which inserted outdated `provider`/`reference`/`status` columns directly into `payments`) with a thin wrapper delegating to `lib/paystack-verify.mjs`, `lib/server/marketplace.ts`, and the Postgres RPC `record_paystack_payment(p_reference, p_amount_kobo, p_currency)`. Sets `runtime = 'nodejs'` and `dynamic = 'force-dynamic'`. |
| `app/api/payments/webhook/route.js` | Added (`+25`) | New `POST /api/payments/webhook` endpoint (Node.js runtime). Wires `PAYSTACK_SECRET_KEY` and Supabase service-role RPC `record_paystack_payment` into `lib/paystack-webhook.mjs`. |

#### B. Payment & Server Libraries (4 files)

| File | Change | Plain-Language Summary |
| --- | --- | --- |
| `lib/paystack-verify.mjs` | Added (`+53`) | Core verification logic for `POST /api/payments/verify`. Checks same-origin, `PAYSTACK_SECRET_KEY` prefix (`sk_test_` / `sk_live_`), authenticated user, reference format (`mm_<uuid>` matching `orderId`), buyer ownership, integer Naira amount, server-to-server Paystack `GET /transaction/verify/{ref}` (15s timeout, `no-store`), exact match on `status === 'success'`, `amount === expectedKobo`, `currency === 'NGN'`, `reference`, and `domain` (`test` vs `live`), then calls `settle(payment)`. |
| `lib/paystack-webhook.mjs` | Added (`+60`) | Core webhook handler for `POST /api/payments/webhook`. Validates `PAYSTACK_SECRET_KEY` prefix, 128-hex `x-paystack-signature` header, streams raw body with a 256 KiB cap, verifies HMAC-SHA512 via `crypto.timingSafeEqual`, parses JSON, ignores non-`charge.success` events (`200 { ignored: true }`), validates `status`, `domain`, `reference`, positive safe-integer `amount`, and `currency === 'NGN'`, then calls `settle(data)`. |
| `lib/server/marketplace.ts` | Added (`+33`) | Server-only helpers (`import 'server-only'`) exposing `serviceClient()` (Supabase service-role client with no session persistence) and `authenticatedUser()` (`@supabase/ssr` cookie-based `auth.getUser()`). |
| `lib/server/same-origin.mjs` | Added (`+14`) | CSRF guard (`sameOriginMutation`) requiring `Origin` header, `Content-Type: application/json`, `Sec-Fetch-Site` in `same-origin`/`none` (if present), and exact match `new URL(origin).origin === new URL(request.url).origin`. |

#### C. Checkout Client Component (1 file)

| File | Change | Plain-Language Summary |
| --- | --- | --- |
| `app/gigs/[id]/PageClient.tsx` | Modified (`+22 / -7`) | Updates `handleBuyAndPay`: fixes self-purchase guard to compare `userId === gig.seller_profiles?.user_id`, replaces direct browser `supabase.from("orders").insert(...)` with `POST /api/orders` + `Idempotency-Key` (`useRef` UUID), redirects to `/orders` if the reused order is no longer `pending_payment`, opens Paystack Inline with server-returned `Number(order.amount) * 100`, and adjusts the `/api/payments/verify` `.then/.catch` chain (introducing an error-swallowing bug — see Section 2.5). |

#### D. Unrelated UI Changes Bundled From PR #7 (2 files)

| File | Change | Plain-Language Summary |
| --- | --- | --- |
| `app/globals.css` | Modified (`+32 / -16`) | Hardcodes `#F7F3EC` on dark auth card headings, inputs, social buttons, and footer links, and tweaks `@media (max-width: 768px)` auth card padding/grid layout. **Unrelated to Paystack.** |
| `components/SiteHeader.tsx` | Modified (`+43 / -22`) | Adjusts desktop/mobile header spacing, adds `min-h-[44px]` touch targets and chevrons in mobile dropdown, and adds `animate-in fade-in slide-in-from-top-2 duration-200` classes. **Unrelated to Paystack.** |

#### E. Dependencies & Lockfile (2 files)

| File | Change | Plain-Language Summary |
| --- | --- | --- |
| `package.json` | Modified (`+1 / -0`) | Adds `"@electric-sql/pglite": "0.5.8"` to `devDependencies` for in-memory Postgres SQL tests. **Does not add a `test` script.** |
| `pnpm-lock.yaml` | Modified (`+83 / -345`) | Adds `@electric-sql/pglite@0.5.8` and drops optional `@babel/*` entries plus `libc` qualifiers across native optional packages (`@img/sharp-*`, `@next/swc-*`, `@tailwindcss/oxide-*`, `@unrs/resolver-*`, `lightningcss-*`). |

#### F. Restored Database Migrations & Notes (4 files)

| File | Change | Plain-Language Summary |
| --- | --- | --- |
| `supabase/migrations/20260917123912_phase_a_order_identity_and_status.sql` | Added (`+98`) | Restored Phase A SQL: asserts `public.orders` is empty, converts `orders.status` to `public.order_status` enum (`pending_payment` default), fixes RLS SELECT/UPDATE policies to map `orders.seller_id` through `seller_profiles.user_id`, and adds `private.prevent_order_self_purchase()` trigger. |
| `supabase/migrations/20260917124827_phase_b_server_authoritative_orders.sql` | Added (`+18`) | Restored Phase B SQL: asserts `public.orders` is empty, adds `idempotency_key uuid NOT NULL` + `UNIQUE (buyer_id, idempotency_key)`, drops `"buyers create orders"` policy, and revokes `INSERT` on `public.orders` from `anon`/`authenticated`. |
| `supabase/migrations/20260917215825_phase_c_verified_paystack.sql` | Added (`+65`) | Restored Phase C SQL: checks Phase B exists, adds `UNIQUE INDEX payments_one_per_order ON public.payments(order_id)`, revokes `INSERT/UPDATE/DELETE` on `public.payments` from `public/anon/authenticated`, adds `private.guard_order_payment_authority()` trigger on `orders`, and defines `public.record_paystack_payment(text, bigint, text)` (`SECURITY INVOKER`, executable by `service_role` only). |
| `supabase/migrations/README.md` | Added (`+28`) | Documents that the 3 SQL files were restored from `themiddleman-ng/themiddleman-web` for regression tests and were already applied to live Supabase project `uwigyojtiudefnwjezhm` on `2026-09-28` under different version timestamps for Phase B/C. **Explicitly warns not to reapply or run an automatic migration push.** |

#### G. Automated Security & SQL Regression Tests (5 files)

| File | Change | Plain-Language Summary |
| --- | --- | --- |
| `tests/order-route-fixture.mjs` | Added (`+53`) | Test harness that transpiles `app/api/orders/route.ts` with TypeScript and stubs Supabase/Next.js modules with synthetic test values. |
| `tests/phase-a-order-identity.test.mjs` | Added (`+96`) | PGlite test verifying Phase A enum statuses, seller RLS visibility via `seller_profiles`, and self-purchase rejection (`23514`). |
| `tests/phase-b-order-authority.test.mjs` | Added (`+124`) | PGlite + route tests verifying direct `authenticated` order insert denial (`42501`), idempotency key uniqueness (`23505`), server-side price/identity enforcement, unauthorized/self-purchase rejection, race reuse, and cross-origin rejection (`403`). |
| `tests/phase-c-payments.test.mjs` | Added (`+95`) | Webhook HTTP boundary tests (bad/missing/tampered signatures, >256 KiB payload `413`, bad JSON, wrong currency/amount/domain/status/ref, ignored event) + PGlite atomic SQL tests (direct write denial, rollback on failure, concurrent webhook+verify idempotency, non-regression from `delivered`). |
| `tests/phase-c-paystack-hardening.test.mjs` | Added (`+72`) | Imports `phase-c-payments.test.mjs` and adds unit tests for `createVerificationHandler` (ignoring browser-supplied amount, rejecting underpayment/overpayment/failed/wrong-currency/wrong-ref/domain-mismatch with `402`, unauthorized/foreign-buyer/origin rejections, duplicate handling, upstream `502` and settle `500` handling). |

### Staleness, Merge Conflicts & Drift vs. Current `main` (and PR #11)

1. **Git Merge Conflicts Against `main` (`a694dcb`): NONE (Clean 3-Way Merge)**
   - Verified locally via `git merge-tree --write-tree main 77a47f5` → **exit code `0`**, **0 overlapping files** between PR #6's 21 files and the 19 files changed on `main` since `a621c0b`.
2. **File-Path Overlap With Open PR #11 (`feat/motion-polish-night-shift`): NONE — But Semantic CSS Overlap Exists**
   - Comparing file lists shows **0 shared file paths** between PR #6 (21 files) and PR #11 (18 files).
   - **Semantic overlap:** PR #6 bundles PR #7's `app/globals.css` dark-auth contrast fixes (`#F7F3EC` hardcoded on `.auth-input-shell input`, `.auth-login-wrap h2`, `.auth-glass-card .field-input`, plus mobile auth breakpoints), while PR #11 introduces `app/signup/signup-contrast.css` to solve the same `/signup` contrast bug. Merging both without stripping PR #7 from PR #6 will create competing CSS overrides on `/signup`.
   - Additionally, PR #6's `components/SiteHeader.tsx` uses Tailwind utility classes `animate-in fade-in slide-in-from-top-2 duration-200`, but neither `tailwindcss-animate` nor `tw-animate-css` is installed on `main` or in PR #6 (nor defined in `app/globals.css`), so those classes are no-ops.
3. **CI & Lockfile Drift**
   - PR #6's last CI run was `2026-10-10` on base `a621c0b` (before PRs #8, #9, #10). It has not been built or linted against current `main`.
   - `pnpm-lock.yaml` removes `libc` markers on Linux native optional packages and removes optional `@babel/*` snapshots; after rebasing on `main`, `pnpm install --frozen-lockfile` should be re-verified in CI and Vercel Preview.
4. **Downstream Code Drift on `main` That PR #6 Does NOT Fix**
   - **`app/orders/PageClient.js:132` (on `main`):** Still filters `.or(\`buyer_id.eq.${user.id},seller_id.eq.${user.id}\`)`. Because `orders.seller_id` stores `seller_profiles.id` (not `auth.users.id`), **sellers still will not see incoming paid orders** on `/orders` even with PR #6 merged.
   - **`app/orders/PageClient.js:85,147,154` (on `main`):** Still updates `orders.status` (`delivered`, `approved`, `disputed`) directly from the browser with no server route and no Paystack payout/refund execution.
   - **`app/gigs/[id]/PageClient.tsx:133,143` (on `main` and unchanged in PR #6):** PR #6 fixes the `userId === gig.seller_profiles?.user_id` check in `handleBuyAndPay`, but leaves `userId !== gig.seller_id` unfixed in `handleDeleteGig` and `userId === gig.seller_id` unfixed in `handleReportGig`.
   - **`components/home/HomeDashboard.tsx:178-225` (merged in PR #10 after PR #6):** Queries `payments` for `amount, escrow_status` (compatible with PR #6's schema), **but sums all `payments.amount` rows regardless of `escrow_status`** (`held`, `released`, `refunded`) as the user's "wallet balance". Once Test Mode payments populate `public.payments`, that Home card will sum test payments without separating held vs. released/refunded funds.
   - **Schema doc drift:** `app/gigs/LIVE_SCHEMA.md` (dated `2026-07-29`), `supabase/schema.sql`, and `lib/domain.ts` on `main` still list legacy `orders.status` values (`pending`, `in_progress`, `completed`, `cancelled`), contradicting PR #6's `supabase/migrations/README.md` (`pending_payment`, `in_escrow`, `delivered`, `approved`, `disputed`, `refunded`).

---

## 2. Payment-Safety Review

### Summary Scorecard

| Area | Verdict | Key Evidence / Notes |
| --- | --- | --- |
| 1. Webhook signature verification | **Present** *(with caveats)* | HMAC-SHA512 on raw bytes (256 KiB cap) + `timingSafeEqual` in `lib/paystack-webhook.mjs`; uses deprecated `x-paystack-signature` (still functional with active secret key), lacks server error logging, returns `400` on non-`mm_*` refs. |
| 2. Server-side amount & currency verification | **Present** | Server reads `gigs.price_ngn` in `app/api/orders/route.ts`; exact kobo + `NGN` + `domain` + `reference` + `status` checked in `lib/paystack-verify.mjs`, `lib/paystack-webhook.mjs`, and Postgres `record_paystack_payment` RPC. Watch Paystack fee-bearer settings. |
| 3. Idempotency & replay handling | **Present** *(with retry UX bug)* | `Idempotency-Key` + `UNIQUE(buyer_id, idempotency_key)` + `23505` handling on order creation; `FOR UPDATE` + `payments_one_per_order` + `'duplicate'` return without status regression in SQL. **Bug:** retrying after a declined card reuses `ref: mm_<order.id>` in Paystack. |
| 4. Payment confirmation before state changes | **Present** *(intake)* / **Missing** *(post-escrow)* / **Unclear** *(live DB parity)* | Intake (`pending_payment` → `in_escrow`) is atomic and server-only in PR #6. Live Supabase parity cannot be verified offline. Post-escrow (`in_escrow` → `delivered`/`approved`/`disputed`/`refunded`) has no Phase D server guard or payout logic in PR #6. |
| 5. Specific user-facing error messages | **Missing** *(broken in verify UI)* | `/api/orders` returns specific per-case messages, **but** `app/gigs/[id]/PageClient.tsx` swallows every `/api/payments/verify` error into one generic string; `lib/paystack-verify.mjs` collapses 5 mismatch cases into one `402` string; line 110 leaks `.env.local` instructions. |
| 6. Client-side secret / key exposure | **Present** *(safe separation)* | `PAYSTACK_SECRET_KEY` and `SUPABASE_SERVICE_ROLE_KEY` stay strictly server-side; no real keys in PR #6. Minor hardening gaps: no client check rejecting `sk_*` / `pk_live_*` misconfiguration, and UI mentions env var name. |

---

### Detailed Findings

#### 2.1 Webhook Signature Verification — **Present** *(with caveats)*

- **What is implemented:**
  - `app/api/payments/webhook/route.js` passes `process.env.PAYSTACK_SECRET_KEY` to `createWebhookHandler` in `lib/paystack-webhook.mjs`.
  - `lib/paystack-webhook.mjs:9-15` rejects missing/malformed secret keys (`!/^sk_(test|live)_/`) with `503` and rejects missing or non-128-hex `x-paystack-signature` headers with `401`.
  - `lib/paystack-webhook.mjs:16-34` reads raw request bytes from `request.body.getReader()` with a strict `256 * 1024` byte (256 KiB) limit (`413 Payload too large`), avoiding JSON re-serialization bugs and memory DoS.
  - `lib/paystack-webhook.mjs:35-38` computes `createHmac('sha512', secret).update(raw).digest()` and compares against `Buffer.from(signature, 'hex')` using `crypto.timingSafeEqual`.
  - `lib/paystack-webhook.mjs:46-52` ignores non-`charge.success` events (`200 { ignored: true }`) and enforces `data.domain === (secret.startsWith('sk_test_') ? 'test' : 'live')`, preventing test-vs-live crossover.
- **Caveats observed in code:**
  - **Deprecated Paystack header:** Per Paystack's current webhook documentation, `x-paystack-signature` (signed with `sk_*`) is deprecated in favor of the timestamped `Paystack-Signature` header (signed with a separate `whsec_*` signing secret with a 300-second replay tolerance). `x-paystack-signature` still works as long as the integration retains its secret key, so Test Mode validation will work today, but migrating to `Paystack-Signature` should be planned before long-term production operation.
  - **No server-side error logging:** `app/api/payments/webhook/route.js:22` replaces the Supabase RPC error with `throw new Error('Payment recording failed')` and `lib/paystack-webhook.mjs:56-58` returns `500` without logging the underlying Postgres error or reference. Diagnosing a failed webhook in Vercel logs will be opaque.
  - **Non-marketplace references return `400`:** If the same Paystack account ever emits a `charge.success` event whose reference does not match `^mm_<uuid>$`, `lib/paystack-webhook.mjs:48-51` returns `400`, causing Paystack to treat delivery as failed and retry (hourly for 10h in test mode, up to 72h in live mode).
  - **No Paystack IP allowlist:** Optional defense-in-depth (HMAC-SHA512 is Paystack's primary verification control).

#### 2.2 Amount & Currency Verification Server-Side — **Present**

- **Order creation (`app/api/orders/route.ts:87-123`):** Ignores any client-supplied amount, seller, buyer, or status; loads `gigs.price_ngn` from Supabase via service role, validates `Number.isSafeInteger(amount) && amount > 0`, and writes `orders.amount` server-side.
- **Checkout popup (`app/gigs/[id]/PageClient.tsx:120-124`):** Uses `Number(order.amount) * 100` from the `/api/orders` response with `currency: "NGN"` and `ref: mm_${order.id}`.
- **Verify route (`lib/paystack-verify.mjs:23-45`):** Loads `order` scoped to `(id, buyer_id)`, computes `expectedKobo = Number(order.amount) * 100` (safe integer > 0), queries `https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}` with `Authorization: Bearer ${secret}` and a 15-second timeout (`AbortSignal.timeout(15000)`), and requires **all** of:
  - `result.status === true` and `result.data` present
  - `payment.status === 'success'`
  - `payment.amount === expectedKobo` (exact match — rejects both underpayment and overpayment)
  - `payment.currency === 'NGN'`
  - `payment.reference === reference` (already checked equal to `mm_${orderId}`)
  - `payment.domain === (secret.startsWith('sk_test_') ? 'test' : 'live')`
- **Webhook route (`lib/paystack-webhook.mjs:47-51`):** Checks `data.status === 'success'`, `data.domain === domain`, `Number.isSafeInteger(data.amount) && data.amount > 0`, `data.currency === 'NGN'`, and `REFERENCE.test(data.reference)` before calling `settle`.
- **Database RPC (`supabase/migrations/20260917215825_phase_c_verified_paystack.sql:39-63`):** Re-checks `p_currency IS DISTINCT FROM 'NGN'`, `p_amount_kobo <= 0`, and `target.amount * 100 <> p_amount_kobo` inside Postgres while holding a `FOR UPDATE` row lock on `public.orders`.
- **Caveats observed in code:**
  - **Paystack fee-bearer assumption:** Because exact equality (`target.amount * 100 === p_amount_kobo`) is enforced, if Paystack's dashboard is configured to pass transaction fees onto the customer (increasing the charged amount above `order.amount * 100`), both `/api/payments/verify` and `record_paystack_payment` will **reject** the successful payment. Also `record_paystack_payment` leaves `payments.platform_fee` at its DB default (`0`).
  - **Integer Naira only:** Non-integer `orders.amount` values are rejected with `409` (`Number.isSafeInteger(amount)`). Matches `gigs.price_ngn integer` in `app/gigs/LIVE_SCHEMA.md:91`.

#### 2.3 Idempotency & Replay Handling — **Present** *(with retry UX bug)*

- **Order creation (`app/api/orders/route.ts:34-37,73-85,125-136` + Phase B migration):**
  - Requires a UUID `Idempotency-Key` header and enforces `UNIQUE (buyer_id, idempotency_key)` in Postgres.
  - Pre-checks `(buyer_id, idempotency_key)` and handles concurrent inserts (`insertError?.code === '23505'`) by returning `{ order, reused: true }`; returns `409` if the same key is reused for a different `gigId`.
- **Payment settlement (`supabase/migrations/20260917215825_phase_c_verified_paystack.sql:10,39-63`):**
  - `UNIQUE INDEX payments_one_per_order ON public.payments (order_id)` guarantees at most one payment row per order (alongside unique `paystack_reference`).
  - `record_paystack_payment` locks `orders` (`SELECT ... FOR UPDATE`), checks `payments` by `order_id`, and returns `'duplicate'` if the same `paystack_reference` and `amount` are already recorded — **without** regressing `orders.status` if the order has already advanced to `delivered`, `approved`, or `refunded`.
  - Concurrency (`Promise.all([webhook, verify, verify])`) is covered in `tests/phase-c-payments.test.mjs:83-90`.
- **Real bug / edge case found in code:**
  - **Retry after declined/failed Paystack attempt (`app/gigs/[id]/PageClient.tsx:47,113-124`):** `orderRequestKey` is stored in a React `useRef` and only cleared when `gigId` changes. If a buyer's card is declined or fails inside Paystack Inline, they close the modal, and click *"Buy now"* again on the same page, `POST /api/orders` reuses the same `order.id`, so Paystack Inline receives the **exact same `ref: mm_${order.id}`**. Paystack rejects duplicate transaction references once an attempt has been initialized, leaving the buyer unable to retry until they refresh the page (which then creates a brand-new `pending_payment` order and leaves the first one orphaned, with no "resume/cancel unpaid order" UI on `/orders`).

#### 2.4 Payment Status Confirmation Before Any Order/Escrow State Changes — **Present (Intake) / Missing (Post-Escrow) / Unclear (Live DB)**

- **Intake (`pending_payment` → `in_escrow`) — Present in PR #6:**
  - Browser callback only passes `{ reference, orderId }` to `POST /api/payments/verify`; it never writes to `orders` or `payments` directly.
  - Phase B revokes `INSERT` on `public.orders` from `anon`/`authenticated`.
  - Phase C revokes `INSERT, UPDATE, DELETE` on `public.payments` from `public, anon, authenticated`.
  - Phase C trigger `private.guard_order_payment_authority()` blocks non-server roles from altering `id, buyer_id, seller_id, gig_id, amount, idempotency_key` or changing `status` out of `pending_payment` or into `pending_payment`/`in_escrow`.
  - Only `service_role` can execute `record_paystack_payment`, which atomically inserts into `payments` (`escrow_status = 'held'`, `payout_status = 'pending'`) and updates `orders.status = 'in_escrow'` in one transaction (rollback verified in `tests/phase-c-payments.test.mjs:68-75`).
- **Live Supabase DB Parity — Unclear (Cannot Verify Offline):**
  - `supabase/migrations/README.md` states Phase A/B/C were already applied to live project `uwigyojtiudefnwjezhm` on `2026-09-28` (with different migration version IDs for Phase B/C) and that unnamed *"later live phases"* also exist. Because this audit is read-only and offline, we **cannot confirm** whether live Supabase currently matches the exact `record_paystack_payment(text, bigint, text)` signature, triggers, and RLS policies tested in PGlite.
- **Post-Escrow Lifecycle (`in_escrow` → `delivered` → `approved` / `disputed` / `refunded`) — Missing:**
  - `supabase/migrations/20260917215825_phase_c_verified_paystack.sql:14,23-29` explicitly notes `-- Narrow payment-authority guard, not a replacement for Phase D lifecycle rules.` Under Phase A's `"buyers and sellers update their own orders"` policy (`20260917123912_phase_a_order_identity_and_status.sql:46-68`), once an order reaches `in_escrow`, **either the buyer or the seller can directly update `orders.status` to `delivered`, `approved`, `disputed`, or `refunded` from the browser** (unless unverified "later live phases" already locked this down in Supabase).
  - `app/orders/PageClient.js:152-157` (`approveOrder`) only updates `orders.status = 'approved'` from the browser; there is **no** Paystack Transfer/subaccount payout, **no** refund trigger, and **no** update to `payments.escrow_status` or `payments.payout_status`.
- **Runtime / Proxy / Session Caveats — Unclear Until Tested Live:**
  - `lib/server/same-origin.mjs:10` checks `new URL(origin).origin === new URL(request.url).origin`. On Vercel Preview this typically matches, **but** behind a local reverse proxy or webhook tunnel (e.g., `ngrok` / `cloudflared` forwarding to `http://localhost:3000`), `request.url` can see `http://localhost:3000` while `Origin` is `https://<tunnel>`, causing `403 Invalid request origin.` on `/api/orders` and `/api/payments/verify`.
  - Both `app/api/orders/route.ts` and `lib/server/marketplace.ts` authenticate via `@supabase/ssr` cookies, matching `createBrowserClient` in `lib/supabaseClient.ts`, **but the repo has no `middleware.ts`** to refresh expiring sessions automatically. Needs live verification on Preview.

#### 2.5 Error Messages Shown to Users (Specific Per Case, Never Generic) — **Missing / Broken on Verification Flow**

- **`app/api/orders/route.ts` — Good (specific per case):** Returns distinct, clear messages for `403` invalid origin, `503` unconfigured server, `400` invalid idempotency key / invalid JSON / invalid product ID, `401` unauthenticated, `409` idempotency key conflict / unavailable product / invalid seller / self-purchase / invalid price / raced conflict, and `500` lookup/insert failure.
- **`app/gigs/[id]/PageClient.tsx:125-134` (PR #6 diff lines 357–367) — BUG (swallows all server verification errors):**
  - When `/api/payments/verify` returns any non-2xx response (`400`, `401`, `402`, `403`, `404`, `409`, `500`, `502`, `503`), line 361 throws `new Error(result.error || ...)`.
  - Line 366 immediately catches that throw with `.catch(() => { setActionError("We couldn't confirm payment yet — check My Orders shortly. Do not pay again."); setPaying(false); })` — **discarding the thrown `Error` and its message completely**.
  - Result: the buyer **never** sees a specific verification failure message (for example, session expired `401`, payment failed/mismatched `402`, or service unavailable `503`), and the second `.then` branch `if (result.error)` is unreachable for non-2xx responses.
- **`lib/paystack-verify.mjs:41-45` — Overly broad `402` message:**
  - Collapses 5 distinct cases (`payment.status !== 'success'` such as failed/abandoned/pending, amount mismatch, wrong currency, wrong reference, and test/live domain mismatch) into a single string: `'Payment does not match this order.'`.
- **`app/gigs/[id]/PageClient.tsx:110` (unchanged from `main`) — Internal dev instructions shown to end users:**
  - `"Payments aren't configured yet — add NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY to .env.local."` leaks internal environment variable and filename details to buyers.
- **Additional minor UX gaps in `app/gigs/[id]/PageClient.tsx`:**
  - Missing `userEmail` check before `PaystackPop.setup({ email: userEmail, ... })` (Paystack Inline requires a valid email).
  - If `/api/orders` ever returns a non-JSON proxy error (e.g. Vercel HTML `502`/`504`), `orderResponse.json()` throws a raw `SyntaxError` that is rendered verbatim to the user via `err.message` (line 128).
  - Closing the Paystack modal (`onClose: () => setPaying(false)`) gives no status message confirming payment was cancelled and no charge was taken.

#### 2.6 Client-Side Secret / Key Exposure — **Present** *(safe separation, minor hardening gaps)*

- **Verified safe in PR #6 and `main`:**
  - `PAYSTACK_SECRET_KEY` is referenced **only** in `app/api/payments/verify/route.js` and `app/api/payments/webhook/route.js` (both Node.js server route handlers). Never prefixed with `NEXT_PUBLIC_`, never imported by any `"use client"` file.
  - `SUPABASE_SERVICE_ROLE_KEY` is referenced **only** in `app/api/orders/route.ts`, `app/api/payments/webhook/route.js`, and `lib/server/marketplace.ts` (which includes `import 'server-only'`).
  - `app/api/payments/verify/route.js` in PR #6 **improves** on `main` by removing env-var names (`missing PAYSTACK_SECRET_KEY...`, `missing SUPABASE_SERVICE_ROLE_KEY...`) from JSON error responses.
  - **No real secrets or API keys** are committed anywhere in PR #6's diff (test files use synthetic dummy strings `'sk_test_unit_test_only'`, `'public-test'`, `'server-test'`). `supabase/migrations/README.md` includes the public Supabase project ref `uwigyojtiudefnwjezhm` (non-secret identifier, same as the URL subdomain).
- **Minor hardening gaps observed:**
  - `app/gigs/[id]/PageClient.tsx:109-110` uses `NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY` without checking `publicKey.startsWith('pk_')` (if an operator accidentally sets `sk_test_*` or `sk_live_*` in `NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY`, Next.js will inline it into the client bundle!) and prints the env var name in the fallback error string.
  - `lib/server/marketplace.ts:1` imports `'server-only'`, which is not declared in `package.json` (it currently resolves via Next.js internals, which passed CI on `2026-10-10`, though declaring `server-only` explicitly is cleaner).

---

## 3. Step-by-Step TEST-MODE-ONLY Validation Checklist (For the Owner)

> ### HARD SAFETY RULES — WHAT MUST NEVER BE DONE WITH LIVE KEYS
> - **NEVER** put `pk_live_*` or `sk_live_*` in `.env.local`, Vercel Preview env vars, GitHub Actions, or chat/docs.
> - **NEVER** enter a real debit/credit card, real bank transfer, or real money during validation.
> - **NEVER** point Paystack **Live Mode** webhooks at a Preview or staging URL.
> - **NEVER** run `supabase db push` or manually re-run the three SQL files in `supabase/migrations/` against `uwigyojtiudefnwjezhm` (Phase A and B explicitly abort if `orders` is non-empty, and `supabase/migrations/README.md` warns they are already applied under different timestamps).
> - **NEVER** toggle Paystack Dashboard to **Live Mode** during any step below. Keep the orange **Test Mode** indicator visible at all times.
> - **NEVER** merge PR #6 or enable live keys until the P0 blockers in Section 4 are fixed and Post-Escrow/Payout decisions are finalized.

### Pre-Flight Preparation (Test Mode Only)

1. **Verify Paystack Test Mode & Keys**
   - In Paystack Dashboard, confirm the top mode switch is set to **Test Mode**.
   - Go to **Settings → API Keys & Webhooks** (Test section) and confirm:
     - Test Public Key starts with `pk_test_`.
     - Test Secret Key starts with `sk_test_`.
   - Check **Settings → Preferences / Transaction Fees** in Test Mode: ensure transaction fees are **NOT** passed to the customer as an added surcharge on top of the checkout amount (or note that exact kobo matching will reject customer-surcharged totals).
2. **Verify Target Supabase Database Readiness (Read-Only SQL Inspection)**
   - Decide whether to validate against a **dedicated staging Supabase project** (strongly preferred so test rows do not pollute production) or the existing project (`uwigyojtiudefnwjezhm`, only if no real users exist yet).
   - Run **read-only** SQL checks in the Supabase SQL Editor (do **not** apply migrations):
     - Confirm `orders.idempotency_key` column exists (`uuid`, `NOT NULL`) and `orders.status` uses `order_status` enum containing `pending_payment` and `in_escrow`.
     - Confirm unique index `payments_one_per_order` exists on `public.payments(order_id)` and `payments.paystack_reference` is unique.
     - Confirm trigger `orders_payment_authority` exists on `public.orders`.
     - Confirm function `public.record_paystack_payment(text, bigint, text)` exists, is `SECURITY INVOKER`, and is executable only by `service_role` (not `anon`/`authenticated`).
     - Inspect all `orders` UPDATE RLS policies / triggers to see whether Phase D lifecycle guards already exist in live Supabase.
3. **Prepare an Isolated Preview Environment (Vercel Preview Recommended)**
   - Deploy PR #6's branch to a **Vercel Preview** deployment (do **not** deploy to Production).
   - Configure Vercel **Preview-scoped** environment variables ONLY:
     - `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY` / `SUPABASE_SERVICE_ROLE_KEY` (targeting the chosen test/staging Supabase project)
     - `NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY` = **`pk_test_...`** (verify prefix!)
     - `PAYSTACK_SECRET_KEY` = **`sk_test_...`** (verify prefix!)
   - *(Note: If testing locally instead of Vercel Preview, remember Paystack cannot reach `localhost` webhooks, and using a reverse tunnel like ngrok/cloudflared may trigger `403 Invalid request origin.` in `lib/server/same-origin.mjs` if `request.url` resolves to `http://localhost:3000` instead of the tunnel origin.)*
4. **Configure Test Webhook URL in Paystack**
   - In Paystack Dashboard (**Test Mode → Settings → API Keys & Webhooks**), set **Test Webhook URL** to:
     `https://<your-vercel-preview-domain>/api/payments/webhook`
   - Leave **Live Webhook URL** untouched.
5. **Create Two Test Accounts + One Test Listing**
   - **Test Seller:** approved `seller_profiles` row + 1 active listing with a whole-Naira test price (e.g., `₦500`).
   - **Test Buyer:** separate email/user account.

---

### Official Paystack Test Cards (Test Mode Only — No Real Money)

Source: Paystack Developer Documentation (`paystack.com/docs/v2/developer-tools/integration/test-payments`). Use **any future expiry date** (e.g., `12/30`).

| Scenario | Test Card Number | CVV | Extra Prompt |
| --- | --- | --- | --- |
| Success (no 2FA) | `4084 0840 8408 4081` | `408` | None |
| Success (PIN) | `5078 5078 5078 5078 12` | `081` | PIN `1111` |
| Success (PIN + OTP) | `5060 6666 6666 6666 666` | `123` | PIN `1234`, OTP `123456` |
| Declined | `4084 0800 0000 5408` | `001` | None |
| Insufficient funds | `4084 0800 0067 0037` | `787` | None |

---

### Validation Steps & Exact Expected Results

| Step | Action | Exact Expected Result |
| --- | --- | --- |
| **1. Offline Automated Suite** | On a local checkout of PR #6 (after `pnpm install`), run `node --test tests/phase-*.test.mjs`, `pnpm lint`, `pnpm exec tsc --noEmit`, `pnpm build`. | All tests pass (`18/18`, exit `0`); lint, typecheck, and build exit `0`. |
| **2. Client Key & Secret Isolation** | Open the Preview `/gigs/<test-gig-id>` page with DevTools → Sources / Network. Search loaded JS bundles for `sk_test_`, `sk_live_`, and `SUPABASE_SERVICE_ROLE_KEY`. | **0 matches** for any secret key. Paystack setup uses `pk_test_...` only. |
| **3. Unauthenticated & Self-Purchase Guards** | (a) Logged out, click *"Buy now"*. (b) Logged in as **Test Seller**, attempt `POST /api/orders` (or UI) for their own gig. | (a) Redirects to `/signup?mode=signin`; direct `POST /api/orders` without cookies returns `401 { error: "Sign in before creating an order." }`. (b) UI hides Buy button / blocks self-purchase; direct `POST /api/orders` returns `409 { error: "You cannot buy your own product." }`, 0 rows created. |
| **4. Happy-Path Card Payment (No 2FA)** | Logged in as **Test Buyer**, open `/gigs/<test-gig-id>`, open DevTools Network tab, click *"Buy now — payment protected"*. Complete Paystack popup using **Success (no 2FA)** card (`4084 0840 8408 4081`, CVV `408`). | 1. `POST /api/orders` returns `201` with `{ order: { id, gig_id, amount: 500, status: "pending_payment" }, reused: false }`.<br>2. Paystack modal displays **Test Mode** and `NGN 500.00` (50,000 kobo).<br>3. `POST /api/payments/verify` returns `200 { ok: true, duplicate: false }` (or `duplicate: true` if webhook arrived first).<br>4. Browser redirects to `/orders` showing status **In escrow**.<br>5. Supabase `orders` has 1 row (`status = 'in_escrow'`); `payments` has **exactly 1 row** (`paystack_reference = 'mm_<order.id>'`, `amount = 500`, `escrow_status = 'held'`, `payout_status = 'pending'`).<br>6. Paystack Test Webhook delivery log shows `POST /api/payments/webhook` returned `200 { received: true }`. |
| **5. PIN + OTP Card Flow** | Repeat Step 4 on a fresh page load using **Success (PIN + OTP)** card (`5060 6666 6666 6666 666`, CVV `123`, PIN `1234`, OTP `123456`). | Same successful `in_escrow` + single `payments` row outcome; Paystack dashboard lists transaction under **Test Transactions**. |
| **6. Declined, Insufficient Funds & Modal Close** | Fresh page load as **Test Buyer**. Click *"Buy now"*, try **Declined** card (`4084 0800 0000 5408`, CVV `001`), close modal. Then repeat with **Insufficient funds** card (`4084 0800 0067 0037`, CVV `787`). | Order stays `pending_payment`; **0 rows** inserted into `payments`; `/api/payments/verify` is not called with a successful charge.<br>**Also check the known bug:** Click *"Buy now"* again *without* reloading the page after a decline — record whether Paystack rejects with *"Duplicate Transaction Reference"* (confirming P0 blocker #2). |
| **7. Webhook-Only Settlement (Simulated Browser Drop)** | Fresh page load as **Test Buyer**. In DevTools Network tab, **block request URL** `*/api/payments/verify`. Click *"Buy now"* and pay with **Success (no 2FA)** card. Wait ~5–15 seconds, then check Supabase and `/orders`. | Browser shows the fallback message because `/api/payments/verify` was blocked, **but** Paystack's Test Webhook still delivers `charge.success` to `/api/payments/webhook` (`200 { received: true }`), inserting 1 `payments` row and moving the order to `in_escrow`. |
| **8. Webhook Security & Replay Checks** | Using `curl` against `https://<preview>/api/payments/webhook` (Test Mode only):<br>(a) Send `charge.success` with no `x-paystack-signature` header.<br>(b) Send valid payload with a wrong 128-hex signature.<br>(c) Send valid body signed with HMAC-SHA512 (`sk_test_...`) for `event: "transfer.success"`.<br>(d) Send valid signed `charge.success` with `domain: "live"` against the test server.<br>(e) Manually set a **test** paid order to `delivered` in Supabase, then replay its exact signed `charge.success` webhook. | (a) `401 { error: "Invalid signature." }`.<br>(b) `401 { error: "Invalid signature." }`.<br>(c) `200 { ignored: true }`, no DB writes.<br>(d) `400 { error: "Invalid payment event." }`, no DB writes.<br>(e) `200 { received: true }`, **still 1** `payments` row, and `orders.status` **remains `delivered`** (not regressed to `in_escrow`). |
| **9. Tampered Client & Direct DB Write Denial** | As authenticated **Test Buyer**, attempt from browser console / REST client: (a) direct `supabase.from('orders').insert(...)`, (b) direct `supabase.from('payments').insert(...)`, (c) `supabase.from('orders').update({ status: 'in_escrow' }).eq('id', '<unpaid-order-id>')`, (d) `POST /api/payments/verify` with mismatched `orderId` or another user's order. | (a), (b), (c) all fail at Postgres with permission/trigger error (`42501`). (d) returns `400` (`Invalid order or reference.`) or `404` (`Order not found.`). |
| **10. Cleanup & Post-Test Check** | Review `/payments` and `/` (Home Dashboard) as Test Buyer, and verify Test Seller visibility on `/orders`. Remove Test Webhook URL pointing to ephemeral Preview once finished. | `/payments` displays the test `paystack_reference` and `In escrow`. *(Expected known bug on `main`: Test Seller will NOT see the incoming order on `/orders` until `app/orders/PageClient.js:132` is fixed.)* |

---

## 4. Risks & Open Decisions for the Owner (Priority Order)

### P0 — Must Fix Before PR #6 Can Merge

1. **Fix swallowed verification errors & generic messages (`app/gigs/[id]/PageClient.tsx`, `lib/paystack-verify.mjs`)**
   - Preserve and display the actual server error message from `/api/payments/verify` instead of discarding it in `.catch(() => ...)`.
   - Split `lib/paystack-verify.mjs`'s `402` catch-all (`'Payment does not match this order.'`) into specific messages per case (e.g., payment not completed/failed vs. amount mismatch vs. currency mismatch vs. test/live mode mismatch).
   - Replace the end-user error string in `app/gigs/[id]/PageClient.tsx:110` so it never exposes `.env.local` or `NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY`.
   - Guard non-JSON responses from `/api/orders` and missing `userEmail` before invoking `PaystackPop.setup`.
2. **Fix the retry-after-decline duplicate-reference trap (`app/gigs/[id]/PageClient.tsx`, `lib/paystack-verify.mjs`, `record_paystack_payment`)**
   - Decide how a buyer retries payment on an unpaid `pending_payment` order after a card decline or closed popup (e.g., either reset `orderRequestKey` on cancel/decline to create a fresh attempt/reference, or decouple the Paystack transaction reference from `mm_<orderId>` via a server-generated payment-attempt reference tied to `order_id`).
3. **Strip unrelated PR #7 UI changes from PR #6 (`app/globals.css`, `components/SiteHeader.tsx`)**
   - Keep PR #6 strictly focused on payment hardening so it does not conflict semantically with PR #11 (`app/signup/signup-contrast.css`) or introduce inert `animate-in` Tailwind classes.
4. **Rebase onto current `main` and wire the 18 tests into CI (`package.json`, `.github/workflows/ci.yml`)**
   - Add a `test` script (e.g. `node --test tests/*.test.mjs`) and run it in `.github/workflows/ci.yml` so payment security regressions cannot merge silently.
   - Re-verify `pnpm install --frozen-lockfile`, `pnpm lint`, `pnpm exec tsc --noEmit`, and `pnpm build` against current `main` (`a694dcb`+).
5. **Confirm live Supabase schema parity & Vercel Preview origin check**
   - Run the read-only Supabase SQL checks (Pre-Flight Step 2) to verify the live DB matches PR #6's assumptions before merging, and confirm `sameOriginMutation` succeeds on Vercel Preview.

### P1 — Must Fix Before Accepting Any Live Money (Post-PR #6 / Pre-Launch)

1. **Enforce Phase D post-escrow order lifecycle rules on the server & database**
   - Close the gap where `authenticated` buyers/sellers can update `orders.status` directly after `in_escrow` (unless already restricted in live Supabase — must be verified and committed to repo migrations).
2. **Implement real escrow release, seller payouts, refunds, and deliverable handover**
   - `app/orders/PageClient.js` currently only flips `orders.status = 'approved'` in the browser; no funds move and `payments.escrow_status`/`payout_status` never transition.
3. **Fix broken seller order visibility & listing ownership checks**
   - Fix `app/orders/PageClient.js:132` to look up the user's `seller_profiles.id` instead of comparing `orders.seller_id` to `auth.users.id`.
   - Fix `handleDeleteGig` and `handleReportGig` in `app/gigs/[id]/PageClient.tsx:133,143` to compare `userId` against `gig.seller_profiles?.user_id`.
4. **Add server-side structured logging & webhook observability**
   - Log sanitized error codes/references when `record_paystack_payment` fails in `/api/payments/webhook` and `/api/payments/verify` (never logging secrets or card data), and decide whether non-`mm_*` `charge.success` events should return `200 { ignored: true }` if the Paystack account is shared with anything else.

### P2 — Medium-Priority Hardening & Cleanup

1. **Migrate webhook verification to Paystack's `Paystack-Signature` (`whsec_*`)** with timestamp replay-window validation (`t` within 300s) and key-rotation support, replacing deprecated `x-paystack-signature`.
2. **Add key-prefix sanity guard on client public key** (reject `sk_*` values and warn/block `pk_live_*` in non-production builds) and explicitly add `server-only` to `package.json` if keeping `import 'server-only'`.
3. **Reconcile `HomeDashboard.tsx` wallet balance calculation** (`components/home/HomeDashboard.tsx:178-225`) so it does not sum `refunded` or buyer-spent payments as a generic wallet balance once real `payments` rows exist.
4. **Refresh stale schema docs (`app/gigs/LIVE_SCHEMA.md`, `supabase/schema.sql`, `lib/domain.ts`)** from an authoritative live Supabase schema export.

### Open Decisions Only the Owner Can Make

1. **Merge timing vs. escrow architecture:** Should PR #6 be fixed, Test-Mode validated, and merged now as a **Test-Mode-only payment-intake milestone** (while keeping checkout gated / Test Mode until Phase D payouts are built), or held as a draft until the full escrow/payout provider decision is final?
2. **Test database target:** Will Test Mode validation run against a **separate staging Supabase project** (recommended) or against `uwigyojtiudefnwjezhm`?
3. **PR #7 UI commits (`app/globals.css`, `components/SiteHeader.tsx`):** Confirm dropping them from PR #6 and letting PR #11 (and a dedicated mobile header PR if still wanted) own UI styling.
4. **Paystack fee bearer:** Will The Middleman absorb Paystack fees inside its platform commission (compatible with PR #6's exact-amount check), or pass Paystack fees to buyers (which requires updating server amount verification)?
5. **Retry-after-decline behavior:** Prefer generating a new payment-attempt reference per checkout attempt on the same order, or creating a fresh order on retry?

---

## 5. Honest Scope & Verification Note

- **Files changed by this audit branch (`docs/paystack-draft6-audit`):** Only `docs/paystack-draft6-audit.md`. Zero changes to application code, payment routes, checkout UI, escrow, auth, database schema, migrations, configs, or packages.
- **Read-only guarantee:** Draft PR #6 (`paystack-integration-hardening`) and PR #11 (`feat/motion-polish-night-shift`) were inspected read-only and were **not** modified, commented on, rebased, or merged.
- **What was verified directly from source/git:**
  - Full 2,515-line diff of Draft PR #6 (`77a47f5` vs `a621c0b`) and all 21 changed files.
  - Current `main` (`a694dcb`) payment, order, gig, home dashboard, profile, env template, and CI files.
  - Exact 3-way merge check (`git merge-tree --write-tree main 77a47f5` → clean, exit `0`, 0 overlapping files with `main` or PR #11).
  - Official Paystack Test Mode card numbers and webhook signature documentation (`paystack.com/docs`).
- **What could NOT be verified in this offline docs-only audit:**
  - Actual live state of Supabase project `uwigyojtiudefnwjezhm` (tables, triggers, RLS policies, and unnamed "later live phases").
  - Live execution of PR #6's 18 automated tests (PR #6 was not checked out or merged into this docs branch).
  - Live or Test Mode Paystack API calls, Vercel Preview deployment behavior, or real cookie/origin behavior behind Vercel's proxy.
- **Current status of Draft PR #6:** Remains an **OPEN Draft PR**, untouched, awaiting the owner's decision and the P0 fixes + Test Mode validation outlined above.
