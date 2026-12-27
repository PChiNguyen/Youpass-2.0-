# ROADMAP.md — YouPass 2.0 Incremental Milestones

Focused on keeping the core IELTS MVP clean, scalable, and verified before expanding to AI-graded skills.

---

## Milestone 1: Core Reading & Auth MVP *(Complete)*
- [x] Backend models, repos, services, and REST APIs (`auth`, `tests`, `submissions`)
- [x] Seed script (`backend/seed_tests.py`) with Reading & Listening sample tests
- [x] Clean frontend foundation (`types/`, `store/`, `lib/api/client.ts`, `Navbar.tsx`)
- [x] Email & Google Login (`features/auth/` + `/login`) + `/register` (`RegisterForm.tsx`)
- [x] Live Reading catalog with search, passage filters, pagination, and completed band badges
- [x] Split-pane Reading practice room + question renderers + auto-graded submission review
- [x] Student Dashboard (`features/dashboard/` + `/dashboard`) for target band goals, exam countdown, history, and error tracker

---

## Milestone 2: MVP Hardening & Band Accuracy *(Complete)*
- [x] Test-length awareness in `backend/services/grading_service.py` (`None` band for `< 40`-question drills; `4.5–9.0` scale for `>= 40` tests)
- [x] Server-side `category`, search `q`, `completion_status`, and pagination (`skip`, `limit <= 100`) on `GET /api/tests/`
- [x] Strip `correct_answer` (and Listening `transcript`) from public `GET /api/tests/{test_id}`; return `review_items` on submissions
- [x] Fix Submission IDOR (`user_id == current_user.id`), admin test write gating, fail-open `RateLimiter`, pure `exception_handlers.py`, and Alembic-only schema management
- [ ] **TODO:** Refine `GradingService.convert_raw_to_band()` if separate Cambridge Listening vs. Reading cutoffs are needed

---

## Milestone 3: Expand to Listening Skill & Option C Shared Shell *(Complete)*
- [x] Centralized skill registry (`frontend/lib/skills/config.ts`) and composable `PracticeShell.tsx`
- [x] Organized `frontend/features/practice/components/` into `shared/`, `reading/`, and `listening/`
- [x] Config-driven `SkillsSidebar.tsx`, `SkillCatalog.tsx`, `TestCard.tsx`, and Dashboard Listening `Retake` / `Retry` links
- [x] Listening catalog routes (`/skills/listening`, `/full-test`, `/part1`–`/part4`) + 5 Listening seed JSONs (`Part 1`–`Part 4` & 40-question `Full Test`)
- [x] `AudioPlayerBar.tsx` (with empty/error fallback), `ListeningPracticeView.tsx`, `/practice/listening/[id]`, and `e2e/listening-flow.spec.ts`
- [ ] **TODO:** Attach real hosted HTTPS MP3 URLs to Listening `audio_url` fields (object storage / CDN, never DB blobs)
- [ ] **TODO:** Optional `table_completion` structured grid schema & renderer, source/question-type filters, and post-submit `transcript` review

---

## Milestone 4: Writing & Speaking (Async AI Grading)
- [ ] **TODO:** Replace stub in `backend/workers/tasks.py` and wire Celery + Gemini (`AIService`) for Writing Task 1/2 & Speaking rubric scoring
- [ ] **TODO:** Build Writing workspace (`WritingPracticeView` inside `PracticeShell` + word-counting essay editor + AI feedback view)
- [ ] **TODO:** Build Speaking workspace (cue card + browser `MediaRecorder` audio capture)
- [ ] **TODO:** Implement Reading tools sidebar (text Highlight `H` and Vocabulary lookup `T`)