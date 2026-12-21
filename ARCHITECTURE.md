# ARCHITECTURE.md — YouPass 2.0 System Architecture

**Status:** Hardened Reading & Dashboard MVP (Auth + `/register` + Verified Google OAuth, Paginated Reading Catalog with Server-Side Completion Filters, Single-Passage & 40-Question Full Reading Practice, Option B Auto-Graded Submissions with `review_items`, and Student Dashboard).
*Note: Items marked `TODO` are planned for upcoming milestones and do not yet exist in the active build.*

---

## 1. High-Level Overview

YouPass 2.0 is a monorepo with a decoupled REST backend and Next.js App Router frontend:
- **`backend/`** — Python / FastAPI REST API backed by PostgreSQL (SQLAlchemy + Alembic), JWT authentication with `role` RBAC, Redis-backed fail-open rate limiting, and automated IELTS Reading/Listening band grading.
- **`frontend/`** — Next.js 16 (App Router, `cacheComponents: true`), TypeScript, Tailwind CSS v4, and Zustand v5 for client auth persistence.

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
│   └── listening/                  # booking-a-hotel-room (ready for Milestone 3 UI)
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
│   ├── test_content_schemas.py     # TestContentSchema + TestQuestionPublicSchema / TestContentPublicSchema (strips correct_answer)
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
│   ├── grading_service.py          # GradingService (normalize_answer, is_correct, format_answer, 40-Q band scale)
│   ├── submission_service.py       # SubmissionService (IDOR-safe *_for_user, review_items, lean dashboard & best-scores)
│   └── ai_service.py               # AIService (Gemini fallback wrapper with explicit HTTP timeout, Milestone 4)
├── api/
│   ├── deps.py                     # get_current_user (UUID-guarded), get_optional_current_user, require_admin
│   ├── auth.py                     # /api/auth/* (rate-limited, google-auth aud + email_verified verification)
│   ├── test_api.py                 # /api/tests/* (admin write gates, public TestPublicResponse)
│   └── submission_api.py           # /api/submissions/* (rate-limited POST, IDOR-safe GET/DELETE, /me/best-scores, /me/dashboard)
└── tests/                          # Pytest suite (SQLite test DB via conftest.py & TESTING=1)


frontend/
├── next.config.ts                  # cacheComponents: true, partialPrefetching: true
├── tsconfig.json                   # Strict TS + "@/*": ["./*"] path alias
├── eslint.config.mjs               # Strict ESLint: no-explicit-any, no-alert, max-lines: 250, no deep relative imports
├── playwright.config.ts            # Playwright E2E configuration with webServer (e2e/)
├── types/                          # test.ts (no correct_answer), user.ts, submission.ts (SubmissionDetailItem, Dashboard types)
├── store/useAuthStore.ts           # Zustand store persisted to localStorage ("youpass-auth-storage")
├── lib/                            # api/client.ts (apiFetch, ApiError), utils/format.ts
├── components/Navbar.tsx           # Persistent top nav + mobile drawer (hidden on /practice/*)
├── features/
│   ├── auth/                       # Login + Register APIs, safe ?next= redirect, LoginForm, RegisterForm, LoginView, RegisterView
│   ├── dashboard/                  # DashboardView, TargetGoalsCard, ExamScheduleCard, PracticeHistoryCard, ErrorTrackerCard, useDashboard
│   ├── skills/                     # SkillCatalog (parameterized by skillType), CatalogFilterBar, CatalogPagination, TestCard, useSkillCatalog
│   └── practice/                   # ReadingPracticeView, ReadingSplitWorkspace, PracticeHeader, PracticeFooter, PracticeToolsSidebar, SubmitConfirmModal (Option B), SubmissionResultView, AnswerReviewList (review_items), QuestionItem
└── app/                            # Thin App Router routes: /, /login, /register, /dashboard, /skills/*, /practice/reading/[id], error.tsx, not-found.tsx