# Feature Spec: Listening Practice & Catalog (`listening-practice`)

## 1. MVP Scope vs. Deferred (`Soon`)
- **Build Now (MVP):**
  - Listening Catalog (`/skills/listening`, `/full-test`, `/part1`–`/part4`) + expandable `Listening` sidebar in `app/skills/layout.tsx` (main parts only, matching screenshot).
  - Single-column Listening Practice Room (`/practice/listening/[id]`): `Part 1`–`Part 4` banner, header audio player (play/pause, seek, speed, duration, missing/error fallback), notes scratchpad, footer part/question jumper, Option B submit & review.
  - Enable Listening `Retake` / `Retry` links in Dashboard (`PracticeHistoryCard`, `ErrorTrackerCard`).
- **Deferred (`Soon`):** `Nguồn đề` (Collect/Simulation source filter), `Loại câu hỏi` filter, `Dictation` mode, structured `table_completion` grid schema/renderer, per-group bookmarks, and post-submit `transcript` review.

## 2. Verified Data & API Contract
- **Reused (Zero DB Migration):**
  - `SkillType.LISTENING = "listening"` (`db/models/test.py`); `GradingService` already scores `"listening"`.
  - `GET /api/tests/?skill_type=listening&category=...&q=...&completion_status=...&skip=...&limit=...` (`PaginatedTestSummaryResponse`).
  - `GET /api/tests/{test_id}` (`TestPublicResponse`, already exposes `audio_url`, `passages`, `question_groups`, `questions`).
  - `POST /api/submissions/`, `GET /api/submissions/{id}`, `GET /api/submissions/me/best-scores`, `GET /api/submissions/me/dashboard`.
- **Backend Gaps (Fix in Turn 1):**
  - `TestContentPublicSchema` exposes `transcript` on public `GET /api/tests/{id}`—strip it so students cannot read the audio script during a test.
  - `data/tests/listening/booking-a-hotel-room.json` uses `"Section 1"` and `"audio_url": ""`—standardize to `"Part 1"` and add `Part 2`–`Part 4` + 40-Q `Full Test` seeds (reuse `passages` array with `label: "Part N"`).
  - *MVP Shortcut:* `GradingService.convert_raw_to_band()` shares Reading cutoffs for Listening (refine later if exact Cambridge Listening cutoffs are needed).

## 3. MVP Baseline & Scalability Check
- **AuthZ:** Public read on published tests only (no `correct_answer` or `transcript`); `POST/PATCH/DELETE /api/tests/*` require `require_admin` (`403`); submissions require `get_current_user`, ownership check (`404` IDOR), and rate limit (`20/60s`). Option B blocks guest grading.
- **Pagination / Indexes / Payload:** Server-side `skip`/`limit <= 100` and `category`/`q`/`completion_status` filters; existing indexes on `tests(skill_type, category, slug, is_published, created_at)` and `submissions(user_id, submitted_at)`; lean `TestSummaryResponse` (no `content` JSONB on catalog cards); zero N+1 queries.
- **Media & Boundaries:** Store external HTTPS URLs (or dev `/audio/*.mp3` paths) in `audio_url`—never binary audio blobs in Postgres; `<audio preload="metadata">` with explicit empty/error fallback + Retry; zero AI calls in Listening grading.
- **UI Safety (4 States):** `Loading`, `Empty`, `Error` (with Retry), and `Success` on catalog, room, and player; disabled `Submit & Grade` double-submit guard (`submitting`); `localStorage` drafts (immediate on answers/notes/part change, `10s` + `beforeunload` for timer).

## 4. Reuse & File Map (<200 lines/file)
- **Reuse:** `SkillCatalog`, `TestCard`, `CatalogFilterBar`, `CatalogPagination`, `QuestionItem`, `QuestionChoiceInputs`, `QuestionTextInputs`, `SubmitConfirmModal`, `SubmissionResultView`, `AnswerReviewList`, `PracticeToolsSidebar`, `apiFetch`, `useAuthStore`.
- **Backend Edit/Create:** `schemas/test_content_schemas.py`, `tests/test_api/test_test_api.py`, `data/tests/listening/*.json`.
- **Frontend Refactor (Option B):** `features/practice/utils/reading.ts` → `practice.ts` (draft key `youpass-${skillType}-draft-${testId}` + `normalizeTestSections`), `useReadingPractice.ts` → `useTestPractice.ts`, `PracticeHeader.tsx` (+`audioSlot`, `showFontToggle`), `PracticeFooter.tsx` (fix type import + `Part`/`Passage` labels), `SubmissionResultView.tsx` (skill-aware drill note).
- **Frontend Edit:** `SkillCatalog.tsx` & `TestCard.tsx` (`Part 1`–`Part 4`), `app/skills/layout.tsx`, `PracticeHistoryCard.tsx`, `ErrorTrackerCard.tsx`.
- **Frontend Create:** `features/skills/components/SkillsSidebar.tsx`, `features/practice/components/AudioPlayerBar.tsx`, `features/practice/components/ListeningPracticeView.tsx`, `app/practice/listening/[id]/page.tsx` (`<Suspense>`), `app/skills/listening/{page,full-test,part1,part2,part3,part4}/page.tsx`.

## 5. Sequential Micro-Turns
- [ ] **Turn 1 (Backend Privacy & Listening Seeds):** Strip `transcript` from `TestContentPublicSchema`, assert in `test_test_api.py`, change `booking-a-hotel-room.json` to `"Part 1"`, and add `Part 2`–`Part 4` + 40-Q `Full Test` Listening JSON seeds.
- [ ] **Turn 2 (Shared Practice Refactor — split 2A/2B):** `2A`: extract `utils/practice.ts` + `hooks/useTestPractice.ts` and update `ReadingPracticeView.tsx`. `2B`: add `audioSlot`/`showFontToggle` to `PracticeHeader.tsx` and update `PracticeFooter.tsx` + `SubmissionResultView.tsx`.
- [ ] **Turn 3 (Listening Catalog, Sidebar & Dashboard — split 3A/3B):** `3A`: switch Listening defaults/badges to `Part 1`–`Part 4` (`SkillCatalog`, `TestCard`), extract `SkillsSidebar.tsx`, slim `app/skills/layout.tsx`. `3B`: add `/skills/listening/*` thin pages + enable Listening links in `PracticeHistoryCard`/`ErrorTrackerCard`.
- [ ] **Turn 4 (Audio Player, Practice Room & E2E):** Build `AudioPlayerBar.tsx`, `ListeningPracticeView.tsx`, and `app/practice/listening/[id]/page.tsx` (`<Suspense>`), plus Playwright E2E covering player fallback, Part switching, Option B submit, and dashboard persistence.