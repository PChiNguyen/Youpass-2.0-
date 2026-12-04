# YouPass 2.0 — Project Roles & Data Flow Cheat Sheet

A quick personal reference for how the **frontend**, **data flows**, and **root automation toolbox** work together (using Python/FastAPI as the mental anchor).

---

## 1. The Repo in 10 Seconds

The repository has **3 zones**:
1. **`backend/`** — FastAPI + SQLAlchemy + PostgreSQL API (`api/` → `services/` → `repo/` + `schemas/` + `core/`).
2. **`frontend/`** — Next.js 16 (App Router) + TypeScript + Tailwind CSS + Zustand website that talks to FastAPI over HTTP (`fetch`).
3. **Root Toolbox** — Scripts & rulebooks (`Makefile`, `verify.ps1`, `fix.ps1`, `AI_RULES.md`, `ARCHITECTURE.md`) that keep code clean and stop regressions.

---

## 2. Frontend Folder Map (Python → Frontend Equivalent)

```text
frontend/
├── app/            # 🚦 URL ROUTES ONLY (like FastAPI @router.get("/..."))
├── features/       # 🧩 THE REAL APP (split by domain: auth, skills, practice)
│   ├── api.ts      #    Talks to FastAPI (pure HTTP calls, zero React UI)
│   ├── hooks/      #    React brain (state, timers, click logic — like services/)
│   └── components/ #    HTML/Tailwind visuals (no fetch calls)
├── components/     # 🧱 SHARED UI across the whole app (Navbar.tsx)
├── lib/            # 🛠️ SHARED TOOLS (apiFetch, formatDuration — like core/)
├── store/          # 🌐 GLOBAL BROWSER MEMORY (Zustand JWT token in localStorage)
├── types/          # 📜 TYPESCRIPT SCHEMAS (like backend/schemas/*.py)
└── e2e/            # 🤖 PLAYWRIGHT ROBOT USER (clicks Chrome to smoke-test flows)
```

### What Each Folder Does
- **`types/` (`test.ts`, `user.ts`, `submission.ts`):** TypeScript interfaces mirroring `backend/schemas/`. Lets `tsc --noEmit` catch field-name mismatches (`raw_score`, `achieved_band`) before running the browser.
- **`lib/api/client.ts` (`apiFetch`):** Central wrapper around `fetch()` holding `API_BASE_URL`, `Authorization: Bearer ...` headers, and `ApiError` handling in one place.
- **`lib/utils/format.ts` (`formatDuration`):** Pure helper formatting seconds into `"HH:MM:SS"`.
- **`store/useAuthStore.ts`:** Global Zustand store saved to Chrome `localStorage` (`youpass-auth-storage`), so `Navbar`, `skills`, and `practice` all share the same JWT `token`.
- **`app/`:** Thin route wrappers matching browser URLs:
  - `/` → `app/page.tsx`
  - `/login` → `app/login/page.tsx`
  - `/skills` → `app/skills/page.tsx` (wrapped by `app/skills/layout.tsx` sidebar)
  - `/skills/reading` (+ `passage1`, `passage2`, `passage3`) → `app/skills/reading/...`
  - `/practice/reading/<uuid>` → `app/practice/reading/[id]/page.tsx`
- **`components/Navbar.tsx`:** Mounted in `app/layout.tsx` inside `<Suspense>`. Stays on top of normal pages, and returns `null` on `/practice/*` routes so the exam room is full-screen.

---

## 3. The 3 Live Data Flows (End-to-End)

### Flow A: Logging In (`/login`)
```text
User submits email + password in LoginForm.tsx
   ──► useLoginAuth.ts calls loginWithEmail() in features/auth/api.ts
   ──► apiFetch() sends POST /api/auth/login (JSON) to FastAPI
   ──► FastAPI checks bcrypt password & returns { access_token }
   ──► useAuthStore.setToken(access_token) saves JWT to localStorage
   ──► Redirects to "/" -> Navbar shows "Student Active" + "Sign Out"
```

### Flow B: Browsing Tests (`/skills/reading`)
```text
app/skills/reading/page.tsx renders <ReadingCatalog />
   ──► useSkillCatalog.ts runs on page open:
         1. getTestsBySkill("reading")  ──► GET /api/tests/?skill_type=reading (public)
         2. If token exists: getMySubmissions() ──► GET /api/submissions/me
   ──► Filters by Passage (1/2/3), All/Uncompleted/Completed, and search text
   ──► Renders a <TestCard /> for each test (e.g., "Bees on guard")
   ──► Each card is a <Link href="/practice/reading/<test.id>">
```

### Flow C: Taking & Submitting a Test (`/practice/reading/[id]`)
```text
User clicks "Bees on guard" card -> URL becomes /practice/reading/<uuid>
   │
   ▼ app/practice/reading/[id]/page.tsx (Server Component inside <Suspense>)
     Extracts `id` from URL & passes testId={id} to <ReadingPracticeView />
   │
   ▼ useReadingPractice.ts:
     - Calls getTestById(id) -> GET /api/tests/<uuid>
     - Starts 1-second timer + listens for 'N' key (Notes drawer)
     - Stores answers in a React dict: answers = { "1": "FALSE", "5": "maize" }
   │
   ▼ QuestionItem.tsx (Dispatcher):
     Inspects question.type & renders Radio / Checkbox / Inline _____ / Dropdown
     Meanwhile PracticeFooter.tsx turns pills 1..N green as answers fill up
   │
   ▼ User clicks "Finish" -> "Submit & Grade":
     - Logged in: submitTestAnswers() -> POST /api/submissions/ (with Bearer token)
       -> FastAPI GradingService scores it & saves row to Postgres
     - Guest: handleGuestCheck() grades locally without saving to DB
   │
   ▼ SubmissionResultView.tsx renders Raw Score, Band Score, & Answer Key Review
```

---

## 4. Root Toolbox & Automation Cheat Sheet

| File | Role |
| :--- | :--- |
| **`Makefile`** | Shortcuts: `make fix` (runs `fix.ps1`), `make check` (runs `verify.ps1`), `make summarize` (runs `npx repomix`). |
| **`fix.ps1`** | Auto-fixes Python formatting/lint (`ruff check --fix` + `ruff format`) and frontend lint (`eslint --fix`). |
| **`verify.ps1`** | Full quality gate: `ruff` + `mypy` + `pytest -q` (backend) and `tsc --noEmit` + `eslint` + `next build` (frontend). |
| **`.vscode/settings.json`** | Auto-formats and cleans imports every time you press `Ctrl+S` in VS Code. |
| **`.github/workflows/ci.yml`** | Runs the same backend + frontend gates automatically on GitHub pushes/PRs. |
| **`AI_RULES.md`** | Hard rules for AI assistants (1 micro-task/turn, 1–3 files, no `any`, no test cheating, trace full flow). |
| **`ARCHITECTURE.md`** | Accurate map of existing layers + explicit `TODO` list (Dashboard, `/register`, Listening/Writing/Speaking). |
| **`ROADMAP.md`** | Incremental milestones so features are built one slice at a time. |
| **`KNOWN_PITFALLS.md`** | Short, self-pruning repo error memory (delete an entry once a lint rule or test covers it). |
| **`.repomixignore`** | Excludes docs/reports/noise from `repomix-output.xml`. |
| **`frontend/e2e/reading-flow.spec.ts`** | Playwright robot browser smoke-testing `/skills/reading` → `Bees on guard` → Review (requires both servers running). |

---

## 5. Quick Daily Commands
- **Auto-fix formatting/imports:** `make fix`
- **Run full verification gate:** `make check`
- **Run browser E2E test (with backend + frontend running):** `cd frontend && npm run test:e2e`
- **Refresh AI snapshot after committing:** `make summarize`