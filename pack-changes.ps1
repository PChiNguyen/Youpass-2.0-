# Packs ONLY modified, staged, unpushed-committed, and brand-new untracked files
git add -N .

$changedFiles = @(
    git diff --name-only HEAD
    git diff --name-only origin/main..HEAD 2>$null
    git ls-files --others --exclude-standard
) | Sort-Object -Unique | Where-Object { $_ -and (Test-Path $_) }

if ($changedFiles.Count -eq 0) {
    Write-Host "No local or unpushed changes found." -ForegroundColor Yellow
    exit 0
}

Write-Host "Packing $($changedFiles.Count) changed/added file(s) into changes-repomix.xml..." -ForegroundColor Cyan
$changedFiles | npx repomix --stdin --include-diffs --include-full-directory-structure -o changes-repomix.xml