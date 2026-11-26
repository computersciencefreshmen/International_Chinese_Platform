# Platform Operations Upgrade Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use executing-plans to implement this plan task-by-task.

**Goal:** Deliver a production-safe operations release with real R2 course covers, correct appointment pagination and concurrency, bilingual responsive teacher/admin workflows, and fail-closed Vercel Preview routing.

**Architecture:** Keep the existing Vercel → Railway Fastify → PostgreSQL/R2 topology. Add backward-compatible file references and PostgreSQL exclusion constraints, reuse the secure upload-intent pipeline, modularize operations i18n, and generate Vercel routing per deployment environment.

**Tech Stack:** Vue 3, Vue Router, vue-i18n, Vite, Fastify 5, PostgreSQL 15+, Cloudflare R2/S3 SDK, Vercel programmatic configuration, Node test runner, Vitest, Playwright, axe.

---

### Task 1: Production configuration must fail closed

**Files:**

- Create: `vercel.mjs`
- Create: `api/preview-api-disabled.js`
- Create: `test/vercel-config.test.js`
- Modify: `package.json`
- Modify: `.github/workflows/ci.yml`
- Delete: `vercel.json`

**Steps:**

1. Write tests that import the config under production and preview environments. Assert Production requires `PRODUCTION_BACKEND_API_ORIGIN`; Preview without `PREVIEW_BACKEND_API_ORIGIN` routes `/api/v1/*` only to the disabled function; no Preview rule contains the production origin.
2. Run the test and verify it fails because the programmatic config does not exist.
3. Implement `vercel.mjs` with explicit origin parsing, deployment-specific rewrites, security headers and cache headers. Implement a method-agnostic 503 JSON function with code `PREVIEW_API_DISABLED`.
4. Add the config test to Vitest/Node checks, add `pnpm audit --prod --audit-level=high` to CI, and make cross-role E2E depend on Validate.
5. Run config tests, lint, format and build. Commit as `chore(deploy): isolate preview and harden edge headers`.

### Task 2: Bind secure R2 files to courses

**Files:**

- Create: `server/db/migrations/003_course_cover_files.sql`
- Modify: `server/db/database.js`
- Modify: `server/routes/courses.js`
- Modify: `server/routes/files.js`
- Modify: `server/test/course-workflow.test.js`
- Modify: `server/test/files.test.js`

**Steps:**

1. Add failing API tests for owner cover attach, foreign/non-cover rejection, arbitrary external URL rejection, public same-origin content URL, pending/published immutability, and referenced-file delete protection.
2. Run the two targeted test files against isolated PostgreSQL schemas and verify the new assertions fail.
3. Add nullable `cover_file_id` with `ON DELETE RESTRICT` and an index. Register migration ID.
4. Replace write-time `coverUrl` with `coverFileId`; inside create/update transactions select the file `FOR UPDATE` and validate owner/category. Preserve legacy `cover_url` only as response fallback.
5. Map referenced delete to HTTP 409. Run targeted tests, all API tests, migration idempotency and diff checks.
6. Commit as `feat(courses): bind verified R2 cover files`.

### Task 3: Make appointment reads and acceptance correct at scale

**Files:**

- Create: `server/db/migrations/004_appointment_overlap_guards.sql`
- Modify: `server/db/database.js`
- Modify: `server/routes/appointments.js`
- Modify: `server/test/appointment-workflow.test.js`

**Steps:**

1. Add failing tests for server-side search beyond 100 rows and `Promise.all` acceptance of overlapping teacher/student appointments.
2. Verify the current code either hides row 101 in the intended query or allows both concurrent acceptances.
3. Add `btree_gist` and accepted-only teacher/student `tstzrange(..., '[)')` exclusion constraints. Keep the migration additive and fail if inconsistent production data already exists.
4. Extend list query schema and SQL with escaped case-insensitive search across topic, participant names, course title, room code and appointment ID.
5. Map PostgreSQL `23P01`/`23505` to the existing recoverable 409 response. Run concurrent tests repeatedly and then all API tests.
6. Commit as `fix(appointments): enforce complete and conflict-safe operations`.

### Task 4: Connect the teacher course studio to R2

**Files:**

- Create: `src/components/course/CourseCoverUploader.vue`
- Create: `src/i18n/locales/teacher.en.json`
- Create: `src/i18n/locales/teacher.zh.json`
- Modify: `src/i18n/index.js`
- Modify: `src/i18n/catalog.test.js`
- Modify: `src/views/teacher/UploadCoursesPage/UploadCoursesPage.vue`
- Modify: `src/views/teacher/OnlineCoursesPage/OnlineCoursesPage.vue`
- Modify: `src/views/teacher/CourseDetailsPage/CourseDetailsPage.vue`
- Add tests under: `src/components/course/*.test.js`

**Steps:**

1. Write component tests for success payload, upload failure, orphan cleanup and replacement preserving the old cover on failure.
2. Build a keyboard-accessible uploader that matches the server's 8 MiB JPEG/PNG/WebP policy and reports progress/retry/remove states.
3. Create course only after a selected cover completes; include `coverFileId`; clean an uploaded orphan if course creation fails; retain course and cover if review submission fails.
4. Replace manual cover URL editing in draft/rejected course details with the shared uploader; do not touch assignment editor internals.
5. Modularize teacher translations and update catalogue parity tests.
6. Run targeted Vitest, Vue compile, lint, format and production build. Commit as `feat(teacher): publish real course covers`.

### Task 5: Upgrade teacher operations UX

**Files:**

- Modify: `src/views/teacher/teacherHomePage/teacherHomePage.vue`
- Modify: `src/views/teacher/TeachingDockingPage/teachingDockingPage.vue`
- Modify: `src/views/teacher/OnlineCoursesPage/OnlineCoursesPage.vue`
- Modify: `src/views/teacher/UploadCoursesPage/UploadCoursesPage.vue`
- Modify: `src/components/account/ProfileForm.vue`
- Modify: `src/components/account/NotificationCenter.vue`
- Modify: `src/api/platform.js`
- Modify: `src/i18n/locales/teacher.en.json`
- Modify: `src/i18n/locales/teacher.zh.json`

**Steps:**

1. Add URL-backed appointment filters and server pagination; replace 100-row local derivation.
2. Split teacher-home appointment and course loading into independent resource states.
3. Translate system UI and format dates/numbers with the active locale. User-generated content remains unchanged.
4. Show teacher verification state before submission; allow draft save, disable misleading submit, and link to profile/review status.
5. Remove legacy `mt-36`; add 390/768px card layouts and 44px controls.
6. Run teacher Playwright scenarios and responsive/axe checks. Commit as `feat(teacher): deliver bilingual operations workspace`.

### Task 6: Upgrade administrator operations UX

**Files:**

- Create: `src/i18n/locales/administrator.en.json`
- Create: `src/i18n/locales/administrator.zh.json`
- Modify: `src/i18n/index.js`
- Modify: `src/views/administrator/courseDocking/courseDocking.vue`
- Modify: `src/views/administrator/auditCenter/auditCenter.vue`
- Modify: `src/views/administrator/auditCenter/teacherVerificationPanel.vue`
- Modify: `src/views/administrator/dataCenter/dataCenter.vue`
- Modify: `src/views/administrator/personalCenter/personalCenter.vue`
- Modify: `src/components/account/NotificationCenter.vue`

**Steps:**

1. Replace local pseudo-pagination with API page/search/status query state synchronized to the URL.
2. Translate all system labels/actions/status/error/date text in the scoped admin workflows.
3. Reuse account URL tabs, remove duplicate logout and old fixed sidebar state.
4. Map page colors and spacing to global tokens; convert wide tables to accessible cards below 768px without clipping content.
5. Preserve existing review transactions and APIs; do not rewrite business logic.
6. Run administrator browser, keyboard, axe and responsive tests. Commit as `feat(admin): modernize bilingual operations console`.

### Task 7: Cross-role acceptance and release

**Files:**

- Create: `e2e/playwright/teacher-admin-operations.spec.js`
- Modify: `e2e/test_workflows.py`
- Modify: `docs/operations.md`
- Modify: `README.md`
- Modify: `README.en.md`

**Steps:**

1. Add browser coverage for teacher cover upload → course submit → administrator approve → anonymous public display, plus the 101st appointment search case.
2. Add English leakage checks, 390/768/1440 no-clipping checks, keyboard flow and axe serious/critical gate.
3. Run `pnpm format:check`, `pnpm lint:check`, unit tests, all API tests, public and operations Playwright, Python cross-role E2E, production build and production audit.
4. Configure Vercel Production `PRODUCTION_BACKEND_API_ORIGIN` before pushing; leave Preview API disabled until isolated Railway/PostgreSQL/R2 staging exists.
5. Commit docs/tests, push branch, open PR, wait for all checks, verify Preview returns `PREVIEW_API_DISABLED`, then merge.
6. Verify Railway migration/readiness first (`database=up`, `storage=up`), then Vercel Production, security/cache headers, R2 cover, registration mail, WebSocket ticket and cross-role smoke.

## Release boundaries

This plan intentionally does not add teacher availability slots, credential documents, course video/material authorization, payment, TURN, multi-instance realtime, or a full split of the 2667-line course editor. Each requires its own data lifecycle and rollback plan.
