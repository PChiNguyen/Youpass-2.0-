# ARCHITECTURE.md — YouPass 2.0 System Architecture

**Status:** Active MVP (Authentication, Paginated Reading Catalog, Single-Passage & 40-Question Full Reading Practice, and Auto-Graded Submissions).
*Note: Items marked `TODO` are planned or awaiting migration and do not yet exist in the active build.*

---

## 1. High-Level Overview

YouPass 2.0 is a monorepo with a decoupled REST backend and Next.js App Router frontend:
- **`backend/`** — Python / FastAPI REST API backed by PostgreSQL (SQLAlchemy + Alembic), JWT authentication, and automated IELTS Reading/Listening band grading.
- **`frontend/`** — Next.js 16 (App Router), TypeScript, Tailwind CSS v4, and Zustand for client auth persistence.

---

## 2. Backend Architecture (`backend/`)

### Directory Map (Verified)
```text
backend/
├── main.py                         # FastAPI app, CORS, router registration, / and /health
├── seed_tests.py                   # Idempotent JSON/JSONL importer under data/tests/ (via upsert_by_slug)
├── create_user.py                  # Helper script to seed an initial test user
├── check_models.py                 # Utility script to list available Gemini models
├── pyproject.toml                  # Ruff (E,F,I,B,UP,C90 max-complexity=12) & Mypy configuration
├── alembic/                        # Database schema migrations (incl. 6e2f2b236751_add_test_catalog_fields)
├── data/tests/reading/             # Seed JSONs (bees-on-guard, designing-cooler-cities, in-search-of-the-visual-learner, full-reading-simulation-01, booking-a-hotel-room)
├── core/
│   ├── config.py                   # Pydantic Settings (.env / .env.test)
│   ├── security.py                 # bcrypt password hashing + JWT create_access_token
│   ├── exceptions.py               # AppException, ResourceNotFoundError, ConflictError, DatabaseValidationError, ThirdPartyServiceError
│   ├── exception_handlers.py       # Maps domain exceptions to JSON responses (+ optional AI suggestion)
│   ├── redis.py                    # Redis client helper
│   ├── celery_app.py               # Celery worker config (broker/backend via REDIS_URL)
│   ├── rate_limiter.py             # Redis-backed RateLimiter dependency (unused by routes)
│   ├── cache_decorator.py          # Reusable Redis cache/invalidation decorators (unused by routes)
│   └── lock_decorator.py           # Redis distributed lock decorator (unused by routes)
├── db/
│   ├── base.py                     # SQLAlchemy DeclarativeBase
│   ├── session.py                  # SQLAlchemy engine & Sessionlocal / get_db()
│   └── models/
│       ├── user.py                 # User (id, email, full_name, password, avatar_url, target_*, exam_date)
│       ├── test.py                 # Test (id, slug, title, skill_type Enum, category, is_published, created_at, content JSON/JSONB)
│       └── submission.py           # Submission (id, user_id, test_id, user_answers JSONB, raw_score, achieved_band, submitted_at)
├── schemas/
│   ├── auth_schemas.py             # Token, TokenPayload, LoginRequest, GoogleLoginRequest
│   ├── user_schemas.py             # UserRegister, UserCreate, UserUpdate, UserResponse
│   ├── test_content_schemas.py     # TestMetaSchema, TestPassageSchema, QuestionGroupSchema, TestQuestionSchema, TestContentSchema
│   ├── test_schemas.py             # TestCreate, TestUpdate, TestResponse, TestSummaryResponse, PaginatedTestSummaryResponse
│   ├── submission_schemas.py       # SubmissionCreate, SubmissionUpdate, SubmissionResponse
│   └── ai_schemas.py               # AIExplanationSchema, PayloadDetail
├── repo/
│   ├── user_repo.py                # UserRepo
│   ├── test_repo.py                # TestRepo (CRUD + list_paginated + upsert_by_slug)
│   └── submission_repo.py          # SubmissionRepo
├── services/
│   ├── user_service.py             # UserService (registration, Google upsert, profile updates)
│   ├── test_service.py             # TestService (CRUD + paginated catalog summaries)
│   ├── grading_service.py          # GradingService (raw score match + 40-question band scale; None for <40 drills)
│   ├── submission_service.py       # SubmissionService (auto-grades via GradingService + persists)
│   └── ai_service.py               # AIService (Gemini fallback wrapper for error diagnostics)
├── api/
│   ├── deps.py                     # OAuth2PasswordBearer + get_current_user
│   ├── auth.py                     # /api/auth/*
│   ├── test_api.py                 # /api/tests/*
│   └── submission_api.py           # /api/submissions/*
├── workers/
│   └── tasks.py                    # health_ping_task (placeholder for Milestone 4 async AI grading)
└── tests/                          # Pytest suite (SQLite test DB via conftest.py & TESTING=1)
```

### Active API Endpoints
| Prefix | File | Endpoints | Auth |
| :--- | :--- | :--- | :--- |
| `/api/auth` | `backend/api/auth.py` | `POST /register`, `POST /login`, `POST /google-login`, `GET /me`, `PATCH /me` | `/me` requires Bearer JWT |
| `/api/tests` | `backend/api/test_api.py` | `GET /` (`skill_type`, `category`, `q`, `skip`, `limit` → `PaginatedTestSummaryResponse`), `GET /{test_id}`, `POST /`, `PATCH /{test_id}`, `DELETE /{test_id}` | `POST`, `PATCH`, `DELETE` require Bearer JWT |
| `/api/submissions` | `backend/api/submission_api.py` | `POST /`, `GET /me`, `GET /{submission_id}`, `DELETE /{submission_id}` | All require Bearer JWT |
| `/` & `/health` | `backend/main.py` | `GET /`, `GET /health` | Public |

### `Test.content` JSON Contract
Validated by `TestContentSchema` (`backend/schemas/test_content_schemas.py`) for both the frontend renderer and `GradingService.calculate_raw_score()`:
- `meta`: `{ attempts_count, duration_minutes, cover_gradient, question_types[] }`
- `passage` *(Single-passage Reading)*: `{ id?, label?, title, paragraphs[] }`
- `passages` *(Multi-passage Full Test)*: `[{ id, label?, title, paragraphs[] }]` (each `question_groups[]` item must specify a valid `passage_id`)
- `audio_url` / `transcript` *(Listening)*
- `question_groups`: `[{ id, passage_id?, title, type, instructions, question_ids[] }]`
- `questions`: flat array `[{ id, number, type, prompt, options?, correct_answer }]`

---

## 3. Frontend Architecture (`frontend/`)

### Directory Map (Current Rebuilt Structure)
```text
frontend/
├── next.config.ts                  # cacheComponents: true, partialPrefetching: true, allowedDevOrigins
├── tsconfig.json                   # Strict TS + "@/*": ["./*"] path alias
├── eslint.config.mjs               # Strict ESLint: no-explicit-any, no-alert, max-lines: 200, no deep relative imports
├── playwright.config.ts            # Playwright E2E configuration (e2e/)
├── types/                          # Domain interfaces mirroring backend/schemas/
│   ├── test.ts                     # SkillType, QuestionType, TestMeta, TestPassage, TestSummaryItem, PaginatedTestSummaryResponse, TestItem, TestContent, QuestionGroup, TestQuestion
│   ├── user.ts                     # UserProfile, UserGoalsUpdate
│   └── submission.ts               # SubmissionItem, SubmissionCreatePayload
├── store/
│   └── useAuthStore.ts             # Zustand store persisted to localStorage ("youpass-auth-storage")
├── lib/
│   ├── api/client.ts               # API_BASE_URL, ApiError, apiFetch<T>()
│   └── utils/format.ts             # formatDuration(totalSeconds) -> "HH:MM:SS"
├── components/
│   └── Navbar.tsx                  # Persistent top nav (hidden on /practice/* routes)
├── features/
│   ├── auth/
│   │   ├── api.ts                  # loginWithEmail(), loginWithGoogle()
│   │   ├── hooks/useLoginAuth.ts   # Email/Google auth state & redirect
│   │   └── components/             # LoginBanner, LoginForm, SocialLogins, LoginView
│   ├── skills/
│   │   ├── api.ts                  # getTestsBySkill() (paginated), getMySubmissions()
│   │   ├── hooks/useSkillCatalog.ts# Server-side search/category/pagination + user completed badges
│   │   └── components/             # ReadingCatalog, CatalogFilterBar, CatalogPagination, TestCard
│   └── practice/
│       ├── api.ts                  # getTestById(), submitTestAnswers()
│       ├── utils/reading.ts        # Pure helpers: normalizeTestPassages(), normalizeAnswer(), isAnswerCorrect(), buildGuestSubmission(), localStorage draft helpers
│       ├── hooks/
│       │   ├── usePracticeTools.ts # fontSize, showNotes, notesText, 'N' shortcut, resetTools
│       │   ├── useTestSubmission.ts# Confirm modal, API submit, guest preview, resetSubmission
│       │   └── useReadingPractice.ts # Test load + draft restore, timer, answers dict, jumpToQuestion, retake
│       └── components/             # ReadingPracticeView, ReadingSplitWorkspace, PracticeHeader, PracticeFooter, PracticeToolsSidebar, SubmitConfirmModal, QuestionItem, QuestionChoiceInputs, QuestionTextInputs, SubmissionResultView, AnswerReviewList
├── app/                            # Next.js App Router (thin routes & layouts)
│   ├── globals.css
│   ├── layout.tsx                  # Wraps <Navbar /> in <Suspense>
│   ├── page.tsx                    # Landing homepage (/)
│   ├── login/page.tsx              # Renders <LoginView />
│   ├── skills/
│   │   ├── layout.tsx              # Sidebar layout for /skills/*
│   │   ├── page.tsx                # /skills hub
│   │   └── reading/                # /skills/reading + full-test/passage1/passage2/passage3
│   └── practice/
│       └── reading/[id]/page.tsx   # Server Component awaiting params inside <Suspense> -> <ReadingPracticeView />
└── e2e/
    └── reading-flow.spec.ts        # Playwright smoke tests (Bees on guard drill + 40-question Full Test)
```

### Question Rendering Strategy (`QuestionItem.tsx`)
`QuestionItem.tsx` dispatches by `question.type` to `QuestionChoiceInputs.tsx` and `QuestionTextInputs.tsx`, normalizing every user answer into a `string` inside `answers: Record<string, string>` (compatible with `GradingService`):
- `true_false_not_given`, `yes_no_not_given`, `multiple_choice` → Radio options (`multiple_choice` extracts option key e.g. `"B"` from `"B. ..."`).
- `multiple_choice_many` → Checkboxes serialized as sorted comma-separated keys (e.g. `"A,C"`).
- `gap_filling`, `sentence_completion`, `summary_completion` → Splits prompt on `_____` to render inline `<input>` blanks.
- `matching_information`, `matching_headings`, `matching_features` → `<select>` dropdown extracting option key.

---

## 4. Core End-to-End Data Flow (Reading MVP)

1. **Auth:** User submits credentials on `/login` → `useLoginAuth` calls `loginWithEmail` (`POST /api/auth/login`) → backend verifies bcrypt hash and returns JWT `access_token` → saved in `useAuthStore` (`localStorage`).
2. **Catalog:** User visits `/skills/reading` (or `/skills/reading/full-test`) → `useSkillCatalog` fetches paginated summaries via `GET /api/tests/` (`skill_type`, `category`, `q`, `skip`, `limit`) and user history (`GET /api/submissions/me` if logged in) → `TestCard` renders each test with `<Link href="/practice/reading/<id>">`.
3. **Practice & Drafts:** User clicks a card → `app/practice/reading/[id]/page.tsx` resolves `id` inside `<Suspense>` → `useReadingPractice` fetches `GET /api/tests/{id}`, normalizes single/multi-passage tests via `normalizeTestPassages()`, restores any `localStorage` draft, and runs the countdown timer + `usePracticeTools`.
4. **Submit & Grade:** User clicks **Finish** → `useTestSubmission` calls `submitTestAnswers` (`POST /api/submissions/` with `{ test_id, user_answers }` + Bearer token) → `SubmissionService` grades via `GradingService` (`achieved_band = None` for `< 40` drills, `4.5–9.0` for `>= 40` tests) and stores the `Submission` row → `SubmissionResultView` + `AnswerReviewList` render the score, band, and passage-filtered answer review.

---

## 5. Known Gaps & Explicit `TODO` Items
- **TODO — Dashboard Restoration:** `frontend/app/dashboard/` existed prior to the frontend reset; it needs to be rebuilt cleanly under `frontend/features/dashboard/` + `frontend/app/dashboard/page.tsx` (consuming `GET /api/auth/me`, `PATCH /api/auth/me`, and `GET /api/submissions/me`).
- **TODO — Registration Page:** `LoginView.tsx` links to `/register`, and `POST /api/auth/register` exists on the backend, but `frontend/app/register/page.tsx` is not yet built.
- **TODO — Listening / Writing / Speaking:** `backend/seed_tests.py` already includes 1 Listening test (`booking-a-hotel-room.json`), and `types/test.ts` supports `audio_url`/`transcript`, but `frontend/app/skills/{listening,writing,speaking}/` and `frontend/app/practice/{listening,writing,speaking}/[id]/` are not yet implemented in the rebuilt frontend.
- **TODO — Security & Backend Hardening:** Strip `correct_answer` from public `GET /api/tests/{test_id}` responses, enforce `submission.user_id == current_user.id` ownership checks in `backend/api/submission_api.py`, add role protection on test mutations (`backend/api/test_api.py`), and remove synchronous `AIService` calls from `core/exception_handlers.py`.