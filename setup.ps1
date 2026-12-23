# One-time setup: Python venv + backend deps + Playwright Chromium + frontend deps.
# Usage (PowerShell, from the repo root):  .\setup.ps1
$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $MyInvocation.MyCommand.Path

Write-Host "==> Backend" -ForegroundColor Cyan
Set-Location "$root\backend"
if (-not (Test-Path ".venv")) { python -m venv .venv }
& .\.venv\Scripts\python.exe -m pip install --upgrade pip
& .\.venv\Scripts\python.exe -m pip install -r requirements-dev.txt
# Headless browser used as fallback for JavaScript-rendered pages
& .\.venv\Scripts\python.exe -m playwright install chromium
if (-not (Test-Path ".env")) {
    Copy-Item ".env.example" ".env"
    Write-Host "Creato backend\.env: aggiungi le tue API key (OPENAI_API_KEY, ...)" -ForegroundColor Yellow
}

Write-Host "==> Frontend" -ForegroundColor Cyan
Set-Location "$root\frontend\seo-dashboard"
npm install
if (-not (Test-Path ".env.local")) { Copy-Item ".env.example" ".env.local" }

Set-Location $root
Write-Host "Setup completato. Avvia con:  .\start.ps1" -ForegroundColor Green
