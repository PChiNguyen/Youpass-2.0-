# YouPass 2.0 — Pre-Feature MVP Hardening & Baseline Fix Plan

> **Purpose:** Complete all stop-ship security, database, contract, and essential website UX fixes **before** building new MVP skills (Listening, Writing, Speaking).
> **Workflow Rule (`AI_RULES.md`):** Execute **1 Turn per prompt**, keep edits focused (1–3 files per turn where possible), run `.\verify.ps1` after every turn, and **never** use `any`, `# type: ignore`, `# noqa`, or weakened test assertions.

---

## Locked Product & Architecture Decisions
1. **Grading & Review Policy (Option B):** Unauthenticated guests **cannot** grade or view answer keys. Removing `"Check Locally"` (`buildGuestSubmission`) means students must sign in or register to submit and see `correct_answer`—while `localStorage` drafts keep their in-progress answers safe across `/login?next=...` redirects.
2. **Database Source of Truth:** `alembic` is the sole schema manager (`Base.metadata.create_all` must stay deleted from `backend/main.py`).
3. **Scope Discipline:** Do **not** build Listening/Writing/Speaking or Phase C tech-debt cleanups until Part 1 & Part 2 below are green.

---

## Manual Pre-Flight Steps (Developer Action Required Outside Code)
- [ ] **Rotate exposed Gemini API key:** Revoke the `GEMINI_API_KEY` previously committed in `backend/.env.test` inside Google AI Studio and place the new key in local `backend/.env` (never commit `.env`).
- [ ] **Set required local/hosting env vars (`backend/.env` & Render):**
  - `SECRET_KEY` (min 16 chars, e.g. `python -c "import secrets; print(secrets.token_hex(32))"`)
  - `GOOGLE_CLIENT_ID` (must match `NEXT_PUBLIC_GOOGLE_CLIENT_ID` in `frontend/.env.local`)
  - `BACKEND_CORS_ORIGINS` (e.g. `["http://localhost:3000"]` locally; production frontend URL in hosting)
- [ ] **Sync Neon PostgreSQL with Alembic:**
  - Run `cd backend && alembic current`.
  - If empty (because `create_all` created tables earlier without `alembic_version`), run `alembic stamp 6e2f2b236751` first, then `alembic upgrade head` once Turn 3's migration exists.
  - Promote your own account to admin via SQL: `UPDATE users SET role = 'admin' WHERE email = 'your@email.com';`.

---

## Part 1 — Verify / Finish Already-Planned Security & DB Baseline (Turns 1–4A)
*Before starting Part 2, inspect the current workspace and apply any of Turns 1–4A not yet present in git:*

- **Turn 1 (Secrets & Async AI Error Fix):**
  - `backend/.env.test`: Replace real `GEMINI_API_KEY` with a dummy string; add dummy `SECRET_KEY` (>= 16 chars) for `TESTING=1` CI runs.
  - `backend/core/config.py`: Require `SECRET_KEY` (`Field(min_length=16)`, remove `"Frieren so cute"` default), add `GOOGLE_CLIENT_ID: str = ""`, set `PROJECT_NAME = "YouPass 2.0"`, change `BACKEND_CORS_ORIGINS: list[str] = ["http://localhost:3000"]`.
  - `backend/core/exception_handlers.py`: Remove synchronous `_get_ai_suggestion` / `AIService` calls from all error handlers; return `{"detail": exc.message}` (matches `frontend/lib/api/client.ts` `errorData?.detail`).
- **Turn 2 (Startup Migrations, Prod CORS & DB-Aware Health):**
  - `backend/main.py`: Remove `Base.metadata.create_all(bind=engine)`, use `settings.BACKEND_CORS_ORIGINS` in `CORSMiddleware`, make `GET /health` run `SELECT 1` (return `503` on `SQLAlchemyError`).
  - `backend/start.sh`: Replace `python -c "import main..."` with `alembic upgrade head`; start Celery only if `REDIS_URL` is non-empty.
- **Turn 3 (`User.role`, `submissions` Indexes & `require_admin`):**
  - `backend/db/models/user.py`: Add `role: Mapped[str]` (`String(20)`, default `"student"`, `server_default="student"`).
  - `backend/db/models/submission.py`: Index `test_id`, add composite `Index("ix_submissions_user_id_submitted_at", "user_id", "submitted_at")`, normalize `submitted_at` default to `UTC`.
  - `backend/alembic/versions/`: Add migration (`down_revision="6e2f2b236751"`) creating `users.role`, `ix_submissions_test_id`, and `ix_submissions_user_id_submitted_at`.
  - `backend/api/deps.py`: Guard `uuid.UUID(...)` with `ValueError` in `get_current_user`; add `require_admin` (`403` if `current_user.role != "admin"`).
- **Turn 4A (Submission IDOR & Admin Test Gating):**
  - `backend/services/submission_service.py` + `backend/api/submission_api.py`: Enforce `submission.user_id == current_user.id` (`get_submission_for_user`, `delete_submission_for_user`, returning `404` on mismatch); reject `create_submission` on unpublished tests (`not test.is_published`).
  - `backend/services/test_service.py` + `backend/api/test_api.py`: Protect `POST`, `PATCH`, `DELETE` with `Depends(require_admin)`; enforce `published_only=True` on public `GET /api/tests/{test_id}`.
  - `backend/tests/{conftest.py,test_api/test_submission_api.py,test_api/test_test_api.py,test_api/test_critical_flow.py}`: Add `mock_admin`/`admin_token` fixtures and negative tests for IDOR (`404`), student test mutations (`403`), and unpublished tests (`404`).

---

## Part 2 — Remaining MVP Fixes (Execute Sequentially)

### Turn 4B — OAuth & Input Validation Hardening
- **Target Files:** `backend/api/auth.py`, `backend/schemas/user_schemas.py`, `backend/services/user_service.py`, `backend/tests/test_api/test_auth.py`, `backend/tests/test_services/test_user_service.py`
- **Tasks:**
  1. In `backend/api/auth.py` (`google_login`):
     - Require `settings.GOOGLE_CLIENT_ID` to be configured (return `503` or `500` cleanly if unconfigured instead of silently skipping checks).
     - Verify `aud == settings.GOOGLE_CLIENT_ID` and `email_verified in (True, "true")` on the Google token payload (or use `google.oauth2.id_token.verify_oauth2_token` already available via `google-auth` in `requirements.txt`).
     - Stop catching broad `Exception` into `401 detail=str(e)` (only handle expected verification/HTTP errors with generic messages).
     - Remove unused `response.set_cookie(key="access_token", ..., secure=False)` from `login` and `google_login` (`deps.py` uses `Bearer` headers and `useAuthStore.ts` uses `localStorage`).
  2. In `backend/schemas/user_schemas.py`:
     - Enforce `password: str = Field(min_length=8, max_length=128)` on `UserRegister` and optional `Field(min_length=8, max_length=128)` on `UserUpdate`.
     - Add `Field(default=None, ge=0.0, le=9.0)` bounds on `target_overall`, `target_reading`, `target_listening`, `target_writing`, `target_speaking`.
     - Remove `email` from `UserUpdate` (prevent unverified email takeover via `PATCH /api/auth/me`).
  3. In `backend/services/user_service.py` & `backend/tests/test_services/test_user_service.py`:
     - Remove dead duplicate `register_user` (or unify with `create_user`) and fix `test_user_service.py` passing `UserCreate` into `create_user(user_info: UserRegister)`.
  4. In `backend/tests/test_api/test_auth.py`:
     - Update `test_google_login_success` to assert `"access_token" in response.json()` (not `response.cookies`) and include valid `aud`/`email_verified` in mock response.
     - Add negative tests: wrong `aud` -> `401`, unverified email -> `401`, short password on `/register` -> `422`.
- **Verify:** `.\verify.ps1`

---

### Turn 5A — Backend: Strip `correct_answer` From Public Tests & Return Review Data on Submissions
- **Target Files:** `backend/schemas/test_content_schemas.py`, `backend/schemas/test_schemas.py`, `backend/api/test_api.py`, `backend/schemas/submission_schemas.py`, `backend/services/submission_service.py`, `backend/api/submission_api.py`, `backend/tests/test_api/test_critical_flow.py`
- **Tasks:**
  1. Create a public question/content/test schema (`TestQuestionPublicSchema` without `correct_answer`, `TestContentPublicSchema`, `TestPublicResponse`) in `test_content_schemas.py` / `test_schemas.py`, and use `response_model=TestPublicResponse` on `GET /api/tests/{test_id}` (`test_api.py`). Keep `TestResponse` (with `correct_answer`) on admin routes only.
  2. Add `SubmissionReviewItem` (`question_id`, `question_number`, `question_type`, `prompt`, `user_answer`, `correct_answer`, `is_correct`) and `SubmissionDetailResponse(SubmissionResponse)` with `review_items: list[SubmissionReviewItem]` in `submission_schemas.py`.
  3. Populate `review_items` in `SubmissionService` for `POST /api/submissions/` and `GET /api/submissions/{submission_id}` (reuse `GradingService._normalize_answer` via a clean public method `GradingService.is_correct(...)` so `submission_service.py` stops calling private `_normalize_answer`). Keep `GET /api/submissions/me` returning lean `SubmissionResponse` without `review_items`.
  4. Add payload sanity cap on `SubmissionCreate.user_answers` (e.g., reject >200 keys or oversized values cleanly).
  5. Update `test_critical_flow.py` & `test_test_api.py` to assert `"correct_answer" not in detail_res.json()["content"]["questions"][0]` and verify `review_items` in submission responses.
- **Verify:** `.\verify.ps1`

---

### Turn 5B — Frontend: Option B Submission Flow & Fix `list[str]` Review Crash
- **Target Files:** `frontend/types/test.ts`, `frontend/types/submission.ts`, `frontend/features/practice/utils/reading.ts`, `frontend/features/practice/hooks/useTestSubmission.ts`, `frontend/features/practice/components/SubmitConfirmModal.tsx`, `frontend/features/practice/components/SubmissionResultView.tsx`, `frontend/features/practice/components/AnswerReviewList.tsx`
- **Tasks:**
  1. Update `TestQuestion` (`frontend/types/test.ts`) to remove reliance on `correct_answer` during test taking (or type `correct_answer?: string | string[] | null` if shared), and add `SubmissionReviewItem` + `SubmissionDetailItem` (`review_items: SubmissionReviewItem[]`) to `frontend/types/submission.ts`.
  2. Remove `buildGuestSubmission`, `normalizeAnswer`, and `isAnswerCorrect` from `frontend/features/practice/utils/reading.ts` (keep only draft helpers + `normalizeTestPassages`).
  3. Update `useTestSubmission.ts` and `SubmitConfirmModal.tsx` for **Option B**:
     - Remove `handleGuestCheck`, `isGuestResult`, and the `"Check Locally"` button.
     - When `!isAuthenticated`, prompt the student to sign in or register, linking to `/login?next=/practice/reading/${test.id}` (answers stay preserved in `localStorage` draft!).
  4. Update `SubmissionResultView.tsx` and `AnswerReviewList.tsx` to render directly from `submission.review_items` returned by `POST /api/submissions/` (safely formatting `string | string[]` so `.trim()` can never throw on `multiple_choice_many` arrays).
- **Verify:** `cd frontend && npm run verify`

---

### Turn 6A — Rate Limiting & Dashboard Query Optimization
- **Target Files:** `backend/core/rate_limiter.py`, `backend/api/auth.py`, `backend/api/submission_api.py`, `backend/repo/submission_repo.py`, `backend/services/submission_service.py`
- **Tasks:**
  1. Harden `RateLimiter` (`backend/core/rate_limiter.py`):
     - Read client IP from `X-Forwarded-For` (first IP) falling back to `request.client.host`.
     - Replace Vietnamese print/error text with clean English `"Too many requests. Please retry in {ttl} seconds."`.
     - Bypass cleanly (`return`) when `os.getenv("TESTING") == "1"` or when Redis raises `redis.RedisError` (log warning, fail open so local dev without Redis and CI never crash with 500).
     - Attach `Depends(RateLimiter(...))` to `/api/auth/login`, `/api/auth/register`, `/api/auth/google-login`, and `POST /api/submissions/`.
  2. Fix heavy duplicated `Test.content` JSONB reads in `SubmissionRepo` & `SubmissionService.get_dashboard_data`:
     - Stop fetching up to 200 duplicated full `Test.content` blobs in `get_by_user_id_with_test`.
     - Fetch lightweight submission + test metadata (`id`, `test_id`, `test.title`, `test.skill_type`, `test.category`, `raw_score`, `achieved_band`, `submitted_at`, `user_answers`) or query distinct latest Reading/Listening `test_id`s once via `TestRepo` to compute `errors` and `question_count` without transferring 200× passage paragraphs over Postgres.
- **Verify:** `.\verify.ps1`

---

### Turn 6B — Server-Side Catalog Completion Filter & Expired-Token Cleanup
- **Target Files:** `backend/api/submission_api.py`, `backend/services/submission_service.py`, `backend/repo/submission_repo.py`, `frontend/features/skills/api.ts`, `frontend/features/skills/hooks/useSkillCatalog.ts`
- **Tasks:**
  1. Add a lightweight `GET /api/submissions/me/best-scores` endpoint (SQL `GROUP BY test_id` returning `dict[UUID, { best_band, best_raw_score }]`) or server-side `completion_status` filtering so catalog badges don't break past 100 submissions.
  2. Update `useSkillCatalog.ts`:
     - Replace `getMySubmissions(token)` (`skip=0&limit=100`) with the lightweight summary endpoint.
     - Remove the `limit: 100` client-side cap for `completed` / `uncompleted` tabs (or filter against backend pagination).
     - Handle `ApiError` `401` by calling `logout()` instead of `.catch(() => {})` so `Navbar.tsx` does not falsely show `"Student Active"` when expired.
- **Verify:** `.\verify.ps1`

---

### Turn 7A — Build `/register` & Clean Up Login Redirects
- **Target Files:** `frontend/features/auth/api.ts`, `frontend/features/auth/hooks/useLoginAuth.ts`, `frontend/features/auth/components/LoginForm.tsx`, `frontend/features/auth/components/RegisterForm.tsx` (new), `frontend/app/register/page.tsx` (new)
- **Tasks:**
  1. Add `registerWithEmail` (`POST /api/auth/register`) in `frontend/features/auth/api.ts`.
  2. Create `RegisterForm.tsx` + thin `app/register/page.tsx` (matching `LoginView` aesthetic; auto-login or redirect cleanly after registration; respect `?next=` query param).
  3. Update `useLoginAuth.ts` to read `?next=` via `useSearchParams()` (wrapped in `<Suspense>` in `LoginView`/`app/login/page.tsx` for Next.js 16 `cacheComponents: true`!), redirect safely to local relative paths (`next.startsWith('/') && !next.startsWith('//')`), and remove the non-functional `rememberMe` checkbox + dead `#` `"Forgot password?"` link in `LoginForm.tsx`.
- **Verify:** `cd frontend && npm run verify`

---

### Turn 7B — Mobile Navbar, App Router Error/404 Boundaries & Draft Write Throttle
- **Target Files:** `frontend/components/Navbar.tsx`, `frontend/app/error.tsx` (new), `frontend/app/not-found.tsx` (new), `frontend/features/practice/hooks/useReadingPractice.ts`, `frontend/features/practice/components/ReadingSplitWorkspace.tsx`
- **Tasks:**
  1. Add a responsive mobile menu drawer (`md:hidden`) in `Navbar.tsx` exposing `Home`, `4 Skills Practice`, and `Dashboard` on mobile viewports, and point `"Get Started"` to `/register` when logged out.
  2. Add clean `frontend/app/error.tsx` (with Retry button) and `frontend/app/not-found.tsx` (with link back to `/` and `/skills/reading`).
  3. In `useReadingPractice.ts`, stop writing `localStorage.setItem` every 1 second due to `elapsedSeconds` dependency (save immediately on `answers` / `notesText` / `activePassageIndex` change, and throttle timer persistence to every 10–15s or `beforeunload`).
  4. Verify `ReadingSplitWorkspace.tsx` scrolls cleanly on `< lg` mobile screens (`min-h-0` / `overflow-y-auto`).
- **Verify:** `cd frontend && npm run verify`

---

### Turn 7C — Fix Playwright E2E Suite & Remove Committed Failure Artifacts
- **Target Files:** `frontend/playwright.config.ts`, `frontend/e2e/reading-flow.spec.ts`, `frontend/.gitignore`, delete `frontend/test-results/`
- **Tasks:**
  1. Configure `webServer` in `playwright.config.ts` (starting Next.js dev/prod server on port 3000) so `npm run test:e2e` does not fail with `ERR_CONNECTION_REFUSED`.
  2. Update `e2e/reading-flow.spec.ts` for **Option B**: sign in / register a test user (or reuse seeded test account), take `Bees on guard` and the 40-question Full Test, click `Submit & Grade`, assert `Answer Key & Review` + score + `/dashboard` history persistence.
  3. Delete `frontend/test-results/` from git and add `/test-results` + `/playwright-report` to `frontend/.gitignore`.
- **Verify:** `.\verify.ps1` + run `cd frontend && npm run test:e2e` against running FastAPI + seeded DB.

---

### Turn 8 — Just-In-Time Prep Right Before Building Listening (Milestone 3)
- **Target Files:** `frontend/features/practice/components/PracticeHeader.tsx`, `frontend/features/practice/components/SubmissionResultView.tsx`, `frontend/features/skills/components/ReadingCatalog.tsx`, `backend/data/tests/`
- **Tasks:**
  1. Parameterize `PracticeHeader.tsx` and `SubmissionResultView.tsx` with `skillType` (`backHref="/skills/${test.skill_type}"`) instead of hardcoding `/skills/reading`.
  2. Rename/generalize `ReadingCatalog.tsx` -> `SkillCatalog.tsx` accepting `skillType` + `categories` props.
  3. Move `backend/data/tests/reading/booking-a-hotel-room.json` to `backend/data/tests/listening/booking-a-hotel-room.json`.

---

## Part 3 — Explicitly Deferred Until After MVP (Do NOT Touch Now)
- Deleting unused `backend/core/{cache_decorator,lock_decorator}.py` or `backend/workers/tasks.py` stubs (revisit when wiring Milestone 4 Celery/AI).
- Refactoring `docker-compose.yml`, `backend/Makefile` (`create-skill`, `start-redis`), or splitting `backend/requirements.txt` into runtime vs. dev.
- Moving `backend/create_user.py` / `backend/check_models.py` into `scripts/`.
- Splitting shared `saveError` in `DashboardView.tsx` or adding `"clear exam date"` toggle in `ExamScheduleCard.tsx`.
- Syncing `ARCHITECTURE.md`, `ROADMAP.md`, and `youpass_2_0_readme.md` (update once all turns above land).

---

## Definition of Done Before Starting New Skills
1. `.\verify.ps1` passes (`ruff`, `mypy`, `pytest`, `tsc`, `eslint`, `next build`).
2. `cd backend && alembic upgrade head` runs cleanly against Neon with zero `create_all` calls.
3. Unauthenticated `GET /api/tests/{id}` returns zero `correct_answer` fields; student `POST/PATCH/DELETE /api/tests/*` returns `403`; cross-user `GET/DELETE /api/submissions/{id}` returns `404`.
4. `cd frontend && npm run test:e2e` passes end-to-end with real login, test submission, review screen, and dashboard history.