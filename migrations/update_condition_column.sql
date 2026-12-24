-- Migration script để cập nhật cột Condition từ ENUM sang VARCHAR
-- Để hỗ trợ cả "Tình trạng" (Đồ vật) và "Thời gian" (Địa điểm)
-- Chạy script này: mysql -u root -p GreenMap_DB < migrations/update_condition_column.sql

USE GreenMap_DB; -- Thay thế bằng tên database của bạn nếu khác

-- Bước 1: Kiểm tra cấu trúc hiện tại
SELECT 
    COLUMN_NAME,
    COLUMN_TYPE,
    IS_NULLABLE,
    COLUMN_DEFAULT
FROM information_schema.COLUMNS
WHERE TABLE_SCHEMA = DATABASE()
AND TABLE_NAME = 'ItemPosts'
AND COLUMN_NAME IN ('Condition', 'ItemCondition');

-- Bước 2: Tạo cột mới tạm thời (VARCHAR) để lưu giá trị mới
-- Lưu ý: Tên cột có thể là 'Condition' hoặc 'ItemCondition' tùy theo database
-- Kiểm tra tên cột thực tế trước

-- Nếu cột tên là 'Condition':
ALTER TABLE ItemPosts 
ADD COLUMN Condition_new VARCHAR(255) NULL AFTER Category;

-- Hoặc nếu cột tên là 'ItemCondition':
-- ALTER TABLE ItemPosts 
-- ADD COLUMN Condition_new VARCHAR(255) NULL AFTER Category;

-- Bước 3: Copy dữ liệu từ cột cũ sang cột mới
UPDATE ItemPosts 
SET Condition_new = CASE 
    WHEN Condition = 'Mới' THEN 'Mới'
    WHEN Condition = 'Đang sử dụng' THEN 'Đang sử dụng'
    WHEN Condition = 'Đã qua sử dụng' THEN 'Đã qua sử dụng'
    WHEN Condition = 'Hỏng' THEN 'Hỏng'
    WHEN Condition = 'Khác' THEN 'Khác'
    ELSE Condition
END;

-- Hoặc nếu cột tên là 'ItemCondition':
-- UPDATE ItemPosts 
-- SET Condition_new = ItemCondition;

-- Bước 4: Xóa cột cũ
ALTER TABLE ItemPosts DROP COLUMN Condition;
-- Hoặc: ALTER TABLE ItemPosts DROP COLUMN ItemCondition;

-- Bước 5: Đổi tên cột mới thành tên cũ
ALTER TABLE ItemPosts 
CHANGE COLUMN Condition_new Condition VARCHAR(255) NOT NULL;

-- Bước 6: Kiểm tra kết quả
SELECT 
    COLUMN_NAME,
    COLUMN_TYPE,
    IS_NULLABLE,
    COLUMN_DEFAULT
FROM information_schema.COLUMNS
WHERE TABLE_SCHEMA = DATABASE()
AND TABLE_NAME = 'ItemPosts'
AND COLUMN_NAME = 'Condition';

-- Kiểm tra dữ liệu
SELECT Condition, COUNT(*) as count 
FROM ItemPosts 
GROUP BY Condition;

SELECT '✅ Cột Condition đã được cập nhật từ ENUM sang VARCHAR thành công!' AS Message;

