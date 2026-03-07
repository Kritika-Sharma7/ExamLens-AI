# ExamLens Stop Script
# Stops all running ExamLens processes

Write-Host "🛑 Stopping ExamLens..." -ForegroundColor Yellow

$port5000 = Get-NetTCPConnection -LocalPort 5000 -ErrorAction SilentlyContinue | Select-Object -ExpandProperty OwningProcess -Unique
$port3000 = Get-NetTCPConnection -LocalPort 3000 -ErrorAction SilentlyContinue | Select-Object -ExpandProperty OwningProcess -Unique

if ($port5000) {
    Stop-Process -Id $port5000 -Force -ErrorAction SilentlyContinue
    Write-Host "✓ Stopped Backend (port 5000)" -ForegroundColor Green
} else {
    Write-Host "  Backend not running" -ForegroundColor Gray
}

if ($port3000) {
    Stop-Process -Id $port3000 -Force -ErrorAction SilentlyContinue
    Write-Host "✓ Stopped Frontend (port 3000)" -ForegroundColor Green
} else {
    Write-Host "  Frontend not running" -ForegroundColor Gray
}

Write-Host "`n✅ ExamLens stopped" -ForegroundColor Green
