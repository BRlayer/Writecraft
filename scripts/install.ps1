# Writecraft installer for Windows (native PowerShell).
# Usage (from PowerShell):
#   irm https://raw.githubusercontent.com/BRlayer/Writecraft/main/scripts/install.ps1 | iex
# Or, from a cloned repo:
#   powershell -ExecutionPolicy Bypass -File scripts\install.ps1

$ErrorActionPreference = "Stop"

$RepoUrl = "https://github.com/BRlayer/Writecraft.git"
$InstallDir = if ($env:WRITECRAFT_DIR) { $env:WRITECRAFT_DIR } else { Join-Path $HOME "Writecraft" }

Write-Host "==> Writecraft installer (Windows)" -ForegroundColor Cyan

# 1. Check prerequisites.
function Test-Command($cmd) {
    return [bool](Get-Command $cmd -ErrorAction SilentlyContinue)
}

foreach ($cmd in @("git", "node", "npm")) {
    if (-not (Test-Command $cmd)) {
        Write-Error "'$cmd' is required but not installed. Install it and re-run."
        exit 1
    }
}

# 2. Install uv if missing.
if (-not (Test-Command "uv")) {
    Write-Host "==> Installing uv..." -ForegroundColor Cyan
    powershell -ExecutionPolicy ByPass -c "irm https://astral.sh/uv/install.ps1 | iex"
    # Refresh PATH in this session.
    $env:Path = "$HOME\.local\bin;$env:Path"
}

# 3. Clone or update.
if (Test-Path (Join-Path $InstallDir ".git")) {
    Write-Host "==> Updating existing install at $InstallDir..." -ForegroundColor Cyan
    Set-Location $InstallDir
    git pull --ff-only
} else {
    Write-Host "==> Cloning Writecraft into $InstallDir..." -ForegroundColor Cyan
    git clone $RepoUrl $InstallDir
    Set-Location $InstallDir
}

# 4. Backend deps.
Write-Host "==> Installing Python 3.13 and backend dependencies..." -ForegroundColor Cyan
uv python install 3.13
uv sync

# 5. Frontend.
Write-Host "==> Installing frontend dependencies..." -ForegroundColor Cyan
Set-Location frontend
npm install
Write-Host "==> Building frontend..." -ForegroundColor Cyan
npm run build
Set-Location ..

# 6. Create a .bat launcher on the desktop.
$batPath = Join-Path ([Environment]::GetFolderPath("Desktop")) "Writecraft.bat"
$batContent = @"
@echo off
cd /d "$InstallDir"
start "" http://127.0.0.1:8000
uv run uvicorn main:app --host 127.0.0.1 --port 8000
"@
Set-Content -Path $batPath -Value $batContent -Encoding ASCII

Write-Host ""
Write-Host "==> Done." -ForegroundColor Green
Write-Host ""
Write-Host "To start Writecraft:" -ForegroundColor Cyan
Write-Host "  cd $InstallDir; uv run uvicorn main:app --host 127.0.0.1 --port 8000"
Write-Host "Or double-click the 'Writecraft' shortcut on your Desktop."