# ARCHITECTURE.md — YouPass 2.0 System Architecture

**Status:** Reading, Listening & Dashboard MVP (Option C Shared `PracticeShell` + `lib/skills/config.ts` Registry, Auth + `/register` + Verified Google OAuth, Paginated Reading/Listening Catalogs with Server-Side Completion Filters, Public `correct_answer` & `transcript` Stripping, Option B Auto-Graded Submissions with `review_items`, and Student Dashboard).
*Note: Items marked `TODO` are planned for upcoming milestones and do not yet exist in the active build.*

---

## 1. High-Level Overview

YouPass 2.0 is a monorepo with a decoupled REST backend and Next.js App Router frontend:
- **`backend/`** — Python / FastAPI REST API backed by PostgreSQL (SQLAlchemy + Alembic), JWT authentication with `role` RBAC, Redis-backed fail-open rate limiting, and automated IELTS Reading/Listening band grading.
- **`frontend/`** — Next.js 16 (App Router, `cacheComponents: true`), React 19, TypeScript (`strict: true`), Tailwind CSS v4, and Zustand v5 for client auth persistence.

---

## 2. Backend Architecture (`backend/`)

### Directory Map (Verified)
```text
backend/
├── main.py                         # FastAPI app, env CORS, router registration, / and DB-aware /health
├── start.sh                        # Runs `alembic upgrade head`, optional Celery (if REDIS_URL), Uvicorn
├── seed_tests.py                   # Idempotent JSON/JSONL importer under data/tests/ (via upsert_by_slug)
├── pyproject.toml                  # Ruff (E,F,I,B,UP,C90 max-complexity=12) & Mypy configuration
├── alembic/                        # Schema migrations (linear head: c84f4b26664d_add_user_role_and_submission_indexes)
├── data/tests/
│   ├── reading/                    # bees-on-guard, designing-cooler-cities, in-search-of-the-visual-learner, full-reading-simulation-01
│   └── listening/                  # booking-a-hotel-room (Part 1), campus-library-tour (Part 2), study-group-project (Part 3), urban-trees-lecture (Part 4), full-listening-simulation-01 (40-Q Full Test)
├── core/
│   ├── config.py                   # Pydantic Settings (required SECRET_KEY >=16, GOOGLE_CLIENT_ID, BACKEND_CORS_ORIGINS)
│   ├── security.py                 # bcrypt password hashing + JWT create_access_token
│   ├── exceptions.py               # AppException, ResourceNotFoundError, ConflictError, DatabaseValidationError, ThirdPartyServiceError
│   ├── exception_handlers.py       # Maps domain exceptions to clean {"detail": ...} JSON responses
│   ├── redis.py                    # Redis client helper
│   ├── rate_limiter.py             # Proxy-aware RateLimiter (TESTING=1 bypass, RedisError fail-open)
│   ├── celery_app.py               # Celery worker config (Milestone 4)
│   ├── cache_decorator.py          # Deferred Redis cache decorators (unused by routes)
│   └── lock_decorator.py           # Deferred Redis lock decorator (unused by routes)
├── db/
│   ├── base.py                     # SQLAlchemy DeclarativeBase
│   ├── session.py                  # SQLAlchemy engine & Sessionlocal / get_db()
│   └── models/
│       ├── user.py                 # User (id, email, full_name, role, password, avatar_url, target_*, exam_date)
│       ├── test.py                 # Test (id, slug, title, skill_type Enum, category, is_published, created_at, content JSON/JSONB)
│       └── submission.py           # Submission (id, user_id, test_id [indexed], user_answers, raw_score, achieved_band, submitted_at + composite index)
├── schemas/
│   ├── auth_schemas.py             # Token, TokenPayload, LoginRequest, GoogleLoginRequest
│   ├── user_schemas.py             # Bounded UserRegister, UserCreate, UserUpdate (no email/role), UserResponse
│   ├── test_content_schemas.py     # TestContentSchema + TestQuestionPublicSchema / TestContentPublicSchema (strips correct_answer and Listening transcript)
│   ├── test_schemas.py             # TestCreate, TestUpdate, TestResponse, TestPublicResponse, TestSummaryResponse, PaginatedTestSummaryResponse
│   ├── submission_schemas.py       # Bounded SubmissionCreate, SubmissionResponse, SubmissionDetailResponse (review_items), BestScoreSummary, Dashboard schemas
│   └── ai_schemas.py               # AIExplanationSchema, PayloadDetail
├── repo/
│   ├── user_repo.py                # UserRepo (supports explicit None clearing on nullable profile fields)
│   ├── test_repo.py                # TestRepo (CRUD + list_paginated w/ completion_status + get_contents_by_ids + upsert_by_slug)
│   └── submission_repo.py          # SubmissionRepo (dashboard metadata projection + GROUP BY best-scores)
├── services/
│   ├── user_service.py             # UserService (registration, authenticate_user, Google upsert, profile updates)
│   ├── test_service.py             # TestService (CRUD, published_only public reads, paginated catalog summaries)
│   ├── grading_service.py          # GradingService (normalize_answer, is_correct, format_answer, 40-Q band scale for reading & listening)
│   ├── submission_service.py       # SubmissionService (IDOR-safe *_for_user, review_items, lean dashboard & best-scores)
│   └── ai_service.py               # AIService (Gemini fallback wrapper with explicit HTTP timeout, Milestone 4)
├── api/
│   ├── deps.py                     # get_current_user (UUID-guarded), get_optional_current_user, require_admin
│   ├── auth.py                     # /api/auth/* (rate-limited, google-auth aud + email_verified verification)
│   ├── test_api.py                 # /api/tests/* (admin write gates, public TestPublicResponse)
│   └── submission_api.py           # /api/submissions/* (rate-limited POST, IDOR-safe GET/DELETE, /me/best-scores, /me/dashboard)
├── workers/
│   └── tasks.py                    # Minimal health_ping_task stub (Milestone 4 async AI grading)
└── tests/                          # Pytest suite (SQLite test DB via conftest.py & TESTING=1)
```

---

## 3. Frontend Architecture (`frontend/`)

### Directory Map (Verified — Option C)
```text
frontend/
├── app/
│   ├── layout.tsx                  # Root layout (<Suspense> around Navbar)
│   ├── globals.css                 # Tailwind v4 global styles
│   ├── page.tsx                    # Landing page
│   ├── error.tsx                   # Global error boundary with Retry
│   ├── not-found.tsx               # Custom 404 page
│   ├── login/page.tsx              # <Suspense> wrapper -> LoginView
│   ├── register/page.tsx           # <Suspense> wrapper -> RegisterView
│   ├── dashboard/page.tsx          # <Suspense> wrapper -> DashboardView
│   ├── skills/
│   │   ├── layout.tsx              # Server Component wrapping <SkillsSidebar /> in <Suspense>
│   │   ├── page.tsx                # Skills library landing
│   │   ├── reading/                # Thin SkillCatalog routes (page, full-test, passage1..3)
│   │   └── listening/              # Thin SkillCatalog routes (page, full-test, part1..4)
│   └── practice/
│       ├── reading/[id]/page.tsx   # <Suspense> loader -> ReadingPracticeView
│       └── listening/[id]/page.tsx # <Suspense> loader -> ListeningPracticeView
├── components/
│   └── Navbar.tsx                  # Responsive navbar with mobile drawer (hidden on /practice/*)
├── lib/
│   ├── api/client.ts               # Native fetch wrapper (apiFetch) & ApiError
│   ├── skills/config.ts            # Single skill registry (labels, unitLabel, categories, enabled, badgeClass, hrefs)
│   └── utils/format.ts             # Duration formatter
├── store/
│   └── useAuthStore.ts             # Zustand JWT store persisted in localStorage
├── types/
│   ├── user.ts                     # UserProfile, UserGoalsUpdate, UserProfileUpdate
│   ├── test.ts                     # SkillType, QuestionType, TestSummaryItem, PaginatedTestSummaryResponse, TestItem
│   └── submission.ts               # Submission*, SubmissionReviewItem, DashboardSubmissionsResponse
├── features/
│   ├── auth/
│   │   ├── api.ts                  # registerWithEmail, loginWithEmail, loginWithGoogle, getSafeRedirectPath
│   │   ├── hooks/useLoginAuth.ts
│   │   └── components/             # LoginBanner, LoginForm, LoginView, RegisterForm, RegisterView, SocialLogins
│   ├── dashboard/
│   │   ├── api.ts                  # getMyProfile, updateMyProfile, getDashboardSubmissions
│   │   ├── utils/dashboard.ts      # Band options, date countdown & label formatters
│   │   ├── hooks/useDashboard.ts
│   │   └── components/             # DashboardView, TargetGoalsCard, ExamScheduleCard, PracticeHistoryCard, ErrorTrackerCard
│   ├── skills/
│   │   ├── api.ts                  # getTestsBySkill, getMyBestScores
│   │   ├── hooks/useSkillCatalog.ts
│   │   └── components/             # SkillsSidebar, SkillCatalog, CatalogFilterBar, CatalogPagination, TestCard
│   └── practice/
│       ├── api.ts                  # getTestById, submitTestAnswers
│       ├── utils/practice.ts       # Skill-aware drafts (`youpass-${skillType}-draft-${testId}`) & normalizeTestSections
│       ├── hooks/                  # useTestPractice, useTestSubmission, usePracticeTools
│       └── components/
│           ├── shared/             # PracticeShell, PracticeHeader (headerCenter slot), PracticeFooter, PracticeToolsSidebar, QuestionItem, QuestionChoiceInputs, QuestionTextInputs, SubmitConfirmModal, SubmissionResultView, AnswerReviewList
│           ├── reading/            # ReadingPracticeView, ReadingSplitWorkspace
│           └── listening/          # ListeningPracticeView, AudioPlayerBar (empty/error/retry fallback)
└── e2e/
    ├── reading-flow.spec.ts        # Reading drill + 40-Q Full Test + Dashboard E2E
    └── listening-flow.spec.ts      # Listening Part 1 + 40-Q Full Test + Dashboard Retake E2E
```

---

## 4. Key Contracts & Safety Guardrails

1. **Public Read Privacy (Option B):** Unauthenticated `GET /api/tests/{id}` uses `TestContentPublicSchema` (`extra="ignore"`), stripping both `correct_answer` and Listening `transcript`. Guests cannot grade locally; `POST /api/submissions/` requires JWT auth and returns flattened `review_items`.
2. **AuthZ & Isolation:** `POST/PATCH/DELETE /api/tests/*` require `require_admin` (`403` for students); `GET/DELETE /api/submissions/{id}` enforce `submission.user_id == current_user.id` (`404` on mismatch).
3. **Composable Skill Architecture:** Adding a new skill reuses `lib/skills/config.ts` (catalog, sidebar, badge styles, Dashboard links) and `PracticeShell.tsx` (loading, error, header/audio slot, section tabs, notes, footer, submit modal, review screen).
4. **Draft Persistence & Media:** In-progress answers persist locally under `youpass-${skillType}-draft-${testId}` (saved immediately on edit, plus `10s` + `beforeunload` timer checkpoints). Audio uses external HTTPS URLs in `audio_url`—never binary blobs in Postgres.
5. **Next.js 16 `cacheComponents: true`:** Any `'use client'` tree using `usePathname()` / `useSearchParams()` (`Navbar`, `SkillsSidebar`, `LoginView`, `RegisterView`) and any `async` dynamic `params` page must stay wrapped in `<Suspense>`.

---

## 5. Known `TODO`s (Not Built Yet)

- **Listening audio assets:** Upload real MP3 files to object storage/CDN and populate `audio_url` in `backend/data/tests/listening/*.json`.
- **Listening enhancements:** Optional `table_completion` structured grid schema/renderer, source/question-type filters, post-submit `transcript` review, and separate Cambridge Listening vs. Reading band cutoffs in `GradingService`.
- **Catalog scalability (post-MVP):** Project `meta` / `question_count` in SQL (or add a dedicated column) once the `tests` table grows large.
- **Milestone 4 (Writing & Speaking):** Async Celery + Gemini AI grading (`backend/workers/tasks.py`), Writing essay workspace, Speaking `MediaRecorder` workspace, and Reading Highlight/Dictionary tools.