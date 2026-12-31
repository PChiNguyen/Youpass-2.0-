# Feature Spec: Writing Practice & AI Grading (`writing-practice`)

## 1. MVP Scope vs. Deferred (`Soon`)
- **Build Now (MVP, $0 Budget):**
  - Writing Hub (`/skills/writing`, `/task1`, `/task2`) & Practice Room (`/practice/writing/[id]`): `Task 1 Academic` (min 150 words, 20m) & `Task 2` (min 250 words, 40m) cards, seeded or custom editable prompt, live word/paragraph count, readiness checklist, `Ctrl+Enter` submit, and target-band Criteria Accordion (TR/TA, CC, LR, GRA).
  - **Task 1 Chart Images:** `Ctrl+V` clipboard paste or device upload (`.webp`, `.jpg`, `.png`); validated/resized with `Pillow` and passed via Redis (15m TTL) to Gemini multimodal (`0` image blobs stored in Postgres).
  - **Async AI Grading & Grounding:** Celery + Redis queue (`POST` -> `202` -> worker grades via Free-Tier `gemini-3.8-flash` / `gemini-3.5-flash-lite` -> `2.5s` poll), grounded by seeded IELTS descriptors, few-shot anchor essays, and Admin `.txt`/`.md` `RubricDoc` rules injected into `system_instruction`.
- **Deferred (`Soon`):** `Task 1 GT`, AI prompt generator, handwritten essay OCR, Credits/Wallet/Classes, vector RAG/fine-tuning, `.pdf` parsing (`pypdf` not in stack), and bilingual feedback toggle (UI stays English per `AI_RULES.md`).

## 2. Verified Data & API Contract
- **Reused:** `SkillType.WRITING`, `GET /api/tests/?skill_type=writing`, `GET /api/tests/{id}`, `GET /api/submissions/me/dashboard` (already keeps `writing` in `history`), `GET /api/submissions/me/best-scores`, `require_admin`, `RateLimiter`, `celery_app`, `redis_client`, `Pillow`, `google-genai`.
- **Backend Gaps (Turns 1–2):**
  - Update `AIService` (`services/ai_service.py`) off deprecated `gemini-2.5-flash`/`1.5-flash` to Free-Tier `gemini-3.8-flash` + `gemini-3.5-flash-lite` with multimodal image `Part` + `WritingFeedbackSchema`.
  - Alembic migration (`down_revision="c84f4b26664d"`): add `Submission.status` (`completed`/`pending`/`processing`/`failed`, default `completed`) & `Submission.ai_feedback` (`JSON/JSONB`), plus `rubric_documents` table (`id, title, task_type, content, is_active, updated_at`). Expose `role` on `UserResponse`.
  - Add `POST /api/submissions/writing` (`202`), add `status`/`ai_feedback` to `SubmissionDetailResponse`, add `GET/POST/DELETE /api/writing/rubrics` (`require_admin`), and seed custom Task 1/2 `Test` templates (keeps `Submission.test_id` non-null) + sample prompts.

## 3. MVP Baseline & Scalability Check
- **AuthZ:** Option B—guests cannot submit/grade; `POST /api/submissions/writing` & `GET /api/submissions/{id}` require `get_current_user` + ownership (`404` IDOR); `POST/DELETE /api/writing/rubrics` require `require_admin` (`403` for students).
- **Bounds, Queue & Cost ($0):** `RateLimiter(5, 60)` on AI submit; cap essay (`<= 12,000` chars), prompt (`<= 3,000` chars), image (`<= 4 MB` raw, resized `<= 1024px` WebP), and active rubric docs (`<= 25,000` chars). Existing indexes cover `tests`/`submissions`; Celery uses `soft_time_limit=60`, `time_limit=75`, `HttpOptions(timeout=45_000)`, max 2 retries, and returns `503` if Redis is down (`TESTING=1` uses mocked/eager task).
- **UI States & Safety:** `Loading` (test fetch + grading spinner), `Empty` (no rubrics/history), `Error` (timeout/queue/AI error with Retry + kept essay), `Success` (0.5-rounded band + 4 rubric cards + rewrites). Double-submit lock (`submitting || polling`), `localStorage` text drafts (on edit + `10s`/`beforeunload`), images never saved in `localStorage`/Postgres.

## 4. Reuse & File Map (<200 lines/file)
- **Reuse:** `PracticeShell`, `PracticeHeader`, `PracticeToolsSidebar`, `SubmitConfirmModal`, `SkillCatalog`, `SkillsSidebar`, `TestCard`, `PracticeHistoryCard`, `useTestPractice`, `usePracticeTools`, `apiFetch`, `useAuthStore`.
- **Backend Edit/Create:** `db/models/{submission,rubric_doc}.py`, `alembic/versions/*_add_writing_ai_and_rubrics.py`, `schemas/{ai,submission,user,writing}_schemas.py`, `repo/rubric_repo.py`, `services/{ai,writing_submission,rubric}_service.py`, `api/{submission_api,writing_rubric_api}.py`, `workers/tasks.py`, `data/rubrics/writing/*.md`, `data/tests/writing/*.json`, `docker-compose.yml`, `tests/test_*`.
- **Frontend Edit/Create:** `lib/skills/config.ts` (`writing.enabled = true`), `types/{submission,user,writing}.ts`, `features/skills/components/WritingRubricsDrawer.tsx`, `app/skills/writing/{page,task1,task2}/page.tsx`, `features/practice/{api.ts,hooks/useWritingSubmission.ts,components/writing/{WritingPracticeView,WritingEditorPane,WritingSidebarPanel,WritingFeedbackView}.tsx}`, `app/practice/writing/[id]/page.tsx` (`<Suspense>`), `features/dashboard/components/PracticeHistoryCard.tsx`, `e2e/writing-flow.spec.ts`.

## 5. Sequential Micro-Turns
- [ ] **Turn 1 (DB, Rubrics & Multimodal AI Service):** Add `Submission.status`/`ai_feedback`, `RubricDoc`, `UserResponse.role`, Alembic migration, seeded IELTS rubrics/few-shot anchors + Writing test JSONs, `Pillow` image validator, and update `AIService` to Free-Tier `gemini-3.8-flash`/`3.5-flash-lite` structured grading.
- [ ] **Turn 2 (Celery Worker, Redis Cache & APIs):** Implement `grade_writing_submission` task + Redis TTL image handoff, `POST /api/submissions/writing` (`202`), `/api/writing/rubrics` admin CRUD, `docker-compose.yml` Redis/worker services, and pytest coverage.
- [ ] **Turn 3 (Writing Catalog, Admin Docs & Editor UI):** Enable `writing` in `config.ts`, add `/skills/writing/*` + Admin Rubric drawer, and build `WritingPracticeView`, `WritingEditorPane` (Task 1/2 cards, image paste/upload, word/paragraph count), and `WritingSidebarPanel` (checklist, criteria accordion) inside `PracticeShell`.
- [ ] **Turn 4 (Polling, Feedback View, Dashboard & E2E):** Build `useWritingSubmission` (`2.5s` poll + 90s timeout/Retry), `WritingFeedbackView`, `/practice/writing/[id]/page.tsx` (`<Suspense>`), update `PracticeHistoryCard` review links, and add `e2e/writing-flow.spec.ts`.