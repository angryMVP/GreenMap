-- Migration script để đổi Category ENUM từ 'Chia sẻ', 'Tình nguyện' sang 'Đồ vật', 'Địa điểm'
-- Chạy script này để cập nhật database hiện có

-- Bước 1: Cập nhật dữ liệu trong bảng ItemPosts
UPDATE ItemPosts 
SET Category = 'Đồ vật' 
WHERE Category = 'Chia sẻ';

UPDATE ItemPosts 
SET Category = 'Địa điểm' 
WHERE Category = 'Tình nguyện';

-- Bước 2: Thay đổi ENUM definition
-- MySQL không hỗ trợ ALTER ENUM trực tiếp, cần tạo cột mới
ALTER TABLE ItemPosts 
ADD COLUMN Category_new ENUM('Đồ vật', 'Địa điểm') NOT NULL DEFAULT 'Đồ vật' AFTER Category;

-- Copy dữ liệu
UPDATE ItemPosts SET Category_new = Category;

-- Xóa cột cũ và đổi tên cột mới
ALTER TABLE ItemPosts DROP COLUMN Category;
ALTER TABLE ItemPosts CHANGE COLUMN Category_new Category ENUM('Đồ vật', 'Địa điểm') NOT NULL;

-- Kiểm tra kết quả
SELECT Category, COUNT(*) as count 
FROM ItemPosts 
GROUP BY Category;

