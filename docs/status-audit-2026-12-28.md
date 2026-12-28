# The Middleman — Current-State Audit (2026-12-28)

**Repository:** `samuelbukumni/themiddleman`  
**Audited commit (`main`):** `a621c0b` (`security: sanitize devcontainer environment configuration`)  
**Audit scope:** Read-only code/GitHub inspection + offline-safe build/lint/typecheck verification. No production services, live databases, or payment APIs were contacted.

---

## 1. Repository & Verification Snapshot

### Git, Branches, and Pull Requests

| Item | Current State (2026-12-28) |
| --- | --- |
| Default branch | `main` (`a621c0b`, **unprotected**) |
| Open pull requests | **1** — Draft PR **#6**: *"Harden Paystack checkout and payment verification"* (`paystack-integration-hardening` → `main`, CI passing, updated 2026-10-10). Includes PR #7 (*"Fix mobile header menu bar and login page appearance"*) merged into that branch, not `main`. |
| Unmerged branches without PR | `redesign/homepage-orca-direction` (`78d10e7`, 2 commits ahead of `main`, adds dark Orca-inspired preview at `app/redesign/page.tsx` + `components/home/RedesignFAQ.tsx`). |
| Stale already-merged branches still on remote | `cleanup/pre-org-migration`, `feat/mobile-shell-architecture-11636840371098930886`, `fix/mobile-header-login-appearance-3881739714091150908`, `fix/signup-page-flip-card-layout-10645943708276028958`, `security/sanitize-devcontainer-env`. |
| Open GitHub issues | `0` |
| GitHub Actions workflows | 1 active workflow (`.github/workflows/ci.yml`) running `pnpm install --frozen-lockfile`, `pnpm lint`, `pnpm exec tsc --noEmit`, `pnpm build` on `push` to `main` and all `pull_request` events. |
| Org repo status | `README.md` states this repo is being prepared for migration to `themiddleman-ng/themiddleman-web` (cannot inspect that external org repo from this checkout). |

### Stack, Scripts, and Environment Variables

- **Runtime / Tooling:** Node `22` (`.nvmrc`; verified on `v22.23.5`), `pnpm@10.15.1`, Next.js `15.5.20` (App Router, `experimental.viewTransition: true`), React `18.3.1`, Tailwind CSS `4.3.3`, TypeScript `5.9.3`, `@supabase/ssr` + `@supabase/supabase-js`.
- **`package.json` scripts on `main`:** `dev` (`next dev`), `build` (`next build`), `start` (`next start`), `lint` (`eslint .`). **No `test` script exists on `main`** (and PR #6 also does not add a `test` script in `package.json`, though it adds 4 test files under `tests/`).
- **Environment variable names in `.env.example` (names only):**
  - `NEXT_PUBLIC_SUPABASE_URL`
  - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
  - `SUPABASE_SERVICE_ROLE_KEY`
  - `PAYSTACK_SECRET_KEY`
  - `NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY`
  - `NEXT_PUBLIC_APP_URL`
  - `NEXT_PUBLIC_SITE_NAME`
- **Existing docs in repo:** `README.md`, `CONTRIBUTING.md`, `CODE_OF_CONDUCT.md`, `SECURITY.md`, `LICENSE`, `app/gigs/LIVE_SCHEMA.md` (dated `2026-07-29`, now stale — see Section 3).

### Offline Quality Checks Executed on `main` (`a621c0b`)

| Check | Command | Exit Code | Result & Exact Summary |
| --- | --- | --- | --- |
| Dependency install | `pnpm install --frozen-lockfile` | `0` | **PASS** — 362 packages installed in 10.6s. Warning: `Ignored build scripts: sharp, unrs-resolver`. |
| Lint | `pnpm lint` (`eslint .`) | `0` | **PASS** — 0 errors, 0 warnings (`eslint-config-next` via `eslint.config.mjs`). |
| Typecheck | `pnpm exec tsc --noEmit` | `0` | **PASS** — 0 errors. **Caveat:** `tsconfig.json` sets `allowJs: true` without `checkJs`, so `.js` client/API files (`app/api/payments/verify/route.js`, `app/orders/PageClient.js`, `app/signup/PageClient.js`, `app/onboarding/*/PageClient.js`, `app/gigs/mine/MyGigsPageClient.js`) are not type-checked. |
| Automated tests | *(none defined)* | N/A | **NOT PRESENT ON `main`** — no `test` script and no `tests/` directory on `main`. (Draft PR #6 adds 4 `@electric-sql/pglite` test suites covering payment/order hardening.) |
| Production build | `pnpm build` (`next build`) | `0` | **PASS** — Compiled in 15.5s, 12/12 static pages generated, 21 routes total (8 static `○`, 13 dynamic `ƒ`). Logged expected offline fallback warning `[supabaseClient] Env vars missing — using placeholders. Supabase calls will fail.` during static generation. |

---

## 2. What Actually Exists and Works Today (Feature by Feature)

The table below reflects **`main` (`a621c0b`)** honestly, separating static/UI presence from real end-to-end backend functionality.

| Feature / Area | Routes & Key Files | Honest Status Today on `main` |
| --- | --- | --- |
| **Marketing Homepage** | `app/page.tsx`, `components/HomeFAQ.tsx`, `components/marketplace/HomeFeed.tsx` | **Partially works (visual/layout bugs + fake preview cards).** Renders hero, live `HomeFeed` (auto-hides when 0 gigs or offline), "How it works", a hardcoded 4-card marketplace preview with non-functional category buttons, AI-assisted callout, trust/escrow receipt card, interactive tabbed FAQ (`HomeFAQ`), CTA, and footer. No backend dependency to render publicly, but has grid layout bugs and copy typos (see Section 3). |
| **Marketplace & Browse** | `app/marketplace/PageClient.tsx`, `app/browse/page.tsx`, `components/marketplace/GigCard.tsx`, `components/marketplace/GigPreview.tsx` | **Works against Supabase (read-only).** Queries `gigs` (`status = 'active'`) joined with `seller_profiles` and `rpc('get_gig_ratings')`, supports client-side search (`?q=`) and category filtering (`?category=`). Thumbnails are procedural CSS mockups (`GigPreview.tsx`), not seller-uploaded images. |
| **Navigation & Mobile Shell** | `components/SiteHeader.tsx`, `components/layout/MobileTabBar.tsx`, `components/Logo.tsx` | **Works (with minor gaps).** Sticky desktop header + mobile dropdown + fixed 5-slot mobile bottom bar with FAB. Automatically redirects logged-in mobile visitors from `/` to `/marketplace`. Computes unread message badge from `conversations` + `messages`. `Logo` ignores its `variant` prop and always renders `/brand/middleman-approved-master.png` (428 KB). |
| **Auth (Sign Up & Sign In)** | `app/signup/PageClient.js`, `components/ShaderBackground.tsx` | **Email/password auth wired; UX & security flaws.** Calls `supabase.auth.signUp` (passing `full_name`, `phone`, `state` metadata) and `supabase.auth.signInWithPassword`. Flip-card transitions between Sign Up and Sign In. **Does NOT work:** Google/GitHub OAuth buttons (no handlers), "Forgot password?" (loops to `/signup?mode=signin`), "Keep me signed in" checkbox (no state), email-confirmation handling. **Severe visual contrast bug** and **plaintext password saved to `localStorage`** (see Section 3). |
| **Role Selection** | `app/onboarding/role/PageClient.js` | **Works (requires `public.users` row from auth trigger).** Updates `users.is_buyer` / `users.is_seller` and routes to `/onboarding/seller` or `/marketplace`. |
| **Seller Onboarding & KYC Upload** | `app/onboarding/seller/PageClient.js`, `app/onboarding/pending/PageClient.js` | **Client upload/submit wired, but no admin review loop exists.** Guards access via `users.is_seller`, uploads ID/CAC file (<= 10 MB) to private `verification-docs` bucket, and upserts `seller_profiles` (`verification_status = 'pending'`). Has contrast bugs on dark gradient header/aside, `upsert` missing `onConflict: 'user_id'`, and **no admin approval UI/API or approval emails exist anywhere in the repo** (approving sellers requires direct SQL/Supabase dashboard edits). |
| **Listing Creation & Management** | `app/gigs/new/page.tsx`, `app/gigs/mine/MyGigsPageClient.js` | **Create / Pause / Soft-delete wired; no edit flow.** `/gigs/new` checks `seller_profiles.verification_status === 'approved'` and inserts into `gigs` using `seller_profiles.id` (matching live FK). `/gigs/mine` lists the seller's gigs and toggles `active`/`paused` or sets `deleted`. **No listing edit page**, no custom cover image upload, and a `deleted` gig can be re-activated via the "Resume" button. |
| **Listing Detail, Reporting, & Messaging Entry** | `app/gigs/[id]/PageClient.tsx` | **Display, reviews, and "Message seller" work; "Delete product" and checkout are broken.** Displays gig, seller badge, ratings/reviews (`get_gig_reviews`), "Message seller" (finds/creates conversation using `seller_profiles.user_id`), and "Report product" (inserts into `gig_reports`). Delete guard compares wrong UUIDs (silently fails). Checkout is broken (see below). |
| **Checkout & Paystack Verification** | `app/gigs/[id]/PageClient.tsx`, `app/api/payments/verify/route.js` | **Broken on `main`.** Browser directly inserts `orders` with `status: 'pending'`, opens Paystack inline popup, then calls `POST /api/payments/verify`, which rejects any status other than `'pending_payment'` and writes legacy `payments` columns (`provider`, `reference`, `status`). No webhook endpoint (`/api/payments/webhook`) exists on `main`. Draft PR #6 addresses payment intake + webhook hardening but is unmerged. |
| **Orders, Delivery, Escrow Release, Reviews & Disputes** | `app/orders/PageClient.js` | **Broken for sellers; no real delivery or payout execution.** Queries `orders` with legacy status labels (`pending_payment`, `in_escrow`, `approved`, `refunded`) and filters `seller_id = auth.uid()` instead of `seller_profiles.id` (so sellers never see incoming orders). "Approve & release payment" only updates `orders.status = 'approved'` from the browser — **there is zero Paystack payout/transfer logic, zero `payments.escrow_status` transition, zero file-delivery upload/download UI, and zero dispute-resolution admin panel**. |
| **Payments History** | `app/payments/PageClient.tsx` | **Read-only UI wired to live column names.** Queries `payments` (`escrow_status`, `payout_status`, `paystack_reference`) relying on RLS. Will remain empty until payment recording works end-to-end. `PAYOUT_STATUS_LABELS` is defined but never rendered. |
| **Messaging** | `app/messages/PageClient.tsx`, `supabase/messages_schema.sql` | **Mostly wired (depends on missing RPC in SQL files).** Realtime Postgres subscription for new messages, ephemeral broadcast typing indicator, client + DB regex anti-contact-sharing filter. Calls `supabase.rpc('mark_conversation_read', ...)`, which is **missing from `supabase/messages_schema.sql`**. Fixed 300px sidebar breaks narrow mobile layouts. Tells users to *"Share files through the order flow instead"*, which does not exist. |
| **Profile** | `app/profile/PageClient.tsx` | **Read-only summary.** Shows user info, role, seller verification badge, and last 5 **buyer** orders only (no seller sales view, no profile/bio/bank-account editing). |
| **Company, Legal & 404 Pages** | `app/about/page.tsx`, `app/careers/page.tsx`, `app/disputes/page.tsx`, `app/seller-guidelines/page.tsx`, `app/legal/[document]/page.tsx`, `app/[slug]/page.tsx`, `app/not-found.tsx` | **Static pages work (with dead duplicate route + unreviewed legal claims).** `/disputes` and `/seller-guidelines` redirect to `/legal/*`. `app/[slug]/page.tsx` is shadowed/dead for all 4 slugs (`about`, `careers`, `disputes`, `seller-guidelines`) because dedicated routes exist. Legal pages display an `"OFFICIAL"` stamp and assert NDPR/72-hour auto-approval/commission/mediation commitments not yet implemented or legally reviewed (per `README.md`). |
| **Admin / Moderation / Payout Operations** | *(none)* | **Does not exist.** No admin UI, no admin API routes, no seller KYC review screen, no dispute adjudication view, no gig-report moderation queue, no payout/refund trigger, and no transactional email system. |

---

## 3. What Is Broken or Failing (With Evidence)

### Critical Functional & Security Issues

1. **Checkout and payment verification on `main` are fundamentally broken end-to-end**
   - `app/gigs/[id]/PageClient.tsx:113` inserts into `orders` from the browser with `status: "pending"`.
   - `app/api/payments/verify/route.js:52` immediately returns `409 Conflict` unless `order.status === 'pending_payment'`.
   - `app/api/payments/verify/route.js:73-79` inserts `provider`, `reference`, and `status` into `payments`, which do not match the live `payments` table (`paystack_reference`, `platform_fee`, `escrow_status`, `payout_status` — confirmed by both `app/gigs/LIVE_SCHEMA.md` and PR #6's `supabase/migrations/README.md`).
   - Per PR #6's `supabase/migrations/20260917124827_phase_b_server_authoritative_orders.sql` (reported as already applied live on 2026-09-28), direct `INSERT` on `public.orders` was revoked from `anon`/`authenticated`, so `main`'s browser insert will also fail RLS/privileges against production.
   - `app/api/payments/verify/route.js` on `main` has no caller authentication, no `currency === 'NGN'` check, and no Paystack webhook handler (`/api/payments/webhook` does not exist on `main`).
   - *Note:* Draft PR #6 (`paystack-integration-hardening`) fixes server-authoritative order creation and Paystack verification/webhooks, but remains unmerged.

2. **No actual escrow release, seller payout, refund, or deliverable transfer exists anywhere**
   - `app/orders/PageClient.js:152-157` (`approveOrder`) only executes a client-side `supabase.from("orders").update({ status: "approved" })`. It does not invoke Paystack Transfers/subaccounts, does not update `payments.escrow_status` or `payments.payout_status`, and has no server-side authorization guard.
   - Even PR #6's Phase C migration (`supabase/migrations/20260917215825_phase_c_verified_paystack.sql`) explicitly states: *"No table replacement, no payment release"* and *"not a replacement for Phase D lifecycle rules"*.
   - There is no file upload/download or delivery handover mechanism on orders, despite `app/messages/PageClient.tsx:55` instructing users to *"Share files through the order flow instead"*.

3. **Plaintext signup password persisted in `localStorage`**
   - `app/signup/PageClient.js:173-176` writes `{ fullName, email, phone, state, password, agreedToTerms }` to `window.localStorage` under `mm_signup_draft` on every keystroke, exposing the plaintext password in browser storage until signup succeeds.

4. **Severe schema, type, and SQL drift across 3 conflicting sources of truth**
   - `supabase/schema.sql` (outdated baseline), `lib/domain.ts` (mirrors old `schema.sql`), `app/gigs/LIVE_SCHEMA.md` (audited `2026-07-29`), and PR #6's `supabase/migrations/README.md` (live inspection `2026-09-28`) all disagree on `orders.status`, `seller_profiles` PK, `payments` columns, and `users.email`.
   - `supabase/auth_trigger.sql:12-18` inserts `(id, full_name, phone, state)` into `public.users` without `email`, conflicting with `LIVE_SCHEMA.md` (`email text NOT NULL`) and `app/profile/PageClient.tsx:76` (selects `email`).
   - `supabase/schema.sql` RLS policies contain privilege-escalation holes if applied as written: `sellers update their own profile` (line 112) allows self-setting `verification_status = 'approved'`; `buyers and sellers update their own orders` (line 128) allows arbitrary client-side order edits; `public can read seller profiles` (line 108) exposes `id_document_url` / `id_document_type`. (Actual live RLS state cannot be verified offline.)
   - `app/messages/PageClient.tsx:281` calls `supabase.rpc("mark_conversation_read", ...)`, which is not defined in `supabase/messages_schema.sql` or any SQL file in the repo.

5. **UUID identity-domain bugs (`auth.users.id` vs `seller_profiles.id`)**
   - `app/orders/PageClient.js:132` filters `.or("buyer_id.eq.${user.id},seller_id.eq.${user.id}")`, whereas `orders.seller_id` stores `seller_profiles.id` — sellers cannot view their incoming orders on `/orders` (and PR #6 does not patch `app/orders/PageClient.js`).
   - `app/gigs/[id]/PageClient.tsx:133` checks `if (!userId || !gig || userId !== gig.seller_id) return;` — `gig.seller_id` is `seller_profiles.id`, not `userId`, so clicking **"Delete product"** on `/gigs/[id]` silently does nothing. The same mismatch appears in `handleBuyAndPay` (line 108) and `handleReportGig` (line 143).
   - `app/onboarding/seller/PageClient.js:120` calls `supabase.from('seller_profiles').upsert({ user_id: user.id, ... })` without `{ onConflict: 'user_id' }`; because `id` is the live PK and `user_id` is `UNIQUE`, resubmission will trigger a unique-key error.

### Broken / Unfinished UI & Styling Issues

6. **Inverted CSS theme variables cause unreadable dark-on-dark text across Auth, Onboarding, and New Gig**
   - `app/globals.css:4-6` defines `--ink: #F7F3EC` (light cream) and `--bone: #1C1B18` (dark charcoal), inverting an earlier dark palette.
   - `app/globals.css:1158-1591` contains a later "COLOR FIX" block whose comment explicitly assumes the opposite (`--ink = #0D0D0D`, `--bone = #F5F2EC`) and overrides `.auth-glass-card` to `background: #0d0d0d` while setting headings, login inputs, signup inputs, social buttons, and footer links to `color: var(--bone)` (`#1C1B18`) — resulting in **dark charcoal text on near-black backgrounds**.
   - Same inversion breaks `app/onboarding/seller/PageClient.js:158,316` (`text-bone` over dark `#111111`/`#0d0d0d` header/aside) and `app/gigs/new/page.tsx:194-228` (`.live-ticket-preview` uses `background: #171717; color: var(--bone)`).
   - `app/globals.css` is 1,607 lines with duplicated conflicting rule sets (`.auth-login-shell`, `.flip-card`, `.field-input`, `.gm-card`, `.mp-ticket`, `.typing-dot` are defined 2–3 times).
   - *Note:* PR #7 patched login input contrast and mobile header spacing, but was merged into Draft PR #6 rather than `main`.

7. **Homepage grid collapse, dead buttons, and copy defects**
   - `components/motion/StaggerChildren.tsx:22` wraps children in an extra `<div>`, breaking parent CSS grids in `app/page.tsx:155-199` ("How it works" `lg:grid-cols-3`) and `app/page.tsx:223-247` (4-card "THE MARKETPLACE" preview `sm:grid-cols-2 lg:grid-cols-4`) so all cards stack inside column 1.
   - `app/page.tsx:216-220` renders 6 category filter pills (`ALL`, `WEB & SOFTWARE`, `DESIGN`, `TEMPLATES`, `AI TOOLS`, `MARKETING`) with no `onClick` handler (they also do not match the 5 DB categories).
   - `app/page.tsx:73` headline contains a grammar error: `"Buy and sell digital work without trust problem."`
   - `app/signup/PageClient.js:387-410` renders non-functional "Keep me signed in", "Forgot password?" (links back to `/signup?mode=signin`), "Google", and "GitHub" buttons.
   - `app/messages/PageClient.tsx:405` uses a fixed `w-[300px]` conversation list beside the thread pane without a responsive mobile switcher.
   - `app/gigs/mine/MyGigsPageClient.js:63,136` shows a "Resume" button on `deleted` gigs that sets `status` back to `active`.
   - `app/[slug]/page.tsx` is dead/unreachable code for all 4 configured slugs because dedicated static routes (`app/about`, `app/careers`, `app/disputes`, `app/seller-guidelines`) take precedence.
   - `app/profile/PageClient.tsx:215` displays buyer-oriented copy (*"funds only release once you approve the work"*) to sellers.

---

## 4. Stale Archive Claims (16 Nov 2026) — Verified One by One

| Stale Archive Claim (16 Nov 2026) | Verdict | Evidence |
| --- | --- | --- |
| **"No `main` branch"** | **No longer true** | `main` exists and is the repository's default branch (`a621c0b`). However, branch protection is currently `false`. |
| **"PR #10 `design/ui8-dark` unmerged"** | **No longer true (does not exist in this repo)** | Highest PR number in `samuelbukumni/themiddleman` is **#7**; neither PR #10 nor branch `design/ui8-dark` exists here. Current unmerged work is Draft PR **#6** (`paystack-integration-hardening`, opened 2026-09-28) and an un-PR'd dark redesign branch `redesign/homepage-orca-direction` (pushed 2026-10-10). *(If PR #10 existed in a separate repo such as `themiddleman-ng/themiddleman-web`, that cannot be verified from this repo.)* |
| **"Checkout paused pending escrow decision"** | **Still effectively true (partially progressed in Draft PR #6)** | Checkout UI is present on `/gigs/[id]`, and Draft PR #6 implements server-authoritative order creation + Paystack verification/webhooks for payment **intake** into `in_escrow`. However, PR #6 is still an unmerged Draft PR, checkout on `main` fails end-to-end, and **escrow release, seller payouts, and refunds are not implemented anywhere** on `main` or in PR #6. |
| **"Production DB migrations pending"** | **Cannot verify live DB from repo; partially superseded by PR #6 records** | Live Supabase was not queried during this offline audit. On `main`, there is still **no `supabase/migrations/` history** and `supabase/schema.sql` is stale. PR #6's `supabase/migrations/README.md` documents a `2026-09-28` inspection of the live Supabase project showing Phase A, B, and C migrations were already applied live (plus unnamed later phases). Whether Phase D (order lifecycle/release rules), `mark_conversation_read`, or additional production migrations remain pending **cannot be verified without exporting the live Supabase schema**. |

---

## 5. Open Decisions Only the Owner Can Make

These are strategic, legal, and product decisions that must be answered by the owner before code or redesign work proceeds:

1. **Core Product Positioning**
   - Is The Middleman primarily **(a) an escrow/trust layer for Nigerian social commerce** (e.g., WhatsApp/Instagram/X buyer-seller deals, potentially including link-based escrow or physical/service deals), or **(b) a curated marketplace/sandbox for digital products, code, templates, and digital services**?
   - If moving toward social-commerce escrow, which existing digital-marketplace features (categories, AI-assisted badges, gig catalog) stay vs. get cut or reframed?
   - Should the product keep its Nigeria-only Naira (`₦`) launch scope or prepare for multi-currency right away?

2. **Escrow, Payouts, and Regulatory Model**
   - Which payment/escrow architecture will actually hold and release funds? (e.g., Paystack Collections + Transfers/Subaccounts, a licensed Nigerian escrow API partner, or manual settlement from a dedicated escrow/settlement account?)
   - What is the platform's commission/fee structure (percentage or flat fee, buyer-paid vs. seller-deducted) and where should it be disclosed before checkout?
   - What are the binding release/refund rules (e.g., 72-hour auto-approval, hold period, strike policy), and when will legal counsel review `app/legal/[document]/page.tsx` and NDPR/CBN compliance?

3. **Visual Theme & Brand Direction**
   - Which visual system is canonical for the revamp: **(a) warm-light paper/receipt (`#F7F3EC`)**, **(b) dark editorial (`#0B0B0B`, as prototyped on `redesign/homepage-orca-direction`)**, or **(c) intentional light/dark split**?
   - Should the existing 3D flip-card WebGL shader auth experience (`app/signup`) be kept, simplified, or replaced to match the chosen theme?
   - Are the hardcoded homepage sample listings (`Founder's Notion OS`, etc.) acceptable as clearly labeled illustrative examples pre-launch, or should they be removed until real listings exist?

4. **Repository, Branching, and Deployment Governance**
   - Which repository is the source of truth going forward: `samuelbukumni/themiddleman` or `themiddleman-ng/themiddleman-web`?
   - Should Draft PR #6 (`paystack-integration-hardening`) be validated in Vercel Preview + Paystack Test Mode and merged first, or held until positioning and escrow provider are settled?
   - Should `redesign/homepage-orca-direction` be continued, archived, or folded into tomorrow's revamp?

5. **Auth, Verification, and Operations**
   - Should Google/GitHub OAuth and "Forgot password" be implemented for launch, or removed from the login UI for MVP?
   - Will Supabase email confirmation be enabled at launch (requiring a "check your inbox" step before `/onboarding/role`)?
   - How will manual seller KYC review, dispute mediation, and gig reports be operated at launch (a minimal internal admin route vs. Supabase Dashboard + email notifications)?
   - How should sellers deliver digital files/links if messaging blocks URLs (Supabase Storage order attachments, external links allowed inside an order-delivery screen, or another flow)?

---

## 6. Prioritized Next Steps Toward a Fully Working Product (Smallest First)

Ordered from smallest, lowest-risk fixes up to full end-to-end launch readiness (all contingent on the owner's decisions in Section 5 where noted):

1. **Lock down repo hygiene & immediate security leak (XS — ~30 mins)**
   - Stop persisting `password` to `localStorage` (`mm_signup_draft`) in `app/signup/PageClient.js`.
   - Enable branch protection on `main` (require PR + passing `CI / quality` check) and clean up the 5 already-merged remote branches.
   - Remove dead duplicate `app/[slug]/page.tsx` and fix the homepage hero typo (`"without trust problem."`).

2. **Remove or wire dead UI controls & broken layout primitives (S — 1–2 hrs)**
   - Either wire or remove the dead Google/GitHub OAuth buttons, "Keep me signed in" checkbox, and circular "Forgot password?" link in `app/signup/PageClient.js`.
   - Fix `StaggerChildren` grid wrapping on `app/page.tsx` (or replace during tomorrow's revamp) and wire/remove the non-functional homepage category pills.
   - Remove the `"OFFICIAL"` stamp / mark legal pages as draft until legal review is completed.

3. **Resolve theme token inversion and CSS duplication (S–M — 2–4 hrs, after owner picks theme)**
   - Decide canonical theme (light vs. dark vs. Orca direction), normalize `--ink` / `--bone` tokens across `app/globals.css`, delete duplicate CSS blocks, and fix unreadable dark-on-dark surfaces (`/signup`, `/onboarding/seller`, `/gigs/new` preview).
   - Either cherry-pick PR #7's mobile header + contrast fixes onto `main` or merge them via PR #6.

4. **Fix broken UUID/query bugs in existing marketplace & order pages (S — 2–3 hrs)**
   - Fix `app/gigs/[id]/PageClient.tsx` to compare `userId` against `gig.seller_profiles.user_id` in `handleDeleteGig`, `handleBuyAndPay`, and `handleReportGig`.
   - Fix `app/orders/PageClient.js` to resolve the user's `seller_profiles.id` before querying incoming seller orders.
   - Fix `app/onboarding/seller/PageClient.js` `upsert` to pass `{ onConflict: 'user_id' }`, and block "Resume" on `deleted` gigs in `app/gigs/mine/MyGigsPageClient.js`.
   - Handle email-confirmation-pending state in `app/signup/PageClient.js` and add responsive mobile navigation to `app/messages/PageClient.tsx`.

5. **Reconcile live Supabase schema & migrations as a single source of truth (M — 0.5–1 day)**
   - Export the actual live Supabase schema (tables, enums, triggers, RPCs, RLS policies, storage policies), replace stale `supabase/schema.sql`, `app/gigs/LIVE_SCHEMA.md`, and `lib/domain.ts`, and establish an ordered `supabase/migrations/` baseline.
   - Verify live RLS prevents self-approval on `seller_profiles`, unauthorized `orders` mutation, and public exposure of `id_document_url`.
   - Verify/commit `mark_conversation_read` RPC and `handle_new_user` (`email` insert) into version-controlled migrations.

6. **Validate and land payment intake hardening (Draft PR #6) (M — 0.5–1 day, after escrow/provider decision)**
   - Test Draft PR #6 end-to-end in Vercel Preview against Paystack Test Mode (order creation, idempotency, verify route, HMAC-signed webhook, duplicate retry safety).
   - Add a `test` script to `package.json` and run the 18 PGlite tests inside `.github/workflows/ci.yml` so payment/order regressions cannot merge silently.

7. **Build the missing transaction completion loop: delivery, escrow release, payouts, and refunds (L — 2–4 days, after escrow/provider decision)**
   - Implement an actual order delivery mechanism (file upload to private Supabase Storage or structured handover note/link inside the order).
   - Implement server-authoritative Phase D order transitions (`in_escrow` → `delivered` → `approved` / `disputed` / `refunded`) with real payout/refund execution via the chosen escrow/payment provider and `payments.escrow_status` / `payments.payout_status` updates.
   - Add seller payout bank-account collection (or Paystack subaccount/recipient onboarding) and listing editing.

8. **Build minimal launch operations & notifications (L — 2–3 days)**
   - Add a role-gated internal admin interface (or audited server endpoints) for: approving/rejecting `seller_profiles`, reviewing `gig_reports`, and adjudicating `disputes`.
   - Add transactional email notifications (signup verification, seller approved/rejected, order paid, order delivered, dispute opened, payout released).
   - Complete legal review of Terms/Privacy/Refund/Disclaimer policies and run an end-to-end QA pass (desktop + mobile, buyer + seller + admin) before pointing the live domain at the app.
