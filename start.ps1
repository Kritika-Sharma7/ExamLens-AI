# ExamLens Startup Script
# Run this from the Slidelens folder: .\start.ps1

Write-Host "🚀 Starting ExamLens..." -ForegroundColor Cyan

# Kill any existing processes on ports 3000 and 5000
Write-Host "Cleaning up old processes..." -ForegroundColor Yellow
$port5000 = Get-NetTCPConnection -LocalPort 5000 -ErrorAction SilentlyContinue | Select-Object -ExpandProperty OwningProcess -Unique
$port3000 = Get-NetTCPConnection -LocalPort 3000 -ErrorAction SilentlyContinue | Select-Object -ExpandProperty OwningProcess -Unique

if ($port5000) {
    Stop-Process -Id $port5000 -Force -ErrorAction SilentlyContinue
    Write-Host "  Stopped process on port 5000" -ForegroundColor Gray
}
if ($port3000) {
    Stop-Process -Id $port3000 -Force -ErrorAction SilentlyContinue
    Write-Host "  Stopped process on port 3000" -ForegroundColor Gray
}

Start-Sleep -Seconds 2

# Start Backend
Write-Host "`n📦 Starting Backend (port 5000)..." -ForegroundColor Green
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$PSScriptRoot\backend'; npm run dev" -WindowStyle Normal

Start-Sleep -Seconds 5

# Start Frontend
Write-Host "🎨 Starting Frontend (port 3000)..." -ForegroundColor Green
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$PSScriptRoot\frontend'; npm run dev" -WindowStyle Normal

Start-Sleep -Seconds 3

Write-Host "`n✅ ExamLens is starting!" -ForegroundColor Green
Write-Host "   Frontend: http://localhost:3000" -ForegroundColor White
Write-Host "   Backend:  http://localhost:5000" -ForegroundColor White
Write-Host "`nTwo new terminal windows should have opened." -ForegroundColor Gray
Write-Host "Press any key to open the app in browser..."
$null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")

Start-Process "http://localhost:3000"
