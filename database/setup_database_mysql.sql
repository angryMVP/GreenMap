-- Setup GreenMap Database (MySQL)
-- Chạy script này trong MySQL Workbench hoặc MySQL command line

-- 1. Tạo database nếu chưa có
CREATE DATABASE IF NOT EXISTS GreenMap_DB;
USE GreenMap_DB;

-- 2. Tạo bảng Users nếu chưa có
CREATE TABLE IF NOT EXISTS Users (
    UserID INT AUTO_INCREMENT PRIMARY KEY,
    FullName VARCHAR(255),
    DisplayName VARCHAR(255),
    Email VARCHAR(255) UNIQUE NOT NULL,
    Phone VARCHAR(20),
    PasswordHash VARCHAR(255) NOT NULL,
    Role VARCHAR(50) DEFAULT 'User',
    Status VARCHAR(50) DEFAULT 'Active',
    GoogleID VARCHAR(255),
    CreatedAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    LastLogin DATETIME,
    Gender VARCHAR(10),
    Birthday DATE,
    Address VARCHAR(500),
    Bio TEXT,
    CONSTRAINT chk_role CHECK (Role IN ('User','Volunteer','Driver','Admin','Moderator','Org','Reviewer'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. Kiểm tra cấu trúc
SELECT 
    TABLE_NAME,
    COLUMN_NAME,
    DATA_TYPE,
    CHARACTER_MAXIMUM_LENGTH,
    IS_NULLABLE
FROM INFORMATION_SCHEMA.COLUMNS
WHERE TABLE_SCHEMA = 'GreenMap_DB'
AND TABLE_NAME = 'Users'
ORDER BY ORDINAL_POSITION;

-- 4. Đếm số user hiện có
SELECT COUNT(*) as TotalUsers FROM Users;

-- 5. Hiển thị thông báo
SELECT 'Setup hoàn tất!' AS Message;

