# Script đơn giản để chạy migration MySQL
# Sử dụng: .\run_migration_simple.ps1

# Đảm bảo MySQL trong PATH
if (-not (Get-Command mysql -ErrorAction SilentlyContinue)) {
    $env:Path += ";C:\Program Files\MySQL\MySQL Server 8.0\bin"
}

$dbName = "GreenMap_DB"
$migrationFile = "migrations\create_itemposts_tables.sql"

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  MySQL Migration Script" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Kiểm tra file migration có tồn tại không
if (-not (Test-Path $migrationFile)) {
    Write-Host "❌ Lỗi: Không tìm thấy file $migrationFile" -ForegroundColor Red
    exit 1
}

Write-Host "📄 File migration: $migrationFile" -ForegroundColor Yellow
Write-Host "🗄️  Database: $dbName" -ForegroundColor Yellow
Write-Host ""
Write-Host "Đang chạy migration..." -ForegroundColor Yellow
Write-Host "Vui lòng nhập password MySQL khi được yêu cầu" -ForegroundColor Gray
Write-Host ""

# Chạy migration bằng cách pipe nội dung vào mysql
Get-Content $migrationFile -Raw | mysql -u root -p $dbName

if ($LASTEXITCODE -eq 0) {
    Write-Host ""
    Write-Host "✅ Migration thành công!" -ForegroundColor Green
} else {
    Write-Host ""
    Write-Host "❌ Migration thất bại! Mã lỗi: $LASTEXITCODE" -ForegroundColor Red
    Write-Host "Vui lòng kiểm tra lại password và database name" -ForegroundColor Yellow
}

