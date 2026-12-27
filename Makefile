.PHONY: verify verify-backend verify-frontend check fix summarize \
	study-pack study-done \
	git-status git-diff git-log git-save git-undo-soft git-stash git-pop git-sync

# ==============================================================================
# 1. Verification & Auto-Fix
# ==============================================================================

verify-backend:
	cd backend && ruff check . && mypy api core db repo schemas services workers main.py && pytest -q

verify-frontend:
	cd frontend && npm run verify

verify: verify-backend verify-frontend

check:
	powershell -NoProfile -ExecutionPolicy Bypass -File .\verify.ps1

fix:
	powershell -NoProfile -ExecutionPolicy Bypass -File .\fix.ps1

# ==============================================================================
# 2. AI Context Packing (ONLY 2 Commands!)
# ==============================================================================

# Full codebase + last 10 commits -> For Builder Chat & Weekly/Monthly Roaster
summarize:
	npx repomix --include-logs --include-logs-count 10

# Only files & diffs committed since last study session -> For Learning Chat
study-pack:
	powershell -NoProfile -ExecutionPolicy Bypass -File .\pack-study.ps1

# Move your study bookmark forward after finishing a Learning Chat session
study-done:
	git tag -f last-studied HEAD

# ==============================================================================
# 3. Daily Git Shortcuts
# ==============================================================================

git-status:
	git status -sb

git-diff:
	git add -N . && git diff

git-log:
	git log --oneline --graph --decorate -n 15

# Usage: make git-save m="feat: add listening player"
git-save:
	git add -A && git commit -m "$(or $(m),wip: checkpoint)"

git-undo-soft:
	git reset --soft HEAD~1

git-stash:
	git stash push -u

git-pop:
	git stash pop

git-sync:
	git fetch --all --prune && git pull --rebase