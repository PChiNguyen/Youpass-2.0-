# Hidden Features — Quiet Engineering Wins Under the Hood

> All the clever tricks, invisible safety nets, and bug preventions built into YouPass 2.0 so I never forget why they exist (or accidentally delete them).

---

## Backend Hidden Gems

1. **Dual-Engine JSON Trick (`db/models/{test,submission}.py`)**
   - `Test.content` and `Submission.user_answers` use `JSON().with_variant(JSONB, "postgresql")`.
   - Production Neon PostgreSQL gets fast binary `JSONB`, while local pytest runs cleanly on lightweight SQLite `JSON`.

2. **Idempotent Seeding via `slug` (`seed_tests.py` + `TestRepo.upsert_by_slug`)**
   - Every test JSON uses a human-readable `slug` (like `"bees-on-guard"`) instead of hardcoded UUIDs.
   - Running `python seed_tests.py` updates existing tests in place without creating duplicates or breaking students' `Submission.test_id` history.

3. **Closed-Book Answer & Transcript Stripping (`TestContentPublicSchema`)**
   - Public `GET /api/tests/{id}` serializes through a strict schema (`extra="ignore"`) that drops `correct_answer` and Listening `transcript`, while admin routes keep full access (`TestResponse`).

4. **Anti-Bloat Dashboard Fetching (`get_dashboard_rows` + `get_contents_by_ids`)**
   - If a student takes the same reading passage 20 times, fetching full `Test.content` on every submission row would download 20x duplicate paragraphs.
   - Instead, `SubmissionRepo` joins only lightweight metadata (`title`, `skill_type`, `category`), and `TestRepo` loads each unique `Test.content` **once**.

5. **Ghost-Door IDOR Guard (`404` Instead of `403`)**
   - In `SubmissionService`, if someone tries to read/delete another user's `submission_id` (or submit to an unpublished test), FastAPI returns `404 Not Found`—so attackers can't even tell if another user's UUID exists.

6. **Forgiving Grading & Honest Drill Bands (`GradingService`)**
   - Answers are trimmed and lowercased; multi-select (`multiple_choice_many`) answers are split and **sorted** so `"c, a"` matches `["A", "C"]`.
   - Single-passage/part drills (`< 40` questions) return `achieved_band = None` instead of faking an IELTS band.

7. **Profile Hijack & Clear-Date Guards (`UserUpdate` + `UserRepo`)**
   - `UserUpdate` completely excludes `email` and `role` so `PATCH /api/auth/me` can never be abused to change email or self-promote to `admin`.
   - Meanwhile, `_NULLABLE_UPDATE_FIELDS` allows explicitly sending `None` on nullable columns so users can clear their `exam_date`.

8. **Proxy-Aware, Fail-Open Rate Limiter (`core/rate_limiter.py`)**
   - Checks the first IP in `X-Forwarded-For` (needed behind Render/proxies), skips silently when `TESTING=1`, and **fails open** on `RedisError` so local dev without Redis never crashes with `500`.

9. **Rollback-Isolated Pytest + Linear Alembic Guard (`tests/conftest.py`, `test_health.py`)**
   - Every test runs inside a SQL transaction that rolls back when the test finishes (fast and zero leftover junk).
   - `test_health.py` also verifies Alembic has a single linear head (`c84f4b26664d`) and `/health` runs a real `SELECT 1`.

---

## Frontend Hidden Gems

1. **The "Late Waiter" Race Guard (`cancelled` flag in `useSkillCatalog`)**
   - If you click *Passage 1* then quickly click *Passage 2*, `useEffect` cleanup sets `cancelled = true` on Passage 1's request so its slow response gets discarded instead of overwriting Passage 2.

2. **The Typing Pause (`250ms` Search Debounce in `useSkillCatalog`)**
   - Typing `"listening"` updates the input immediately, *but* waits `250ms` after you stop typing (and resets to page 1) before calling FastAPI—sending 1 request instead of 9.

3. **Smart Draft Checkpoints (`10s` + `beforeunload` in `useTestPractice`)**
   - Answers and notes save to `localStorage` instantly on every change, *but* the 1-second timer only writes to `localStorage` every `10 seconds` and when closing the tab (`beforeunload`)—avoiding disk writes every second.

4. **Drill vs. Full-Test Normalizer (`normalizeTestSections` in `utils/practice.ts`)**
   - Converts both single-drill `content.passage` and full-test `content.passages[]` into one consistent array, and silently migrates older `activePassageIndex` drafts.

5. **The "Wait Until I Wake Up" Guard (`useSyncExternalStore`)**
   - Server HTML renders without knowing what's in browser `localStorage`. `Navbar` and `useDashboard` wait until client mount (`mounted`) before reading your JWT so they never flash `"Sign In"` for a split second.

6. **Vietnam Timezone Countdown Fix (`getDaysRemaining` in `utils/dashboard.ts`)**
   - Manually splits `"YYYY-MM-DD"` into local year/month/day instead of `new Date(examDate)`, avoiding UTC-midnight off-by-one-day bugs in `UTC+7`.

7. **Open-Redirect Shield (`getSafeRedirectPath` in `features/auth/api.ts`)**
   - Only allows `?next=` redirects starting with a single `/` (blocks `//evil.com` or external URLs).

8. **Next.js 16 `<Suspense>` Boundary (`cacheComponents: true`)**
   - Any component reading runtime URLs (`usePathname`, `useSearchParams`, `[id]` params) stays wrapped in `<Suspense>` so `npm run build` can pre-render shells without failing.

9. **Zero-Library Audio Player Fallbacks (`AudioPlayerBar`)**
   - Uses native browser `<audio preload="metadata">` (play/pause, seek, mute, `0.75x–1.5x` speed) and falls back cleanly to `"Audio unavailable"` (missing URL) or `"Audio error — Retry"` (broken URL).

10. **Cross-Section Question Jumper & `N` Shortcut (`useTestPractice`, `usePracticeTools`)**
    - Clicking a question bubble in another Passage/Part remembers the target via `pendingQuestionRef`, switches tabs, and scrolls smoothly after `requestAnimationFrame`.
    - Pressing `N` toggles scratchpad notes—except when you're typing inside an `<input>` or `<textarea>`.