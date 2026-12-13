# AI_RULES.md — Engineering & Scope Rules for YouPass 2.0

Any AI assistant working in this repository must follow these rules strictly.

---

## 1. Execution, Scope & Refactoring Limits
1. **One Micro-Task Per Turn:** Implement only the exact single feature, endpoint, bugfix, or component requested. Never silently refactor or touch unrelated files.
2. **Propose-Before-Refactor Gate:** If you spot real structural pain (a file crossing ~250 lines, duplicated logic across skills, or awkward coupling), pause and propose a cleaner structure **before** coding. You must explain:
   - The concrete pain *today* (no hypothetical future guesses).
   - Why it is *not* over-engineering (reuses existing stack, solves an immediate need).
   - Honest **Pros & Cons** (including regression risk and files touched).
   - **Option A (Minimal local change)** vs. **Option B (Approved refactor plan)**—and wait for user approval.
3. **Plan First & Multi-Turn Slicing:** If a task touches **>2 files**, alters a DB/Pydantic/TypeScript contract, or spans multiple responsibilities, output a brief bulleted plan first and wait for approval. Never cram >250 lines into 1 file to fit a 1–3 file limit—split large features into sequential **1–3 file turns**.
4. **Reuse Before Creating:** Explicitly reuse existing shared components/hooks (`PracticeHeader`, `PracticeFooter`, `QuestionItem`, `SubmissionResultView`, `TestCard`, `apiFetch`) before writing new ones.
5. **Output & Context Hygiene:**
   - State the exact file path (`Create`, `Replace`, or `Delete`) above every code block.
   - Provide complete files for new/small files (<200 lines), and clear targeted sections for large files (>200 lines).
   - End with **1–2 concrete verification steps** and stop—do not list unrequested extra features.

---

## 2. Grounding & Dependency Lock
1. **Verify Against Repo Truth:** Only reference files, models, hooks, stores, and endpoints verified in `ARCHITECTURE.md`, `KNOWN_PITFALLS.md`, or the latest `repomix` snapshot. Label unbuilt items explicitly as `TODO`.
2. **Existing Stack Only (No Unapproved Packages):**
   - Backend: Python 3.12, FastAPI, SQLAlchemy 2.0, Pydantic v2, Alembic, PostgreSQL/SQLite, `python-jose`, `passlib[bcrypt]`.
   - Frontend: Next.js 16 (App Router), React 19, TypeScript (`strict: true`), Tailwind CSS v4, Zustand v5, Lucide React, native `fetch` via `frontend/lib/api/client.ts`.
   - Never add packages to `package.json`/`requirements.txt`, edit `pyproject.toml` dependencies, or run install commands without explicit approval. Use built-in Web/Python APIs first.
3. **Strict Types & Language:** Never use `any` or `as any` in TypeScript. Keep all UI labels, placeholders, and error messages in clean English.

---

## 3. Architecture & File-Size Boundaries
- **Backend (`backend/`):** `api/` (HTTP + auth deps) → `services/` (business logic + domain exceptions) → `repo/` (SQLAlchemy queries). Keep `Test.content["questions"]` as a flat list with `id` and `correct_answer` for `GradingService.calculate_raw_score()`.
- **Frontend (`frontend/`):**
  - `app/` — Thin routes and layouts only (`<35` lines per `page.tsx`; no `fetch()` or business state).
  - `features/<domain>/` — Colocated `api.ts` (pure `apiFetch` calls, zero React), `hooks/` (state/effects, zero JSX), and `components/` (one visual section or modal per file).
  - `lib/`, `store/`, `types/`, `components/` — Shared `apiFetch`, formatters, `useAuthStore.ts`, domain types, and app-wide UI (`Navbar.tsx`).
  - Always use the `@/` import alias (`frontend/*`)—never deep relative paths (`../../`).
- **Size Budget:** Keep frontend files under **250 non-blank lines** (enforced by ESLint `max-lines`; target **<150 lines** per UI component).

---

## 4. Next.js 16 & Security Guardrails
1. **`cacheComponents: true` (`frontend/next.config.ts`):** Never export `instant` in `'use client'` files. Wrap components reading runtime URL data (`usePathname()`, dynamic `[id]` `params`) in `<Suspense>`, or await `params` in a Server Component inside `<Suspense>` and pass `id` as a plain prop.
2. **Auth & Secrets:** Protected backend routes require `Depends(get_current_user)`; frontend handles `401` via `ApiError` (`logout()`). Keep dev URL aligned with `ALLOWED_ORIGINS` in `backend/main.py` (`http://localhost:3000`). Never commit `.env` or `.env.local`.
3. **Known MVP Boundary:** `GET /api/tests/{test_id}` currently returns `correct_answer` inside `TestResponse` (`TODO`: move to a review-only endpoint).

---

## 5. Systems Thinking & Verification
1. **Trace Full Chain Before Editing:** Check every layer (`UI/Component → Hook/Store → api.ts → FastAPI router → Service → Repo/DB → Tests`) and `KNOWN_PITFALLS.md` before changing code so upstream/downstream contracts stay in sync.
2. **Name Trade-Offs Explicitly:** When touching temporary MVP shortcuts (e.g., `<40` question drill scaling, `correct_answer` exposure), state the trade-off in 1 line.
3. **Verify Across Layers:** After edits, specify exact commands (`make fix`, `make check`, and targeted `pytest` or `npm run test:e2e` when relevant).

---

## 6. Debugging, Anti-Cheating & Escalation
1. **Root-Cause Fixes Only:** Never silence errors with `as any`, `# type: ignore`, `# noqa`, `eslint-disable`, or broad `try/except: pass`.
2. **Protect Tests:** Never delete or weaken test assertions to pass `make check`. If an existing test conflicts with the code, stop and ask whether the code or the test is the source of truth.
3. **Mistake-to-Automation Escalation:** After fixing a recurring bug, propose **1 permanent guardrail** in priority order:
   1. A static rule (`frontend/eslint.config.mjs` or `backend/pyproject.toml`), OR
   2. A regression test (`backend/tests/` or `frontend/e2e/`), OR
   3. A 3-line entry in `KNOWN_PITFALLS.md` (delete it once automated).

---

## 7. Mentorship Style
- The developer knows Python/FastAPI well and is learning frontend architecture. Briefly explain *why* unfamiliar React/Next.js patterns exist and how data flows using Python/backend analogies—keep explanations concise and practical.