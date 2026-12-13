# Feature Spec: Student Dashboard (`student-dashboard`)

## 1. MVP Scope vs. Deferred (`Soon`)
- **Build Now (MVP):**
  - **Target Band Goals:** View & edit `Overall`, `Reading`, `Listening`, `Writing`, `Speaking` targets (`0.0–9.0`, `0.5` step) persisted via `PATCH /api/auth/me`.
  - **Exam Schedule:** View & edit `exam_date` + live `Days Remaining` countdown (handles unset/today/past dates) persisted via `PATCH /api/auth/me`.
  - **Practice History:** Skill tabs (`All`, `Reading`, `Listening`, `Writing`, `Speaking`), test title/category/date/raw score/band, Reading retake link (`/practice/reading/[id]`), and empty-state CTA to `/skills/reading`.
  - **Reading & Listening Error Tracker:** Question-type error breakdown + mistake log (Q#, prompt, your answer vs. `correct_answer`) across latest attempts per Reading/Listening test, with skill & question-type filters.
- **Deferred (`Soon`):** Study streak/activity charts, Writing/Speaking AI feedback logs (Milestone 4), live Listening practice links (Milestone 3), and manual "resolved" checkboxes (retaking a test resolves fixed mistakes automatically).

## 2. Verified Data & API Contract
- **Reused Contracts:**
  - `GET /api/auth/me` & `PATCH /api/auth/me` (`UserResponse` / `UserUpdate` in `backend/schemas/user_schemas.py`; `UserProfile` / `UserGoalsUpdate` in `frontend/types/user.ts`).
  - `GradingService._normalize_answer()` (`backend/services/grading_service.py`) for comparing `user_answers` against `Test.content["questions"]`.
- **Backend Gap (Zero-Migration Fix in Turn 1):**
  - `GET /api/submissions/me` returns `SubmissionResponse` without `test_title`, `skill_type`, `category`, `total_questions`, or wrong-question details.
  - Add `GET /api/submissions/me/dashboard` returning `{ history, error_summary, errors }` via `SubmissionRepo` `joinedload(Submission.test)` (reading/listening errors computed from latest submission per `test_id`).

## 3. Reuse & File Map (<200 lines/file)
- **Reuse:** `apiFetch` & `ApiError` (`frontend/lib/api/client.ts`), `useAuthStore` (`frontend/store/useAuthStore.ts`), `Navbar.tsx` (already links to `/dashboard`), `UserProfile` (`frontend/types/user.ts`).
- **Backend (Edit):** `backend/schemas/submission_schemas.py`, `backend/repo/submission_repo.py`, `backend/services/submission_service.py`, `backend/api/submission_api.py`, `backend/tests/test_api/test_submission_api.py`.
- **Frontend (Edit/Create):**
  - `frontend/types/submission.ts`, `frontend/types/user.ts` (edit)
  - `frontend/features/dashboard/api.ts`, `utils/dashboard.ts`, `hooks/useDashboard.ts`
  - `frontend/features/dashboard/components/{TargetGoalsCard,ExamScheduleCard,PracticeHistoryCard,ErrorTrackerCard,DashboardView}.tsx`
  - `frontend/app/dashboard/page.tsx` (`<35` lines)

## 4. Sequential Micro-Turns
- [ ] **Turn 1 (Backend):** Add `GET /api/submissions/me/dashboard` (schemas, `joinedload` repo query, error aggregation in `SubmissionService`, router + pytest coverage).
- [ ] **Turn 2 (Frontend Data Layer):** Extend `types/{submission,user}.ts` and create `features/dashboard/api.ts`, `utils/dashboard.ts`, and `hooks/useDashboard.ts`.
- [ ] **Turn 3 (Goals & Schedule UI):** Build `TargetGoalsCard.tsx` and `ExamScheduleCard.tsx` with inline/modal edit state and `PATCH /api/auth/me` persistence.
- [ ] **Turn 4 (History, Error Tracker & Page):** Build `PracticeHistoryCard.tsx`, `ErrorTrackerCard.tsx`, `DashboardView.tsx`, and `app/dashboard/page.tsx`.