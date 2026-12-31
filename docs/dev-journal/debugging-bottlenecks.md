# Debugging Bottlenecks (30-Second Map)

## 1. The 4-Line Map
- **API request/response wrong?** → `features/<x>/api.ts` (or FastAPI `schemas/` + `api/`)
- **Data math / formatting / draft saving wrong?** → `features/<x>/utils/`
- **Stuck loading / wrong redirect / nothing updates?** → `features/<x>/hooks/`
- **Button / layout wrong?** → `features/<x>/components/`

---

## 2. Frontend vs. Backend Check (`F12` → Network Tab)
1. **No request left the browser?** → Frontend bug (`components/` or `hooks/`).
2. **Request sent, wrong URL or wrong JSON?** → `features/<x>/api.ts` or `types/`.
3. **Red `CORS` error?** → `BACKEND_CORS_ORIGINS` in `backend/.env` (must match `http://localhost:3000`, no `/` at the end).
4. **Backend returned `401 / 403 / 404 / 422 / 500`?** → Backend bug (`api/`, `services/`, `schemas/`).

---

## 3. Typical Bugs (Plain English)
- **"Can't connect to server"** → FastAPI isn't running on `:8000`, or CORS doesn't match.
- **Random `401` kicks me out** → Expired token in `localStorage` (`youpass-auth-storage`). Sign out and back in.
- **Google login missing or fails** → `NEXT_PUBLIC_GOOGLE_CLIENT_ID` (frontend) and `GOOGLE_CLIENT_ID` (backend) are empty or don't match.
- **Login sends me to `/` instead of back to my test** → `?next=` is missing or blocked by `getSafeRedirectPath` (`features/auth/api.ts`).
- **`npm run build` fails (even when TypeScript is green)** → Missing `<Suspense>` around a page/component reading the URL (`cacheComponents: true`).
- **New or edited test missing** → Forgot `python seed_tests.py`, or `is_published` is `false`.
- **Answers vanished or timer looks weird** → Check `F12` → Application → Local Storage (`youpass-*-draft-*`). Submitting deletes the draft on purpose.
- **Passage/Part tab is empty or missing questions** → IDs in `backend/data/tests/*.json` don't match (`passage_id` or `question_ids`).
- **`"Audio unavailable"` or `"Audio error"`** → `audio_url` is empty, or not a direct `.mp3`/`.wav` file (`AudioPlayerBar.tsx`).
- **No Band Score after submitting** → Drills (`< 40` questions) only give raw score + `%`. Only `>= 40` question tests get a Band.
- **Dashboard still shows an old mistake** → It clears only after you **retake that exact test** and answer it right.
- **Playwright `npm run test:e2e` fails right away** → Playwright starts Next.js, not FastAPI! Start backend + `seed_tests.py` first.

---

## 4. Paste This to AI When Frontend Breaks
> **Page:** `[URL]`
> **F12 Network says:** `[no request / status + error message]`
> **Fix only `frontend/features/...` (don't touch `backend/`), and pass `.\verify.ps1`.**