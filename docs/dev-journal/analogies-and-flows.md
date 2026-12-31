# Analogies & Flows — How YouPass 2.0 Works

> Written in plain English so I can recall the entire system in 2 minutes without re-reading every file.

---

## 1. The Big Picture (The Restaurant Analogy)

- **Backend (`backend/`) = The Kitchen & Vault**
  - `db/` + `alembic/`: **The Vault & Update Journal.** Stores `users`, `tests`, and `submissions` in PostgreSQL (Neon in prod, SQLite in tests). `db/session.py` only hands out per-request connections (`get_db`); **Alembic** (`alembic upgrade head`) is the journal that actually creates and evolves tables.
  - `schemas/`: **The Gatekeeper.** Checks incoming JSON and rejects bad data immediately (`422`), and acts like a sieve on the way out so secrets (`password`, `correct_answer`, `transcript`) never escape.
  - `repo/`: **The Direct DB Talker.** The only layer allowed to run SQLAlchemy queries, translating raw DB errors into clean app errors.
  - `services/`: **The Brains & Rulebook.** Coordinates multiple repos, hashes passwords, grades tests, and enforces ownership/visibility rules.
  - `api/`: **The Front Door.** Thin FastAPI routes (`/api/auth`, `/api/tests`, `/api/submissions`) guarded by `deps.py` bouncers (`get_current_user`, `get_optional_current_user`, `require_admin`).
  - `core/`: **The Shared Toolbox.** Env config, bcrypt/JWT, exception-to-HTTP handlers, fail-open Redis rate limiter, and standby Celery config.
  - `main.py`: **The Center of Everything.** Boots FastAPI, sets CORS, attaches error handlers, mounts the 3 routers, and checks DB health at `/health`.
  - `data/tests/` + `seed_tests.py`: **The Pantry & Loader.** Holds 9 IELTS Reading/Listening JSON files and loads them safely into the DB.
  - `workers/tasks.py` + `ai_service.py`: **The Slow-Cooking Station (Milestone 4 TODO).** Reserved for slow AI Writing/Speaking grading so the main API stays fast.

- **Frontend (`frontend/`) = The Dining Room**
  - `types/`: Compile-time mirror of `backend/schemas/`.
  - `store/useAuthStore.ts`: **Your Global Auth Pocket.** Holds *only* the JWT token in Zustand + `localStorage` (`youpass-auth-storage`).
  - `lib/`: **Frontend's `core/` Toolbox.** `apiFetch` (shared HTTP wrapper), `SKILL_CONFIGS` (one master skill menu), and time formatting.
  - `components/Navbar.tsx`: Universal navigation bar (automatically hides inside `/practice/*` exam rooms).
  - `app/`: **The URL Map & Shell Layouts.** Folder paths become URLs (`page.tsx` stays thin), wrapped by `layout.tsx`, `error.tsx`, and `not-found.tsx`.
  - `features/{auth,skills,practice,dashboard}/`: Each feature follows `api.ts` (HTTP) → `utils/` (pure helpers) → `hooks/` (the brains) → `components/` (the UI).
  - `e2e/`: **A Friend Clicking the Real Site.** Playwright opens headless Chromium and tests full user journeys end-to-end.

---

## 2. The 4 Main User Flows

### Flow 1: Sign In, Sign Up & The `?next=` Seat-Saver Ticket
1. A guest hits `/login` or `/register` (or gets sent there with `?next=/practice/...` when trying to grade a test).
2. Email login (`POST /api/auth/login`), email signup (`POST /api/auth/register` + automatic login), or Google Sign-In (`POST /api/auth/google-login`) returns a JWT `access_token`.
3. `useAuthStore` saves that JWT into `youpass-auth-storage`.
4. `getSafeRedirectPath()` checks `?next=` is a safe local path and sends the user straight back—with their saved practice answers still waiting in `localStorage`.

### Flow 2: Skill Catalog & Menu Config (`/skills/*`)
1. One master menu (`SKILL_CONFIGS` in `lib/skills/config.ts`) drives `SkillsSidebar`, `SkillCatalog`, `TestCard`, and dashboard links.
2. `useSkillCatalog` sends filters (`skill_type`, `category`, `q`, `completion_status`, `skip`, `limit=12`) to `GET /api/tests/`.
3. If signed in, it also asks `GET /api/submissions/me/best-scores` for your highest band/raw score per test so `TestCard` can show `"Band 8.0"` or `"Score 6/7 (86%)"`.

### Flow 3: Practice Room & Closed-Book Grading (`/practice/{reading,listening}/[id]`)
1. **Closed Book:** `GET /api/tests/{id}` delivers passages/audio and questions *without* `correct_answer` or `transcript`.
2. **One Frame, Different Workspaces:** `PracticeShell` wraps the shared timer, section tabs, notes drawer, footer question bubbles, and submit modal. Reading fills the middle with a 2-pane split view (`ReadingSplitWorkspace`); Listening fills it with a 1-column sheet (`ListeningPracticeView`) and drops `AudioPlayerBar` into the top header.
3. **Browser Pocket:** Every answer saves immediately to `localStorage` (`youpass-{skill}-draft-${testId}`).
4. **Option B Grading:** Only signed-in users can click `Submit & Grade` (`POST /api/submissions/`). `GradingService` scores answers, clears the draft, and returns `review_items[]` for `SubmissionResultView`. Full tests (`>= 40` questions) earn an IELTS band (`4.5–9.0`); shorter drills get raw score + accuracy (`band = null`).

### Flow 4: Student Dashboard (`/dashboard`)
1. `useDashboard` fetches your profile (`GET /api/auth/me`) and activity (`GET /api/submissions/me/dashboard`) at the same time.
2. **Target Goals & Exam Schedule:** Save updates (`0.0–9.0` bands and `exam_date`) via `PATCH /api/auth/me`.
3. **Practice History:** Lists all attempts across skills, with working `Retake` links for Reading & Listening.
4. **Auto-Clearing Error Tracker:** Shows Reading & Listening mistakes from your **latest attempt on each test only**—so retaking a test and fixing Q5 automatically removes Q5 from your mistake log.