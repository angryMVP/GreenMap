# Green Map Project

## 📁 Cấu trúc thư mục

```
cap1/
├── 📂 config/              # Cấu hình (database, passport)
├── 📂 database/            # File SQL database schema
├── 📂 migrations/          # Migration scripts
├── 📂 models/              # Database models
├── 📂 middleware/          # Express middleware
├── 📂 routes/              # API routes
│   ├── auth.js            # Authentication routes
│   ├── posts.js           # Posts routes
│   └── profile/           # Profile-related routes
│       ├── Notification.js
│       ├── contributions.js
│       └── support.js
├── 📂 utils/               # Utility functions
├── 📂 scripts/             # Utility scripts (migration, setup, test)
├── 📂 python_services/     # Python services (OTP)
│
├── 📂 image/               # Static images (served from root)
│
├── 📂 trangchu/            # Trang chủ
├── 📂 dangnhap/            # Trang đăng nhập
├── 📂 dangki/              # Trang đăng ký
├── 📂 review/              # Trang duyệt bài
├── 📂 frontend/            # Frontend pages
│   └── admin_dashboard/   # Admin dashboard
│
├── 📄 server.js            # Main server file
├── 📄 package.json         # Dependencies
└── 📄 README.md            # Documentation
```

## ✅ Các thay đổi đã thực hiện

1. ✅ Di chuyển `profile/` → `routes/profile/`
2. ✅ Di chuyển các utility scripts vào `scripts/`
3. ✅ Di chuyển các file SQL vào `database/`
4. ✅ Xóa các file trùng lặp:
   - `check_smtp_config.js` (root) - đã có trong `scripts/` và `debug/`
   - `test_db.js` (root) - đã có trong `scripts/` và `debug/`
   - `setup_smtp.js` (root) - đã có trong `scripts/` và `debug/`
   - `notifications.js` (trùng với `Notification.js`)
   - `seed (1).png` (trùng với `seed.png`)
5. ✅ Xóa thư mục `debug/` (đã di chuyển vào `scripts/`)
6. ✅ Cập nhật đường dẫn trong `server.js`
7. ✅ Cập nhật đường dẫn image trong HTML files

## 🚀 Cách chạy

```bash
npm install
npm start
```

## 📜 Scripts

Các script utility trong `scripts/`:
- `check_smtp_config.js` - Kiểm tra cấu hình SMTP
- `test_db.js` - Test database connection
- `setup_smtp.js` - Setup SMTP
- `fix_imageurl_column.js` - Fix image URL column
- `test_image_flow.js` - Test image flow
- `check_post_images.js` - Check post images
- `run_migration.ps1` - Chạy migration (PowerShell)
- `kill_port.ps1` - Kill port (PowerShell)

## 🗄️ Database

- **Schema files**: `database/`
  - `GreenMap_DB.sql` - SQL Server schema
  - `GreenMap_DB_MySQL.sql` - MySQL schema
  - `setup_database_mysql.sql` - Setup script
  - `pro.sql` - Profile tables

- **Migration scripts**: `migrations/`
  - Các file migration theo thứ tự thời gian

## 📝 Lưu ý

- Static files (image, CSS, JS) được serve từ root directory
- Tất cả routes API nằm trong `routes/`
- Utility functions nằm trong `utils/`
- Scripts và tools nằm trong `scripts/`
