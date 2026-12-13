.PHONY: verify verify-backend verify-frontend check fix summarize pack-diff \
        git-status git-diff git-log git-save git-undo-soft git-stash git-pop git-sync

# ==============================================================================
# Verification, Formatting & AI Context Packing
# ==============================================================================

# Run backend linter (ruff), static type checker (mypy), and unit/integration tests (pytest)
verify-backend:
	cd backend && ruff check . && mypy api core db repo schemas services workers main.py && pytest -q

# Run frontend type checks, linter, and build/test verification
verify-frontend:
	cd frontend && npm run verify

# Run full verification across both backend and frontend
verify: verify-backend verify-frontend

# Run the unified PowerShell verification script across the project
check:
	powershell -NoProfile -ExecutionPolicy Bypass -File .\verify.ps1

# Auto-fix code formatting and lint issues using the PowerShell fix script
fix:
	powershell -NoProfile -ExecutionPolicy Bypass -File .\fix.ps1

# Pack the entire repository into repomix-output.xml for full-codebase AI review
summarize:
	npx repomix

# Export uncommitted changes (git diff) for focused PR/feature review
pack-diff:
	powershell -NoProfile -ExecutionPolicy Bypass -File .\pack-changes.ps1

# ==============================================================================
# Useful Daily Git Commands
# ==============================================================================

# Show a concise summary of modified, staged, and untracked files
git-status:
	git status -sb

# Include untracked new files in diff tracking and show all uncommitted changes
git-diff:
	git add -N . && git diff

# Display a clean, compact one-line commit history graph for the last 15 commits
git-log:
	git log --oneline --graph --decorate -n 15

# Stage all changes and create a quick checkpoint commit (Usage: make git-save m="feat: add reading timer")
git-save:
	git add -A && git commit -m "$(or $(m),wip: checkpoint)"

# Undo the last commit while keeping all file changes staged in your working directory
git-undo-soft:
	git reset --soft HEAD~1

# Temporarily shelve uncommitted changes (including untracked files) to switch tasks cleanly
git-stash:
	git stash push -u -m "wip-$(shell date +%Y%m%d-%H%M%S)"

# Restore the most recently stashed changes back into your working directory
git-pop:
	git stash pop

# Fetch latest remote changes and rebase your current branch cleanly on top
git-sync:
	git fetch --all --prune && git pull --rebase