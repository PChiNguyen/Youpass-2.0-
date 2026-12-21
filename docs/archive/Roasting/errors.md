## Section 1: Executive Scorecard & Verdict

| Dimension | Score | 1-Line Justification |
| :--- | :---: | :--- |
| **1. Architecture & Separation of Concerns** | **7.5 / 10** | Clean `api -> services -> repo` and `features/{api,hooks,components}` boundaries, undermined by `core -> services` coupling in `exception_handlers.py` and `main.py` DDL side effects. |
| **2. Security & Access Control** | **2.0 / 10** | Submission IDOR, zero RBAC on test mutations, public `correct_answer` leak, unverified Google OAuth `aud`, committed `GEMINI_API_KEY`, weak default `SECRET_KEY`, and zero rate limits. |
| **3. Database Modeling, Integrity & Migrations** | **5.5 / 10** | Solid SQLAlchemy 2.0 models and `tests` indexes, offset by `create_all` bypassing Alembic, unindexed `submissions` FKs/timestamps, and dual DB URL env confusion. |
| **4. Scalability & "One-Way Door" Risks** | **4.5 / 10** | Paginated catalog summaries are great, but 404-triggered sync Gemini calls freeze the event loop and dashboard history fetches up to 200 full `Test.content` JSONB blobs. |
| **5. Frontend Reliability & Website MVP UX** | **6.0 / 10** | Strong Reading split-pane, localStorage draft recovery, and 4 UI states on main pages, dragged down by missing mobile nav, missing `error.tsx`/`not-found.tsx`, 404 `/register`, and dead `rememberMe`. |
| **6. AI Integration & Reliability** | **3.0 / 10** | `AIService` enforces structured Gemini JSON output with model fallback, but running it synchronously inside HTTP error handlers with no timeout and per-call `load_dotenv` is dangerous. |
| **7. Testing, Static Gates & Verification Honesty** | **5.5 / 10** | Good CI gates (`ruff`, `mypy`, `pytest`, `eslint`, `tsc`, `next build`) and happy-path E2E API tests, masked by zero authz/404 tests, SQLite-only test runs, and failing Playwright runs ignored by CI. |
| **8. Repo Hygiene & AI-Readiness** | **6.0 / 10** | Strong `ARCHITECTURE.md`/`AI_RULES.md`/`ROADMAP.md` specs, hurt by committed `.env.test` secret + `test-results/`, dead Redis/Celery stubs, broken `docker-compose.yml`, and stale doc `TODO`s. |

- **Overall MVP Readiness:** **5.5 / 10** — The Reading catalog, split-pane test room, auto-grading, and student dashboard genuinely work end-to-end on localhost, but missing `/register`, missing mobile navigation, array answer review crashes, and unguarded test/submission endpoints prevent opening safely even to beta students.
- **Overall Production Readiness:** **2.5 / 10** — Deploying as-is exposes every student's submissions (IDOR), lets any registered account delete all tests, accepts forged/replayed Google tokens, blocks production CORS, leaks a committed Gemini key, and risks stalling FastAPI workers whenever someone hits a 404.

---

## Section 2: What You Did Well (Keep & Protect)

Do **not** break these parts when fixing the issues below:

1. **Clean Modular Monolith Layering (`backend/` & `frontend/features/`):**
   - Backend cleanly isolates HTTP routing (`backend/api/test_api.py`, `submission_api.py`), business logic (`backend/services/{test,submission,grading,user}_service.py`), SQL queries (`backend/repo/`), and domain errors (`backend/core/exceptions.py`).
   - Frontend `app/` routes stay thin (`frontend/app/dashboard/page.tsx`, `app/practice/reading/[id]/page.tsx`, `app/skills/reading/**/page.tsx`) while `features/{auth,dashboard,practice,skills}/` cleanly separate `api.ts`, `hooks/`, `utils/`, and `components/`, all routing through `apiFetch<T>` + `ApiError` (`frontend/lib/api/client.ts`).
2. **Payload-Lean Paginated Catalog API (`backend/api/test_api.py`, `services/test_service.py`, `repo/test_repo.py`):**
   - `GET /api/tests/` (`get_all_tests` -> `list_test_summaries` -> `list_paginated`) returns `PaginatedTestSummaryResponse` (`TestSummaryResponse` without `content` JSONB blobs), supports server-side `skill_type`, `category`, `q`, `skip`, `limit`, and queries indexed columns on `tests` (`6e2f2b236751_add_test_catalog_fields.py`).
3. **Strict `Test.content` Contract Validation (`backend/schemas/test_content_schemas.py` & `backend/tests/test_schemas/test_schemas_test.py`):**
   - `TestContentSchema._validate_group_passage_link` and `validate_question_integrity` enforce single (`passage`) vs. multi-passage (`passages`) exclusivity, unique IDs, and valid `question_ids` / `passage_id` references—and `test_seed_data_files_validate_against_schema` validates every seed JSON file against this contract.
4. **Idempotent Seeding & Length-Aware Grading (`backend/seed_tests.py`, `backend/services/grading_service.py`):**
   - `seed_tests.py` + `TestRepo.upsert_by_slug` allows safe repeated imports without duplicating tests.
   - `GradingService.convert_raw_to_band` properly refuses to hallucinate an IELTS band (`None`) for `< 40`-question single-passage drills while applying the `4.5–9.0` scale for full 40-question tests.
5. **Next.js 16 `cacheComponents` & `<Suspense>` Hygiene (`frontend/next.config.ts`, `app/`):**
   - `app/layout.tsx` wraps `<Navbar />` (using `usePathname()`) in `<Suspense>`, `app/practice/reading/[id]/page.tsx` resolves `await params` inside `<ReadingPracticeLoader>` wrapped in `<Suspense>`, and `app/dashboard/page.tsx` wraps `<DashboardView />` in `<Suspense>`.
6. **Practical Reading UX & Draft Recovery (`frontend/features/practice/`):**
   - `useReadingPractice.ts` + `utils/reading.ts` (`loadReadingDraft`, `saveReadingDraft`, `clearReadingDraft`) protect students against accidental mid-test refreshes via `localStorage`, `SubmitConfirmModal.tsx` disables double-submits, and `ReadingCatalog.tsx`, `ReadingPracticeView.tsx`, and `DashboardView.tsx` handle Loading, Error + Retry, Empty, and Success states clearly.
7. **Automated Static Gates & Real Backend Critical-Flow Tests (`.github/workflows/ci.yml`, `verify.ps1`, `frontend/eslint.config.mjs`):**
   - Enforcing `ruff` (with McCabe complexity `<= 12`), `mypy`, `pytest`, `tsc --noEmit`, `eslint` (`max-lines: 250`, `no-explicit-any`, `no-alert`, `@/` alias import rule), and `next build` in CI—plus end-to-end API flow coverage in `backend/tests/test_api/test_critical_flow.py` and `test_submission_api.py`—gives you a solid safety net to refactor on.

---

## Section 3: The Bad Parts & Hidden Risks (Ranked by Severity)

### `[P0 — STOP SHIP]`

1. **Submission IDOR (Read & Delete Any User's Data):**
   - `backend/api/submission_api.py` (`get_submission_by_id`, `delete_submission`) authenticates `current_user` via `Depends(get_current_user)` and then **never passes or checks `current_user.id`** in `SubmissionService.get_submission_by_id` or `SubmissionService.delete_submission` (`backend/services/submission_service.py`). Any logged-in user can read or delete anyone else's submissions by UUID.
2. **Any Registered Student Can Create, Edit, or Wipe All Tests:**
   - `backend/api/test_api.py` (`create_test`, `update_test`, `delete_test`) only requires `Depends(get_current_user)`. `User` (`backend/db/models/user.py`) has **no `role` or `is_admin` column**. Any student who signs up via `POST /api/auth/register` can overwrite grading keys or `DELETE` every test in production.
3. **Full Answer Key (`correct_answer`) Exposed on Public Test Detail Endpoint:**
   - `GET /api/tests/{test_id}` (`backend/api/test_api.py` -> `get_test_by_id`) requires no auth, ignores `is_published`, and returns `TestResponse` containing `TestQuestionSchema.correct_answer` (`backend/schemas/test_schemas.py`). Any user or script inspecting network responses sees every answer before submitting.
4. **Replayable Google OAuth Login & Raw Exception Leakage:**
   - `backend/api/auth.py` (`google_login`) verifies tokens against `https://oauth2.googleapis.com/tokeninfo?id_token=...` without checking `aud` (your Google Client ID) or `email_verified`. A valid Google ID token issued for *any* unrelated third-party app can log into your users' accounts. It also catches broad `Exception` and returns raw exception strings in 401 `detail`.
5. **Committed API Key & Weak Fallback JWT Secret:**
   - `backend/.env.test` is committed in git with a real-format Google key (`GEMINI_API_KEY=AIzaSyCVRH51P_4qbtDpfl8SYwKkYezdNPm8GYM`).
   - `backend/core/config.py` (`Settings`) defaults `SECRET_KEY: str = "Frieren so cute"`. If production starts without `SECRET_KEY` set, anyone who reads the repo can mint valid JWTs for any `user_id`.
6. **Synchronous Blocking Gemini Calls Inside Async Error Handlers:**
   - `backend/core/exception_handlers.py` (`resource_not_found_handler`, `conflict_handler`, `database_validation_handler`, `generic_app_exception_handler`) are `async def` FastAPI handlers that synchronously call `_get_ai_suggestion` -> `AIService()` (`backend/services/ai_service.py`).
   - Every 404/409/400 triggers `load_dotenv(..., override=True)` (mutating process env mid-request) and blocking `genai.Client.models.generate_content()` HTTP requests across `FALLBACK_MODELS` with no timeout—freezing the FastAPI event loop, burning Gemini quota on 404 spam, and leaking `exc.payload` context via `ai_suggestion`.
7. **Hardcoded Localhost CORS & Unused/Insecure Auth Cookies:**
   - `backend/main.py` hardcodes `ALLOWED_ORIGINS` (`localhost:3000`, `172.16.0.2:3000`, `localhost:5173`, `192.168.1.14:3000`) and ignores `settings.BACKEND_CORS_ORIGINS` (`backend/core/config.py`). Production frontend origins will fail CORS.
   - `backend/api/auth.py` (`login`, `google_login`) sets `secure=False` on `access_token` cookies that `api/deps.py` (`OAuth2PasswordBearer`) never even reads, while `frontend/store/useAuthStore.ts` stores the JWT in `localStorage`.

---

### `[P1 — SCALABILITY, RELIABILITY & MVP BASELINE GAPS]`

1. **`Base.metadata.create_all` Bypassing Alembic Migrations:**
   - `backend/main.py` executes `Base.metadata.create_all(bind=engine)` at module import time, and `backend/start.sh` relies on `python -c "import main"`. Creating tables directly leaves `alembic_version` unstamped, breaking `alembic upgrade head` on fresh Postgres instances and silently skipping schema alterations (`6e2f2b236751_add_test_catalog_fields.py`, `96b5746f28b5_updating_schemas.py`).
2. **Unindexed `submissions` Foreign Keys & Timestamp:**
   - `backend/db/models/submission.py` (`Submission`) and `backend/alembic/versions/682b6f0047c7_initial_schema.py` create **no indexes** on `submissions.user_id`, `submissions.test_id`, or `submissions.submitted_at`, even though `SubmissionRepo.get_by_user_id` and `get_by_user_id_with_test` query `WHERE user_id = ? ORDER BY submitted_at DESC`.
3. **Heavy Duplicated `Test.content` JSONB Blobs & Silent 200-Row Cap on Dashboard:**
   - `SubmissionRepo.get_by_user_id_with_test` (`backend/repo/submission_repo.py`) eagerly loads `joinedload(Submission.test)` up to `limit=200`. Every retaken test repeats the full `Test.content` JSONB (all passage paragraphs, transcripts, questions) over the Postgres wire into Python, even though `SubmissionService.get_dashboard_data` only needs history metadata (`test_title`, `skill_type`, `category`, `len(questions)`) and Reading/Listening error diffs from the *latest* attempt per test. Any submissions past 200 are silently truncated.
4. **Client-Side Status Filtering & `limit: 100` Cap (`frontend/features/skills/`):**
   - `frontend/features/skills/api.ts` (`getMySubmissions`) hardcodes `skip=0&limit=100`, and `frontend/features/skills/hooks/useSkillCatalog.ts` switches to `limit: 100, skip: 0` with client-side filtering whenever `statusTab` is `'completed'` or `'uncompleted'`. Users with `>100` submissions lose `"Completed"` badges, and tests beyond 100 vanish from filtered tabs.
5. **Runtime Type Crash on Array `correct_answer` (`frontend/types/test.ts`, `AnswerReviewList.tsx`):**
   - `backend/schemas/test_content_schemas.py` (`TestQuestionSchema`) allows `correct_answer: str | list[str] | None` and `GradingService` supports `list[str]` for `multiple_choice_many`. `frontend/types/test.ts` types `correct_answer?: string`, and `frontend/features/practice/components/AnswerReviewList.tsx` calls `(q.correct_answer ?? '').trim()`—crashing the review screen with `TypeError` whenever any test uses `list[str]`.
6. **Broken Public Website UX Flows (`Navbar.tsx`, `LoginView.tsx`, `LoginForm.tsx`, `error.tsx`/`not-found.tsx`):**
   - **Mobile Navigation Broken:** `frontend/components/Navbar.tsx` hides `Home`, `4 Skills Practice`, and `Dashboard` behind `hidden md:flex` with **zero mobile menu/drawer**. Phone users cannot reach `/dashboard` or `/skills/reading` from the navbar.
   - **Dead Auth Links & Fake Checkbox:** `LoginView.tsx` links `"Create one now"` to `/register` (404—unbuilt), `LoginForm.tsx` links `"Forgot password?"` to `#`, and `rememberMe` state in `useLoginAuth.ts` is ignored (`useAuthStore` always writes to `localStorage`).
   - **Missing App Router Boundaries:** Zero `error.tsx` or `not-found.tsx` files in `frontend/app/`.
   - **Silent Expired-Token Desync:** `useSkillCatalog.ts` catches `getMySubmissions` errors with `.catch(() => {})` instead of calling `logout()` on `401`, leaving `Navbar` showing `"Student Active"` after token expiry.
   - **No Return-To Redirect After Re-Auth:** When a `401` happens in `SubmitConfirmModal.tsx`, signing in via `/login` (`useLoginAuth.ts`) always calls `router.push('/')` instead of returning to `/practice/reading/[id]`.
7. **Unthrottled Auth/Submission Endpoints & Missing Input Bounds:**
   - `RateLimiter` (`backend/core/rate_limiter.py`) is unused everywhere—`POST /api/auth/{login,register,google-login}` and `POST /api/submissions/` have zero rate limiting.
   - `UserRegister` / `UserUpdate` (`backend/schemas/user_schemas.py`) enforce no password min length, no `0.0–9.0` bounds on `target_*`, allow changing `email` via `PATCH /api/auth/me` without password confirmation, and `SubmissionCreate.user_answers` has no size/key limit.
   - `GET /api/tests/{test_id}` does not filter `is_published=True` (`TestService.get_test_by_id`), exposing unpublished drafts.
8. **Reading-Only Coupling Blocking Milestone 3 (Listening):**
   - `PracticeHeader.tsx`, `SubmissionResultView.tsx`, `DashboardView.tsx`, `PracticeHistoryCard.tsx`, and `ErrorTrackerCard.tsx` hardcode `/skills/reading` or `/practice/reading/[id]`. Meanwhile `booking-a-hotel-room.json` (`skill_type: "listening"`) sits inside `backend/data/tests/reading/` and its `TestCard.tsx` links to `/practice/listening/[id]` (which 404s).
9. **Verification Illusions (`playwright`, `pytest`, `mypy`):**
   - `frontend/test-results/.last-run.json` contains a failed Playwright run (`net::ERR_CONNECTION_REFUSED at http://localhost:3000`); `playwright.config.ts` lacks `webServer`, CI ignores Playwright completely, and `e2e/reading-flow.spec.ts` only tests guest `"Check Locally"` (never login, `POST /api/submissions/`, or `/dashboard`).
   - `backend/tests/test_api/` has **zero tests** for IDOR, non-admin test mutation rejection, 404 HTTP responses, or Google OAuth `aud` failure—and `test_google_login_success` (`test_auth.py`) asserts `"access_token" in response.cookies` even though `api/deps.py` doesn't use cookies.
   - `backend/tests/conftest.py` tests against SQLite via `create_all` (never testing Postgres `JSONB`/`UUID` or Alembic migrations), and `backend/pyproject.toml` excludes `tests/` from `mypy`—hiding an active type mismatch in `backend/tests/test_services/test_user_service.py` (passing `UserCreate` into `UserService.create_user(user_info: UserRegister)`).
10. **Shallow `/health` Endpoint:**
    - `backend/main.py` (`health_check`) returns `"operational"` statically without executing `SELECT 1` against the database.

---

### `[P2 — ARCHITECTURE, TECH DEBT & HYGIENE]`

1. **Dead / Broken Infrastructure & `docker-compose.yml` Mismatch:**
   - `backend/core/{cache_decorator.py,lock_decorator.py,rate_limiter.py,celery_app.py}` and `backend/workers/tasks.py` are unused by routes (`cache_decorator.py` also serializes ORM models to dicts, breaking callers expecting ORM/Pydantic attributes).
   - `docker-compose.yml` runs `build: .` from repo root instead of `backend/Dockerfile`, mounts `.:/app`, and defines no `redis` service—while `backend/Makefile` references `docker compose up -d redis` and non-existent `create_skill.py`.
2. **Router/Service Coupling & Minor Logic Bugs:**
   - `backend/api/auth.py` (`login`) reaches into `service.user_repo.get_by_email` directly, `UserService.register_user` (`backend/services/user_service.py`) is dead duplicate code of `create_user`, and `UserRepo.update` (`backend/repo/user_repo.py`) skips `None` values so users cannot clear `exam_date`.
   - `backend/db/session.py` opens a DB connection at import time; `core/config.py` (`PROJECT_NAME = "SCHOOL SYSTEM FROM SCRATCH"`, unused `API_V1_STR`) and `alembic.ini` create dual `DATABASE_URL` vs. `SQLALCHEMY_DATABASE_URL` config confusion.
   - `backend/db/models/submission.py` mixes `ZoneInfo("Asia/Ho_Chi_Minh")` defaults while `Test.created_at` uses `UTC` + `server_default=func.now()`.
3. **Frontend Component & UX Polish:**
   - `frontend/features/practice/hooks/useReadingPractice.ts` writes `localStorage.setItem` via `JSON.stringify` every 1 second due to `elapsedSeconds` being in the draft effect dependency array.
   - `ReadingSplitWorkspace.tsx` inside `ReadingPracticeView.tsx` (`overflow-hidden`) can feel cramped vertically on mobile (`< lg`).
   - `DashboardView.tsx` shares a single `saveError` across `TargetGoalsCard` and `ExamScheduleCard`, and `ExamScheduleCard` cannot clear a scheduled `exam_date`.
   - `backend/requirements.txt` mixes dev/CLI/unused packages (`pytest-watch`, `fpdf2`, `tenacity`, `ruff`, `mypy`) into the production Docker build.
4. **Repo Clutter & Doc Drift:**
   - Committed `frontend/test-results/`, hardcoded test credentials in `backend/create_user.py`, `backend/check_models.py` debug script, `backend/.github/workflows/ci.yml` (*Not visible in snapshot — cannot verify*).
   - `AI_RULES.md` references missing `KNOWN_PITFALLS.md`; `ARCHITECTURE.md` and `ROADMAP.md` still mark `/dashboard` as `TODO`; `youpass_2_0_readme.md` lists outdated `app/store/` paths; `backend/data/tests/reading/booking-a-hotel-room.json` sits under `reading/` despite being a `listening` test.

---

### `[INTENTIONALLY DEFERRED FOR MVP]`

- **Writing & Speaking Async AI Grading (`workers/tasks.py`, Celery):** Keep Celery stubbed and leave `redis` off production runtime until Milestone 4.
- **Text Highlighting & Dictionary Tools (`PracticeToolsSidebar.tsx`):** Disabled `"Soon"` buttons are fine for Reading MVP; keep deferred until Milestone 4.
- **Dedicated Normalized `questions` / `answers` SQL Tables:** Keeping `Test.content` and `Submission.user_answers` in JSONB is completely fine for an education MVP if we avoid shipping `Test.content` blobs in list/history queries and freeze/version question IDs on published tests.
- **Full Server-Side Faceted Search (`pg_trgm` / Elasticsearch):** `ilike` + `category` pagination on `tests` is totally sufficient for hundreds/thousands of tests.
- **Refresh Tokens / Token Rotation / RBAC Permission Matrix:** A single boolean `is_admin` (or `role` string enum `'student' | 'admin'`) plus `SECRET_KEY` from env is enough—do not build OAuth2 scopes or enterprise IAM.

---

## Section 4: Missing Website MVP Baseline Checklist

| Baseline Requirement | Status | Evidence & Gap |
| :--- | :---: | :--- |
| **AuthN & AuthZ (IDOR + RBAC + OAuth)** | **Missing** | `submission_api.py` lacks ownership checks; `test_api.py` allows any student to mutate/delete tests; `auth.py` `google_login` skips `aud` & `email_verified`. |
| **Answer Key & Secret Protection** | **Missing** | `GET /api/tests/{id}` exposes `correct_answer`; `backend/.env.test` commits `GEMINI_API_KEY`; `core/config.py` has default `SECRET_KEY`. |
| **DB Migrations & Query Indexes** | **Partial** | `tests` is properly migrated & indexed (`6e2f2b236751`), but `main.py` calls `create_all` bypassing Alembic, and `submissions.{user_id,test_id,submitted_at}` have no indexes. |
| **Bounded Queries & Lean Payloads** | **Partial** | `GET /api/tests/` uses lean `TestSummaryResponse` + pagination, but `get_by_user_id_with_test` loads 200 full `Test.content` blobs and `useSkillCatalog` filters `limit=100` client-side. |
| **4 UI States + Double-Submit + Refresh Safety** | **Partial** | Loading/Empty/Error/Success, submit disable, and mid-test `localStorage` drafts work well; however `AnswerReviewList.tsx` crashes on `list[str]`, `rememberMe` is fake, and refreshing post-submit loses the result view. |
| **Next.js `error.tsx`, `not-found.tsx` & Mobile Nav** | **Missing** | No `error.tsx` or `not-found.tsx` in `frontend/app/`; `Navbar.tsx` hides nav links on mobile (`hidden md:flex`) with no hamburger menu. |
| **Prod CORS, Cookies & Env Config** | **Missing** | `main.py` hardcodes localhost `ALLOWED_ORIGINS` ignoring `settings.BACKEND_CORS_ORIGINS`; `auth.py` sets `secure=False` cookies; `alembic`/`session.py` split `DATABASE_URL` vs `SQLALCHEMY_DATABASE_URL`. |
| **DB-Aware `/health` Endpoint** | **Missing** | `backend/main.py` (`health_check`) returns static `"operational"` without checking Postgres connectivity. |
| **Rate Limits, Validation & User Flows (`/register`)** | **Missing** | `RateLimiter` is unused; passwords/bands lack min/range validation; `/register` page is missing (404 from `/login`). |
| **AI Call Safety (Non-Blocking & Timeouts)** | **Missing** | `core/exception_handlers.py` makes sync blocking Gemini calls inside `async` HTTP handlers with no timeout. |
| **Honest CI / E2E / Negative Security Tests** | **Partial** | Static checks (`ruff`, `mypy`, `tsc`, `eslint`, `build`) run in CI, but Playwright is failing/unwired and `pytest` has zero authz/404 tests and skips `mypy` on `tests/`. |

---

## Section 5: Actionable Fix Roadmap (Sequenced Safely)

### Phase A — Must Fix Before Any Real User Tests (`[P0]` & Urgent Baseline)

1. **Scrub Secrets & Lock JWT/OAuth Config:**
   - Remove the real-format key from `backend/.env.test` (use a dummy placeholder, rotate the exposed Gemini key in Google AI Studio) and require `SECRET_KEY` without an insecure fallback in `backend/core/config.py`.
   - Update `google_login` (`backend/api/auth.py`) to verify `aud` and `email_verified` using `google.oauth2.id_token.verify_oauth2_token` (or explicit `aud` check) and stop swallowing arbitrary exceptions into 401 strings.
2. **Close IDOR & Add Minimal Admin Role Guard:**
   - Add `role` (default `"student"`) on `User` (`backend/db/models/user.py` + Alembic migration) and `require_admin` dependency in `backend/api/deps.py`; guard `POST/PATCH/DELETE` in `backend/api/test_api.py` with `require_admin`.
   - Enforce `submission.user_id == current_user.id` (raising 403/404) in `SubmissionService.get_submission_by_id` and `delete_submission` (`backend/services/submission_service.py`, `backend/api/submission_api.py`).
   - Filter `is_published == True` on public `GET /api/tests/{test_id}`.
3. **Strip Sync Gemini Calls From Error Handlers:**
   - Remove `_get_ai_suggestion` and `AIService` import from `backend/core/exception_handlers.py`; return clean JSON error payloads (`{"detail": exc.message}`).
   - Add an explicit HTTP timeout and remove per-call `load_dotenv(..., override=True)` in `backend/services/ai_service.py` for future Milestone 4 use.
4. **Hide `correct_answer` From Public Test Fetch:**
   - Create a student-safe `TestDetailResponse` / schema stripping `correct_answer` in `backend/schemas/test_schemas.py` for `GET /api/tests/{test_id}`, and return graded question-level `review_items` (`correct_answer`, `is_correct`) from `POST /api/submissions/` & `GET /api/submissions/{id}` (update `SubmissionResultView.tsx` / `AnswerReviewList.tsx`; either require login to grade or add a dedicated `POST /api/tests/{id}/check-guest` grading endpoint so answers never ship to the browser beforehand).
5. **Fix Production CORS, `create_all`, `/health`, and Auth Validation:**
   - Wire `settings.BACKEND_CORS_ORIGINS` (from env) into `CORSMiddleware` in `backend/main.py`, remove `Base.metadata.create_all(bind=engine)` from `main.py`, and run `alembic upgrade head` in `backend/start.sh`.
   - Update `/health` in `backend/main.py` to run `db.execute(text("SELECT 1"))` (returning 503 if DB fails).
   - Add password min-length & `0.0–9.0` target band validators in `backend/schemas/user_schemas.py`, and remove unused `secure=False` cookie setting in `backend/api/auth.py` (or commit to HttpOnly cookies properly if replacing `localStorage`).
6. **Add Rate Limiting to Auth & Submission Routes:**
   - Wire `RateLimiter` (`backend/core/rate_limiter.py`) onto `/api/auth/{login,register,google-login}` and `POST /api/submissions/` (fixing proxy IP extraction via `X-Forwarded-For` and failing open cleanly if Redis is disabled for solo MVP, or using a simple in-memory/FastAPI fallback when `REDIS_URL` is absent).

---

### Phase B — Fix Before Building Listening / Writing (`[P1]`)

1. **Add Missing `submissions` Indexes & Stop Shipping Full JSONBs to Dashboard:**
   - Create an Alembic migration indexing `submissions(user_id, submitted_at DESC)` and `submissions(test_id)` (`backend/db/models/submission.py`).
   - In `backend/repo/submission_repo.py` and `services/submission_service.py`, load lightweight metadata columns (`Test.id`, `Test.title`, `Test.skill_type`, `Test.category`) for history, and fetch `Test.content` **once per distinct `test_id`** only for latest Reading/Listening attempts (`seen_error_test_ids`) instead of duplicating it across 200 submission rows.
2. **Fix Multi-Select `correct_answer: list[str]` Crash & Catalog Pagination:**
   - Update `TestQuestion.correct_answer` in `frontend/types/test.ts` to `string | string[]` and format arrays safely in `frontend/features/practice/components/AnswerReviewList.tsx` (`Array.isArray(...) ? ...join(', ') : ...`).
   - Move `completed` / `uncompleted` filtering to backend `GET /api/tests/` (or add a dedicated lightweight `GET /api/submissions/me/completed-ids` endpoint) so `useSkillCatalog.ts` never drops tests/badges past 100 items.
3. **Complete Essential Public Website UX & Auth Flows:**
   - Build `frontend/app/register/page.tsx` + `RegisterForm.tsx` wired to `POST /api/auth/register`.
   - Remove or wire `rememberMe` (`sessionStorage` vs `localStorage`) and `"Forgot password?"` in `frontend/features/auth/components/LoginForm.tsx` & `useLoginAuth.ts`.
   - Add a responsive mobile menu to `frontend/components/Navbar.tsx` so phone users can access `/skills/reading` and `/dashboard`.
   - Add `frontend/app/error.tsx` and `frontend/app/not-found.tsx`, handle `401` `logout()` in `useSkillCatalog.ts`, and preserve `?next=` redirect URLs on `/login`.
   - Debounce/throttle `saveReadingDraft` writes in `useReadingPractice.ts` (save on answer/notes/passage change or every ~10s, not every 1s).
4. **Generalize Skill Routing Before Adding Listening:**
   - Parameterize `PracticeHeader.tsx`, `SubmissionResultView.tsx`, and `ReadingCatalog.tsx` (`SkillCatalog.tsx`) to accept `skillType` routes instead of hardcoding `/skills/reading`, and move `backend/data/tests/reading/booking-a-hotel-room.json` to `backend/data/tests/listening/`.
5. **Close Verification Illusions:**
   - Add negative `pytest` cases in `backend/tests/test_api/` covering IDOR (403/404), non-admin test mutations (403), invalid Google `aud` (401), and 404 responses; fix `UserCreate` vs `UserRegister` mismatch in `test_user_service.py` and remove `tests/` exclusion or tighten `mypy` coverage.
   - Add `webServer` to `frontend/playwright.config.ts`, extend `e2e/reading-flow.spec.ts` to test authenticated login + submit + dashboard persistence, and run a smoke migration test (`alembic upgrade head`).

---

### Phase C — Clean Up Gradually (`[P2]`)

1. **Prune Dead Code & Sync Dev Docker Setup:**
   - Remove or quarantine unused `backend/core/{cache_decorator,lock_decorator}.py` and `UserService.register_user`, remove import-time DB connection probe in `backend/db/session.py`, and unify `DATABASE_URL` vs `SQLALCHEMY_DATABASE_URL`.
   - Fix `docker-compose.yml` (`build: ./backend`, matching `backend/Dockerfile`) and `backend/Makefile` targets (`create-skill`, `start-redis`), and move `create_user.py` / `check_models.py` into a `scripts/` folder without hardcoded passwords.
   - Split dev/test Python dependencies out of runtime `backend/requirements.txt` (`requirements-dev.txt`).
2. **Clean Committed Artifacts & Update Docs:**
   - Delete `frontend/test-results/` from git and add `test-results/` to `frontend/.gitignore`; delete or verify `backend/.github/workflows/ci.yml`.
   - Update `ARCHITECTURE.md`, `ROADMAP.md`, `youpass_2_0_readme.md`, and `AI_RULES.md` (either create `KNOWN_PITFALLS.md` or remove the dead reference) and update `Settings.PROJECT_NAME`.

---

## Section 6: Reality Check (3 Senior Questions)

Before touching any code, answer these 3 questions in your own words to verify the fixes won't create new bugs:

1. **Answer Keys & Guest Mode (`backend/api/test_api.py`, `frontend/features/practice/utils/reading.ts`):**
   If we remove `correct_answer` from `GET /api/tests/{test_id}` so students cannot inspect the JSON in DevTools before finishing, `buildGuestSubmission` on the frontend breaks immediately. How would you redesign the guest `"Check Locally"` flow so unauthenticated visitors can still practice and see their score without ever receiving `correct_answer` upfront?
2. **Async Event Loops & AI (`backend/core/exception_handlers.py`, `backend/services/ai_service.py`):**
   Why does calling a synchronous `genai.Client().models.generate_content()` inside an `async def` FastAPI exception handler hurt *every other* concurrent user (even users on `/api/tests/`), and beyond performance, what are the two security/cost bugs of invoking `AIService` on HTTP 404s?
3. **JSONB History Queries vs. Alembic Migrations (`backend/main.py`, `backend/repo/submission_repo.py`):**
   If you already ran `python -c "import main"` (which calls `Base.metadata.create_all`) against a fresh Neon Postgres database, what happens when you later run `alembic upgrade head`—and why does `SubmissionRepo.get_by_user_id_with_test` scale poorly when a student retakes the same 40-question test 30 times?