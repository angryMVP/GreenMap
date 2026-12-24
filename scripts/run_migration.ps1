# Script để chạy migration MySQL
# Sử dụng: .\run_migration.ps1

$mysqlPath = "C:\Program Files\MySQL\MySQL Server 8.0\bin\mysql.exe"
$dbName = "GreenMap_DB"
$migrationFile = "migrations\create_itemposts_tables.sql"

Write-Host "Đang chạy migration..." -ForegroundColor Yellow

# Kiểm tra file migration có tồn tại không
if (-not (Test-Path $migrationFile)) {
    Write-Host "Lỗi: Không tìm thấy file $migrationFile" -ForegroundColor Red
    exit 1
}

# Đọc nội dung file SQL
$sqlContent = Get-Content $migrationFile -Raw

# Chạy migration bằng cách pipe nội dung vào mysql
# PowerShell không hỗ trợ < nên dùng Get-Content và pipe
Get-Content $migrationFile -Raw | & $mysqlPath -u root -p $dbName

if ($LASTEXITCODE -eq 0) {
    Write-Host "Migration thành công!" -ForegroundColor Green
} else {
    Write-Host "Migration thất bại! Mã lỗi: $LASTEXITCODE" -ForegroundColor Red
}

