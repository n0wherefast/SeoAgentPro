# Starts backend (http://127.0.0.1:8000) and frontend (http://localhost:3000) in two windows.
# Usage (PowerShell, from the repo root):  .\start.ps1
$root = Split-Path -Parent $MyInvocation.MyCommand.Path

if (-not (Test-Path "$root\backend\.venv")) {
    Write-Host "Ambiente non installato: esegui prima .\setup.ps1" -ForegroundColor Red
    exit 1
}

Start-Process powershell -WorkingDirectory "$root\backend" -ArgumentList @(
    "-NoExit", "-Command",
    ".\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000"
)
Start-Process powershell -WorkingDirectory "$root\frontend\seo-dashboard" -ArgumentList @(
    "-NoExit", "-Command", "npm run dev"
)

Write-Host "Backend:  http://127.0.0.1:8000/docs" -ForegroundColor Green
Write-Host "Frontend: http://localhost:3000" -ForegroundColor Green
