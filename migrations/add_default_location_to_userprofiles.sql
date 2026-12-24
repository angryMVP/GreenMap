-- Migration: Thêm vị trí mặc định vào UserProfiles
-- Mục đích: Lưu vị trí GPS của user lần đầu đăng bài để tái sử dụng

USE greenmap_db;

-- Thêm cột Latitude và Longitude vào UserProfiles
ALTER TABLE UserProfiles 
ADD COLUMN DefaultLatitude DECIMAL(10, 8) NULL COMMENT 'Vĩ độ vị trí mặc định (từ lần đăng bài đầu)',
ADD COLUMN DefaultLongitude DECIMAL(11, 8) NULL COMMENT 'Kinh độ vị trí mặc định (từ lần đăng bài đầu)',
ADD COLUMN HasPostedBefore TINYINT(1) DEFAULT 0 COMMENT 'Đã từng đăng bài (1) hay chưa (0)',
ADD COLUMN FirstPostDate DATETIME NULL COMMENT 'Ngày đăng bài đầu tiên';

-- Tạo index cho việc query
CREATE INDEX idx_has_posted ON UserProfiles(HasPostedBefore);

-- Đánh dấu những user đã có bài đăng
UPDATE UserProfiles up
INNER JOIN (
    SELECT DISTINCT UserID, MIN(CreatedAt) as FirstPost
    FROM ItemPosts
    GROUP BY UserID
) ip ON up.UserID = ip.UserID
SET 
    up.HasPostedBefore = 1,
    up.FirstPostDate = ip.FirstPost;

SELECT 'Migration completed: Default location columns added to UserProfiles' as Status;

