param(
    [int]$Commits = 1
)

$hasTag = git tag -l "last-studied"
if (-not $PSBoundParameters.ContainsKey("Commits") -and $hasTag) {
    $baseRef = "last-studied"
} else {
    $baseRef = "HEAD~$Commits"
}

git rev-parse --verify $baseRef *> $null
if ($LASTEXITCODE -ne 0) {
    Write-Host "Reference '$baseRef' not found. Make sure you have at least $Commits commit(s)." -ForegroundColor Red
    exit 1
}

$changedFiles = @(
    git diff --name-only --diff-filter=ACMRT $baseRef HEAD
) | Sort-Object -Unique | Where-Object { $_ -and (Test-Path $_) }

if ($changedFiles.Count -eq 0) {
    Write-Host "Nothing new to study since $baseRef." -ForegroundColor Yellow
    exit 0
}

Write-Host "Packing $($changedFiles.Count) file(s) changed from $baseRef -> HEAD..." -ForegroundColor Cyan
$changedFiles | npx repomix --stdin --include-logs --include-logs-count 10 --include-full-directory-structure -o study-repomix.xml
git diff $baseRef HEAD > study-diff.txt

Write-Host "Ready! Upload study-repomix.xml (and study-diff.txt) to your Learning Chat." -ForegroundColor Green