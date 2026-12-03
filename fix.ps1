Write-Host "=== [1/2] Auto-fixing Backend (ruff) ===" -ForegroundColor Cyan
Push-Location backend
try {
    ruff check --fix .
    ruff format .
}
finally {
    Pop-Location
}

Write-Host "`n=== [2/2] Auto-fixing Frontend (eslint --fix) ===" -ForegroundColor Cyan
Push-Location frontend
try {
    npm run lint:fix
}
finally {
    Pop-Location
}

Write-Host "`nAuto-fix finished! Run .\verify.ps1 to see any remaining errors." -ForegroundColor Green