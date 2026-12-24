# Script để kill process đang dùng port 8000
# Chạy: .\kill_port.ps1 hoặc powershell -ExecutionPolicy Bypass -File kill_port.ps1

$port = 8000

Write-Host "🔍 Đang tìm process sử dụng port $port..." -ForegroundColor Yellow

# Tìm process đang dùng port
$connections = netstat -ano | Select-String ":$port.*LISTENING"

if ($connections) {
    $pids = $connections | ForEach-Object {
        if ($_ -match '\s+(\d+)$') {
            $matches[1]
        }
    } | Select-Object -Unique
    
    foreach ($pid in $pids) {
        $process = Get-Process -Id $pid -ErrorAction SilentlyContinue
        if ($process) {
            Write-Host "❌ Tìm thấy process: $($process.ProcessName) (PID: $pid)" -ForegroundColor Red
            Write-Host "🛑 Đang kill process $pid..." -ForegroundColor Yellow
            Stop-Process -Id $pid -Force
            Write-Host "✅ Đã kill process $pid thành công!" -ForegroundColor Green
        }
    }
} else {
    Write-Host "✅ Không có process nào đang sử dụng port $port" -ForegroundColor Green
}

Write-Host "`n💡 Bây giờ bạn có thể chạy: npm start" -ForegroundColor Cyan

