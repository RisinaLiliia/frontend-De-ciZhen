# De’ciZhen v0.4.0 · Preview integration, release, and follow-up plan

> **For the implementer:** use `superpowers:executing-plans` to work through this plan. If agent collaboration is agreed, use `superpowers:subagent-driven-development`. Mark completed items in the release copy of the plan.

**Goal:** merge [PR #193](https://github.com/RisinaLiliia/frontend-De-ciZhen/pull/193) into `main` with verifiable checks, release compatible UI and API versions, and retain a quick rollback path.

**Architecture:** `preview/v0.4.0-workspace-platform` is the integration branch. Synchronization, fixes, and sections enter it through separate PRs. The backend evolves in its own repository and remains compatible with the current UI.

**Stack:** Node 20.20.0 for CI reproducibility, Next.js 16, React 19, TanStack Query, Vitest, Playwright, NestJS, MongoDB, Redis, Jest, GitHub Actions, and Vercel.

**Sources:** documents in the reviewed [Preview snapshot](https://github.com/RisinaLiliia/frontend-De-ciZhen/tree/b30ed26384da998fe7dfd8dd2b73516971dd9abc/docs). `DECIZHEN_PROJECT_SPECIFICATION.md` §§20–22, `WORKSPACE_LAYOUT_STANDARD.md`, and `WORKSPACE_FRONTEND_CONVERGENCE_STRATEGY.md` §§10.2.1 and 10.10 take precedence. The sequence comes from `WORKSPACE_FRONTEND_AUDIT_TEMPLATE.md`; `release-dod.md` and `architecture/workspace-merge-readiness.md` govern release. Paths below are relative to that repository.

## Status on 29 December 2026

**Production is deployed. API availability was restored at 21:12 Berlin time on 29 December 2026. Full acceptance of authenticated flows remains open.** The user merged [PR #193](https://github.com/RisinaLiliia/frontend-De-ciZhen/pull/193) at 19:51 UTC. [`a5ec932`](https://github.com/RisinaLiliia/frontend-De-ciZhen/commit/a5ec93220713a495a399abb3d282eb71454b6f40) entered `main` with parents `4fa0073` and `80a9478`; tree `299545ca` matches Preview. GitHub also marked [#213](https://github.com/RisinaLiliia/frontend-De-ciZhen/pull/213) MERGED through `80a9478`, with no separate file change.

- [Vercel Production deployment 8940648918](https://vercel.com/risina-liliias-projects/frontend-de-ci-zhen/CxTsuS7UB3zUGfKPZmmEAwcFJfrY) for `a5ec932` succeeded. Its unique URL requires SSO. A read-only Chromium check of the [public address](https://frontend-de-ci-zhen.vercel.app/) showed the home page at 1366 px, Workspace at 390 px, and guest redirection from chat to sign-in. No JavaScript errors were observed.
- [Main CI run 52600615529](https://github.com/RisinaLiliia/frontend-De-ciZhen/actions/runs/52600615529) passed all three jobs. CI allows the dependency audit to fail; browser scenarios use mocked API responses.
- **Backend incident:** Render logs at 20:06 UTC showed `querySrv ENOTFOUND` for MongoDB Atlas DNS SRV lookup. Mongoose exited with code 1 after its ninth retry, before opening a port. Redis initialized. System DNS and two public resolvers returned NXDOMAIN. `/health/live` and `/health/ready` through Render and Vercel timed out after 150 seconds; public `/api/workspace/requests?scope=market&limit=1&page=1` timed out after 95 seconds. The user confirmed the original cluster was Active. Three SRV records reappeared at 20:11:53 UTC. The cause of their temporary absence is unknown.
- **After the merge:** before another deployment or release tag, verify sign-in, session refresh, and expected data. Review dependency fixes in a separate PR from `fix/preview-production-dependencies`. Base `80a9478` is already in `main`. After acceptance, refresh Preview from current `main` before further development. Sections 3–6 remain a checklist; do not merge #193 again.

### Synchronization history: [PR #212](https://github.com/RisinaLiliia/frontend-De-ciZhen/pull/212)

| Area | Verified at `dce3f4b` |
| --- | --- |
| Synchronization | `25aa913` includes `main` while preserving original Preview tree `39f3422a` before fixes. Result tree `299545ca` exactly matches the reviewed candidate. Local backup: `backup/workspace-before-sync-b30ed26`. |
| Local checks | `release:check` passed, 489/489 tests. On the same webpack build, Chromium passed 8/8 unique `@critical` and `@a11y` scenarios with a mocked API. |
| Publishing | A new card appeared without reload; one creation and one publication were verified. On failure after creation, the UI edits the server draft. Recovery from 401 and handling of 503 were checked at hook level. A complete repeat sign-in still needs staging verification. |
| CI | All five #212 checks passed in [run 52597579102](https://github.com/RisinaLiliia/frontend-De-ciZhen/actions/runs/52597579102). Both Chromium jobs use Ubuntu 24.04, compatible with Playwright 1.58.2. |
| After merge | [CI run 52598393252](https://github.com/RisinaLiliia/frontend-De-ciZhen/actions/runs/52598393252) passed on `80a9478`. GitHub reported `CLEAN / MERGEABLE` for #193. Both builds, six critical browser tests, and three accessibility checks passed; one scenario appears in both sets. |
| Deployment | [Vercel Preview deployment 8940375765](https://frontend-de-ci-zhen-jygjbl3pt-risina-liliias-projects.vercel.app) succeeded and requires Vercel SSO. The last Production record still referred to `4fa0073` at that point. |

### Dependencies after #193

- [x] Compare audits. Deployed tree `a5ec932` had 27 production dependency findings, including a critical Next.js [advisory](https://github.com/advisories/GHSA-2464-fhr4-w9xw). Local `fix/preview-production-dependencies` at `2f640d3` passed `npm run security:audit` and full `npm audit` with zero findings. Those fixes are not yet in Production.
- [x] `3ac9709` updates Next.js to 16.5.3, React and React DOM to 19.3.1, and Axios, Socket.IO, and Zod; it removes unused `next-pwa`. `2f640d3` updates test dependencies, including Vitest 4 and happy-dom 21. The pagination handler type was clarified without changing test assertions.
- [x] Verify clean install on Node 20.20.0, both Next.js builds, `release:check`, 489 tests in 128 files, and eight mocked Chromium scenarios. Independent review found no blocking issue.
- [ ] Publish the fix in a separate PR after agreeing on its target branch. Check CI on Linux and staging against the real API. Decide separately whether the CI audit must be mandatory.
- [ ] On adopting the new `eslint-config-next`, resolve 67 React Hooks findings. Keep current strict rules. For Node 22, confirm minimum 22.13.0 due to `eslint-visitor-keys`; strict engine checks may reject installation on 22.12.0.
- [ ] Update checkout and setup-node GitHub Actions separately. Run 52598393252 warned that the actions themselves use Node 24 on a Node 20 build.

## Baseline before PR #212

| Item | Verified fact | Required follow-up |
| --- | --- | --- |
| Frontend `main` | `4fa0073` matched `v0.3.2-production` and `archive/v0.3.2`. Last successful GitHub Production record: Vercel 4965998309 on 7 June. | Before release, identify the build serving the domain and confirm it can be restored. |
| Frontend Preview | `b30ed26`; last PR #211 on 28 July. Vercel Preview 5645082311 succeeded. #193 was open, `CONFLICTING / DIRTY`, without review. | For that SHA, #193 showed only Vercel Preview Comments; no Frontend CI result. |
| History | Common ancestor `e4b32b3`; `main` had 20 unique commits, Preview 44. There were 274 changed files from ancestor to Preview and 1,017 between tip trees. | Review the full Production-relative change. Direct `merge-tree` reported 140 conflicting paths. |
| [Backend main](https://github.com/RisinaLiliia/Backend-De-ciZhen/commit/65d451718889014e3a062cd30b7c509c5b218b86) | `65d4517`, PR #107 on 18 July; Backend CI passed. No open PR or separate Preview branch; GitHub Deployments was empty. | Confirm the running API revision in the hosting dashboard. No separate Backend Preview merge was planned. |

**API availability was then unknown.** At `https://backend-de-cizhen.onrender.com` from `Backend-De-ciZhen/src/swagger.ts`, `/health/ready` exceeded 30 and then 90 seconds; public `/workspace/reviews` exceeded 90 seconds. These results reflect the test network. Timeout causes and the actual Vercel API address needed confirmation.

### Local baseline checks

Isolated copies of those SHAs were used without changing working branches; the frontend used CI's local API base.

| Check | Result |
| --- | --- |
| `npm run release:check` | Stopped at `lint:strict`: three warnings with a zero-warning limit. Remaining commands were run separately. |
| `npm run lint:styles` | One duplicate `.product-entry` selector. |
| `npm run typecheck`, `npm run build:webpack` | Both passed. |
| `npm run test:ci` | 479/482; three tests expected an old cache key. |
| Playwright `@critical\|@a11y` | 7/8 unique scenarios, all three accessibility checks passed. System Chrome, two workers, prebuilt webpack output, mocked API. Request creation failure was reproduced with a trace. CI Chromium and manual matrix were still needed. |
| Backend `lint:check`, `typecheck`, `build` | All passed. Regenerated Swagger in the copy exposed a reviews schema mismatch. |
| Backend unit and E2E | 306/306 unit and 83/83 E2E passed. E2E used MongoMemoryReplSet with Redis disabled; real cache behavior still needed staging verification. |

## Shared constraints and review focus

- Keep current `main` available until acceptance. Do not separately deploy an intermediate restoration of reverted PRs to `main`.
- Preserve shared history and merge parents. Use a separate Preview PR for each feature. API owns status, permission, priority, and statistics calculations; check contract changes against old and new clients.
- Apply specification §20 and `release-dod.md` to the final revision. Record any permitted exception with owner, reason, risk, and deadline. Keep secrets in environment settings. Use test accounts and isolated data for write checks; do not seed Production.
- Review restoration of #177/#178 across hundreds of files, especially status meaning, contrast, cards, and legacy links. An expired session during request creation must retain user intent and produce one publication. Publication must update public list, summary, and private area without reload. Empty and out-of-range review pages must return consistent fields and permissions. Direct Actions and Profile links must show distinct sections; mobile panels must leave the main action accessible.

## 1. Restore shared history without losing Preview

**Synchronization is complete.** The following commands document the procedure at the original SHAs; do not rerun it on the integrated branch. **Owner:** FE release lead. **Outcome:** `main` is an ancestor of Preview, and pre-fix application content matches reviewed `b30ed26`.

- [x] Check remote SHAs and a clean working copy. If branches moved, recalculate divergence and rehearse again in a separate clean frontend copy.

```bash
git fetch origin --tags
git status --short --branch
P=origin/preview/v0.4.0-workspace-platform
M=origin/main
git rev-parse "$M" "$P"
git rev-list --left-right --count "$M...$P"
git merge-tree --write-tree --name-only "$M" "$P"
```

Control SHAs: `4fa00738ca11f8e1fa2f07209e136f3d0ff6854f` and `b30ed26384da998fe7dfd8dd2b73516971dd9abc`. The final diagnostic returned 1 on original SHAs and 0 after merge; the path list precedes the first blank line.

- [ ] Before merging to `main`, approve restoring content from [#177](https://github.com/RisinaLiliia/frontend-De-ciZhen/pull/177) and [#178](https://github.com/RisinaLiliia/frontend-De-ciZhen/pull/178). #179/#180 do not state why those changes were reverted. Inspect `git diff --stat ff8ce97 8499ca3` and `git diff --stat "$M" "$P"`: the restored block spans 879 files. Focus on statistics, shared rail, profiles, and routes.
- [x] Reproduce the rehearsal on an agreed Preview branch. Revert the two ordinary revert commits in reverse order on a temporary branch; investigate any nonzero check before proceeding.

```bash
git branch backup/workspace-before-sync-b30ed26 "$P"
git switch -c local/restore-workspace-base "$M"
git revert --no-commit fccffa9 1578560
git diff --cached --exit-code e4b32b3 --
git commit -m "chore: restore reviewed workspace baseline for preview sync"
git switch -c chore/preview-main-sync "$P"
git merge --no-ff local/restore-workspace-base -m "chore: integrate main history into workspace preview"
git merge-base --is-ancestor "$M" HEAD
git diff --exit-code "$P" HEAD --
git rev-parse 'HEAD^{tree}'
```

The rehearsal produced base tree `cdecef79…` and result `39f3422a6b019045320ddbf625b35f514f81088d`, exactly the Preview tree. This proves file preservation; product review determines whether restoration is acceptable. If part of the revert must remain, stop automatic synchronization and reapply those changes as separate reviewed patches. Do not resolve everything wholesale with `ours` or `theirs`.

- [x] Record restored changes, SHAs, and open blockers in `docs/architecture/workspace-merge-readiness.md`. Merge `chore/preview-main-sync` into Preview with **Create a merge commit**; squash or rebase loses the needed ancestry.
- [x] After refreshing refs, require `git merge-base --is-ancestor origin/main "$P"` to exit 0, no #193 conflicts, and review of the full diff against `main`. Integrate and recheck any newer `main` commits. Do not repeat the old revert reversal.

## 2. Establish a green technical baseline

**Owner:** FE. Each item is a separate reviewable change. Reproduce each failure on the synchronized revision, run the stated check after fixing it, and record the result in its PR.

- [x] **CI:** add Preview as a PR base beside `main` and `develop` in `.github/workflows/ci.yml`. Add `lint:styles` and a webpack build beside the standard build. Confirm `quality`, `e2e-critical`, and `a11y-smoke` on the next PR. Until the workflow applies, use `workflow_dispatch` at the exact Preview SHA.
- [ ] Agree separately on `main` branch protection. At audit time, there were no required checks; propose the three CI jobs and review.
- [x] **Strict lint:** remove unused `WorkspaceResultsSummary` in `src/components/requests/RequestsFilters.tsx:7` and unused `locale` extraction in `WorkspaceOverviewMain.tsx:123`. Remove the identity function in `statisticsDecisionDashboard.contract.ts`; pass fixtures directly in `useStatsViewModel.test.tsx`. Guard missing statistics sections in `useStatsQuery.ts` after reproducing request-form failure. Full contract check remains in §3. Remove duplicate CSS selector at `productEntry.css:32`. Acceptance: `npm run lint:strict && npm run lint:styles && npm run typecheck` exits 0.
- [x] **Request cache:** run `npm run test:ci -- workspaceInvalidation.model useWorkspaceActions`. Replace three `workspace-public-overview` expectations with `workspace-public-snapshot` in the relevant tests. Compare `data/queryKeys.ts` with `buildWorkspacePublicSnapshotQuery()` in `orchestration/workspacePublicBranch.model.ts`. Invalidate `workspace-public-summary`, `workspace-requests`, and `workspace-private-overview` after publication; confirm visible data changes without reload. Rerun targeted and full tests.
- [x] **Sign-in → create → publish:** Chromium trace showed an error screen instead of the title field. In `auth-login-create-publish-critical.spec.ts:190`, the `/api/workspace/requests` mock returned flat `items`; reading `response?.list.items` in `workspacePrivateSources.model.ts:214` failed.
- [x] Extract the shared fixture from `workspace-single-window-requests-critical.spec.ts` to `tests/e2e/helpers/workspaceRequests.ts`. Check it with `satisfies WorkspaceRequestsResponseDto`; return `list.items: []` for an empty list and inspect other mocks. Replace obsolete 12 April 2026 date with one after the test clock. Keep one field-visibility assertion. After submit, require `createCalls === 1` and `publishCalls === 1` instead of `>= 0`, and assert the published request appears. Rerun both Chromium tests.
- [ ] Repeat against the real API on staging. With an expired session, verify return through `next` and no duplicate submission.
- [x] **Recheck:** `quality`, `e2e-critical`, `a11y-smoke`, and Vercel passed on `80a9478`. Within `quality`, dependency audit exited 1 under `continue-on-error: true`; its risk is recorded above.

## 3. Align API and environments

**Owners:** BE and FE. This can run alongside FE fixes. Record a compatible version pair and a testable contract.

### MongoDB Atlas recovery and Production check

- [x] Recovery on the original cluster was confirmed: system DNS and two independent resolvers found SRV records again. Backend started on Render without a new code release, settings change, or data write by the implementer. See [Atlas connection troubleshooting](https://www.mongodb.com/docs/atlas/troubleshoot-connection/).
- [x] At 20:12–20:13 UTC, `/health/live` and `/health/ready` returned 200 three times directly and through Vercel. Status was `ok`, MongoDB ready, and Redis connected; uptime rose from 15 to 65 seconds. After an initial empty response, categories returned 36 items, services 228, and reviews overview one. Statistics and public requests returned 200. Guest `/workspace/private` returned 401. At 390 and 1366 px, all five Workspace GET requests completed in Chromium without JavaScript errors.
- [ ] Confirm the expected public request count: `scope=market` returned `list.total=0`. Determine the running Backend revision in Render and investigate temporary DNS record loss in Atlas events. Production sign-in and writes were not tested.
- [x] Independently reproduce startup blocking when Redis fails. [Backend PR #108](https://github.com/RisinaLiliia/Backend-De-ciZhen/pull/108), `935f16c`, is open without auto-merge; [branch CI](https://github.com/RisinaLiliia/Backend-De-ciZhen/actions/runs/52603547881) and [PR CI](https://github.com/RisinaLiliia/Backend-De-ciZhen/actions/runs/52603617119) passed. Local build, lint, types, 310 unit tests, and 84 E2E tests passed. An isolated production build started with Redis unavailable, returned 200 on public routes and 503 on authenticated operations, and returned to `ok` after Redis started without restarting the API. This PR is not required for Atlas DNS recovery.

### Contracts and environments

- [ ] **Reviews:** add `GET /workspace/reviews?range=30d&sort=rating_desc&page=1&limit=2` to `Backend-De-ciZhen/test/workspace.e2e-spec.ts`. Assert `section === 'reviews'`, arrays `summary.items`, `list.items`, `decisionPanel.queue`, pagination fields, and guest/user `composer` permissions. With three reviews and `page=3&limit=2`, expect page 2 with one item, as in `workspace-reviews.service.spec.ts`. Assert an empty array for empty results and validation rejection for `limit=101`.
- [ ] **OpenAPI:** saved `swagger.json` lacks review `page`, `limit`, and response `list`. Regeneration adds them but describes `summary` as an array; DTO and FE expect an object with `items`. Define `WorkspaceReviewsSummaryDto` containing `items: WorkspaceReviewsSummaryItemDto[]` in `workspace-reviews-response.dto.ts`, use it in the `summary` decorator, and check the generated schema after resolving its DTO reference. Regenerate with test variables from `src/config/env.validation.ts`; inspect diff and include DTO, test, and `swagger.json` in a separate Backend PR. A second generation must produce no diff.
- [ ] **Compatibility:** test both FE versions against the target API in staging and record the table below. Check `API_BASE_URL` or `NEXT_PUBLIC_API_BASE`, `NEXT_PUBLIC_PRESENCE_WS_BASE`, allowed origins, and cookie sessions separately for Preview and Production. Disable demo data.

| Scenario | Acceptance criterion |
| --- | --- |
| `/workspace/public`, `/workspace/requests?scope=market`, `/workspace/providers`, `/customers/:id` | Guests see lists, cards, and public data; filters and pagination persist. |
| `/workspace/private`, `/workspace/requests?scope=my` | Guests receive 401; signed-in users see only their own data. Verify refresh, logout, and role changes. |
| `/workspace/statistics` | Guest and personal responses pass `workspaceStatisticsDecisionDashboardSchema`; period and filters affect data and URL. |
| `/workspace/reviews`, `/workspace/actions`, `/workspace/profile`, `/workspace/chat` | Data matches types and server controls permissions. Test empty responses, API outage, and chat reconnection. |
| `/health/live`, `/health/ready` | Check configured MongoDB/Redis readiness, indexes, TTL, cache invalidation, graceful shutdown, consistent errors, request limits, and `x-request-id` in logs. |

- [ ] **API version:** identify the actual API URL in Vercel settings and the SHA/status in API hosting; record without personal data. If incompatible, deploy a backward-compatible API first and repeat smoke tests with current FE. If already compatible, no sync-only redeployment is needed. A documentation fix alone requires no data migration.

## 4. Finish Workspace in project order

**Owners:** FE and product reviewer. PR-00 audit is recorded; PR-01…05 entered via #206, #208, #209, #210, and #211. Update `docs/WORKSPACE_FRONTEND_AUDIT_TEMPLATE.md` statuses while keeping its original date. IDs below are audit stages, not GitHub PR numbers.

Use a new branch from current Preview for each stage. Start with a test of missing behavior, reuse existing components, compare `docs/WORKSPACE_VISUAL_REFERENCE_INDEX.md`, and record results. If behavior already exists, a test and confirmation suffice.

| Stage | Area and files relative to `src/features/workspace/` | Exit criterion |
| --- | --- | --- |
| PR-06 → 07 | `shared/index.ts`, `shared/workspaceSurfaceShell.ts`, `shared/WorkspaceOverlaySurface.tsx` | Unified Card, Skeleton, EmptyState, ErrorState, Modal, Drawer, DetailHeader; keyboard, Escape, and focus-return tests. |
| PR-08 → 09 | `shell/WorkspaceShell.tsx`, `shell/WorkspacePageLayout.tsx`, `shared/WorkspaceUnifiedRail.tsx`, `shared/workspaceUnifiedRail.model.ts` | 232/72 px side rail, collapsing 320 px right rail that frees width, 64 px indicator; focus mode and saved preferences checked. |
| PR-10 → 13 | `overview/WorkspaceOverviewMain.tsx`, `requests/`, `overlays/`, `providers/` | Dashboard → list → detail → back preserves context. My Work, publishing, offers, and provider profiles work on mobile and desktop. |
| PR-14 | `stats/StatisticsSections.tsx`, `stats/statisticsDecisionDashboard.schema.ts` | Seven summaries and details share filters and server metrics; empty, partial, and error responses checked. |
| PR-15 | `orchestration/sections/workspaceSectionAdapters.tsx`, its test, `actions/` | Actions URL is recognized but currently renders `WorkspaceProfileSection` and `WorkspaceProfileRail`. A separate Actions section and rail use an agreed contract. Compare available actions with `ACTIONS_GROWTH_CENTER_SPECIFICATION.md`; coordinate missing operations with BE. |
| PR-16 → 17 | `profile/WorkspaceProfileSection.tsx`, `profile/onboarding/` | Profile management overview is distinct from initial onboarding. Save and cancel in editors work for customer and provider. |
| PR-18 → 20 | `chat/`, `reviews/`, `profile/WorkspaceSettingsPage.tsx`, `help/`, privacy and cookie pages | Check dialogs, counters, reviews, settings, link access, consent, and the legal-text review required by the specification. |
| PR-21 → 22 | `navigation/workspaceRouteCompatibility.ts`, `shell/useWorkspaceShellLegacyRouting.tsx`, FE-root `docs/audit/` | Remove only unused paths; document the consumer and removal condition for others. Align QA matrix, specifications, and behavior. |

- [ ] Accept PR-06…09 before migrating sections.
- [ ] Accept PR-10…17 in §10.2.1 order, including distinct `section=actions` and `section=profile` screens. URL normalization alone does not prove this.
- [ ] Close PR-18…22 and check §10.10. If scope differs from approved strategy, keep Preview for further work and reconsider the release decision.

## 5. Prepare candidate and decide on merge

**Owners:** release lead with QA and BE. Freeze new Preview features after accepting functional scope. Target `release/workspace-final-readiness` into Preview.

- [ ] Align `package.json`, `package-lock.json`, and `CHANGELOG.md` to planned 0.4.0 (currently 0.3.2) with `npm version 0.4.0 --no-git-tag-version`; inspect diff. Add the documented `.env.local.example` with safe values and `!.env.local.example` exception after `.env*` in `.gitignore`.
- [ ] Run the following in clean environments at final commits from each repository root. Save exit codes and report links. Existing workflows allow audit failure, so inspect its result separately.

**FE:** set staging environment values without putting real secrets in public variables.

```bash
npm ci
npm run release:check
npm run build
npx playwright install chromium
npm run test:e2e:critical
npm run test:e2e:a11y
npm run security:audit
```

**BE:** use a test MongoDB. `lint:check` does not modify source files.

```bash
npm ci
npm run lint:check
npm run typecheck
npm test -- --runInBand
npm run build
npm run test:e2e
npm run security:audit
```

- [ ] Complete `docs/audit/workspace-responsive-qa-matrix.md`, which still has `Pending visual QA`. Check 375, 425, 768, 1024, 1280, and 1440 px; light/dark themes, keyboard, guest, customer, and provider. Record browser, size, screenshot links, and defects.
- [ ] Exercise `/` → sign-in → `/workspace`, requests/offers, profile, providers, reviews, statistics, Actions, and chat. Check legacy `/requests/<id>?offer=1`, `/chat`, `section=orders`, and `section=statistics`. Verify data and context, no redirect loop, duplicate navigation, horizontal scroll, covered buttons, or lost focus. Check loading, empty, error, and forbidden states.
- [ ] Attach an acceptance register to #193 with FE/BE SHA, staging URL, command or scenario, browser and width, result, evidence link, and owner per check. Include separate entries for #177/#178 restoration approval, feature acceptance, API compatibility with old FE, and rollback rehearsal.
- [ ] Check Vercel Production Branch, automatic deployment, build command, and domain assignment. Verify the actual production build, retain a known working deployment/configuration and confirm restoration. Capture comparable baseline 5xx, client errors, latency, sign-in success, and publication success.
- [ ] Run `gh pr view 193 --json baseRefName,headRefOid,mergeable,mergeStateStatus,reviewDecision` and `gh pr checks 193`. Require `main` base, reviewed SHA, no conflicts, and successful `quality`, `e2e-critical`, `a11y-smoke`. Confirm independent review of full diff and DoD. Recheck affected flows if either SHA changes.

**Release is permitted** when mandatory checks, a ready API, agreed scope, and rollback path are evidenced. Keep #193 open if a critical defect, unknown API state, or missing readiness evidence remains.

## 6. Release and monitor

1. **Before merge:** assign Vercel, API, and rollback decision owners. Confirm release window and no competing deployment. If a new API is needed, await successful §3 compatibility checks.
2. **Merge:** merge approved #193 into `main` with a merge commit. Verify first parent, resulting SHA, and tree equality with reviewed candidate. Monitor push CI. If auto-deployment is enabled, Merge starts the rollout.
3. **Vercel:** match new Production deployment to merge SHA and domain. For manual promotion, use only a reviewed build with correct production variables. Do not start a duplicate deployment if automatic rollout has begun.
4. **Immediately after switch:** check readiness, home, sign-in and refresh, Workspace, requests, reviews, statistics, chat, profile, and consent. Use only an authorized synthetic write scenario with isolated data; do not publish a fake request in the real marketplace.
5. **Observe:** suggested checkpoints are immediately, after 15 and 60 minutes, and after one day. Compare 5xx, JS errors, API latency, sign-in, and publication with baseline. Explicitly record manual scenarios when traffic is low. After stabilization, tag verified SHA `v0.4.0-production` and record both deployment IDs and final checks.

### Rollback

- [ ] Stop promotion for reproducible sign-in, creation, or publication failure, permission error, incompatible API response, unavailable key route, or sustained error increase against baseline. Restrict affected writes first if data is at risk.
- [ ] For an FE cause, restore the domain to the previous confirmed Vercel Production deployment; check domain, sign-in, requests, chat, and logs. A tag alone does not prove the artifact remains available.
- [ ] For an API cause, check old FE compatibility with current API. Roll back API only if compatible with current data schema and both clients; otherwise keep a compatible version and fix forward. Never automatically roll back data.
- [ ] Align Git with restored Production. Branch from fresh `main` and inspect merge parents via `git show -s --format=%P <merge-sha>`. If first parent is prior `main`, prepare `git revert -m 1 <merge-sha>` through a reviewable PR. Prevent automatic redeployment of the faulty build and account for the revert before another release.
- [ ] Record time, affected flows, SHA, deployment ID, anonymized request IDs, and repeat-smoke result. Add a regression test before retrying.

## 7. Development after release

| Priority | Next change | Completion condition |
| --- | --- | --- |
| First day | Review errors and sign-in → create → publish funnel, especially mobile. | Critical regressions fixed or rollback completed; each hotfix from current `main` is brought back to integration branch. |
| First cycle | Add FE/BE contract tests for requests, reviews, statistics; verify `swagger.json` regeneration in Backend CI with test environment. | Changes to `list.items`, `summary.items`, or required fields fail before deployment. |
| Second cycle | Add Playwright visual checks for Product Entry, Workspace, requests, and profile at primary widths; inspect time and network costs from release data. | Review shows UI changes and measured departure from baseline. |
| Later | Choose the next improvement from product data; inspect legacy URL usage and remove adapters only when safe. | One hypothesis, measurable result, legacy-link test, and separate PR per change. |

After release, branch next integration line from verified `main`. Carry CI rules forward, sync regularly, and check divergence from that branch with `git rev-list --left-right --count origin/main...HEAD`. Do not add new features to an already released candidate.
