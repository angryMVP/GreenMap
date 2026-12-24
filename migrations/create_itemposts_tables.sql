-- Migration: Create ItemPosts tables and approval system
-- This script creates tables for item posts with approval workflow
-- Run this after the main database schema

USE GreenMap_DB;

-- 1. Update Users table to add Reviewer role (if not already updated)
ALTER TABLE Users 
MODIFY COLUMN Role VARCHAR(30) NOT NULL DEFAULT 'User';

-- Update constraint to include Reviewer role
-- Note: MySQL doesn't support DROP CHECK directly, so we need to drop and recreate the constraint
-- If constraint exists, you may need to drop it manually first:
-- ALTER TABLE Users DROP CHECK chk_role;

-- Add constraint to include Reviewer role
ALTER TABLE Users 
ADD CONSTRAINT chk_role CHECK (Role IN ('User','Volunteer','Driver','Admin','Moderator','Org','Reviewer'));

-- 2. Create ItemPosts table
CREATE TABLE IF NOT EXISTS ItemPosts (
    PostID INT AUTO_INCREMENT PRIMARY KEY,
    UserID INT NOT NULL,                       -- Người đăng bài
    Title VARCHAR(200) NOT NULL,               -- Tiêu đề bài đăng
    Category ENUM('Đồ vật', 'Địa điểm') NOT NULL,  -- Danh mục
    Condition ENUM('Mới', 'Đang sử dụng', 'Đã qua sử dụng', 'Hỏng', 'Khác') NOT NULL,  -- Tình trạng
    Address VARCHAR(255) NOT NULL,             -- Địa chỉ
    Latitude DECIMAL(10, 8) NOT NULL,          -- Vĩ độ (để ghim lên bản đồ)
    Longitude DECIMAL(11, 8) NOT NULL,         -- Kinh độ (để ghim lên bản đồ)
    ContactEmail VARCHAR(100),                 -- Email liên hệ
    ContactPhone VARCHAR(20),                  -- Số điện thoại liên hệ
    Description TEXT,                          -- Mô tả tình trạng cụ thể
    ApprovalStatus ENUM('Chờ duyệt', 'Đã duyệt', 'Từ chối') DEFAULT 'Chờ duyệt',  -- Trạng thái duyệt
    ReviewerID INT NULL,                       -- Người kiểm duyệt
    ReviewedAt DATETIME NULL,                  -- Thời gian duyệt
    RejectionReason TEXT NULL,                 -- Lý do từ chối (nếu có)
    Status ENUM('Active', 'Inactive', 'Completed', 'Deleted') DEFAULT 'Active',  -- Trạng thái bài đăng
    CreatedAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    UpdatedAt DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (UserID) REFERENCES Users(UserID) ON DELETE CASCADE,
    FOREIGN KEY (ReviewerID) REFERENCES Users(UserID) ON DELETE SET NULL,
    INDEX idx_category (Category),
    INDEX idx_approval_status (ApprovalStatus),
    INDEX idx_location (Latitude, Longitude),
    INDEX idx_created_at (CreatedAt)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. Create PostImages table (hỗ trợ nhiều ảnh cho mỗi bài đăng)
CREATE TABLE IF NOT EXISTS PostImages (
    ImageID INT AUTO_INCREMENT PRIMARY KEY,
    PostID INT NOT NULL,
    ImageURL LONGTEXT NOT NULL,             -- URL hoặc path của hình ảnh (LONGTEXT để lưu base64)
    ImageOrder INT DEFAULT 0,                  -- Thứ tự hiển thị ảnh
    IsPrimary TINYINT(1) DEFAULT 0,            -- Ảnh chính (1 = là ảnh chính)
    CreatedAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (PostID) REFERENCES ItemPosts(PostID) ON DELETE CASCADE,
    INDEX idx_post_id (PostID),
    INDEX idx_is_primary (IsPrimary)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. Create PostApprovalRequests table (quản lý yêu cầu duyệt)
CREATE TABLE IF NOT EXISTS PostApprovalRequests (
    RequestID INT AUTO_INCREMENT PRIMARY KEY,
    PostID INT NOT NULL,
    RequestedBy INT NOT NULL,                  -- Người yêu cầu (thường là người đăng)
    AssignedTo INT NULL,                       -- Người được gán duyệt (Reviewer)
    Status ENUM('Pending', 'In Review', 'Approved', 'Rejected') DEFAULT 'Pending',
    Priority ENUM('Low', 'Normal', 'High') DEFAULT 'Normal',
    RequestedAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    AssignedAt DATETIME NULL,
    ReviewedAt DATETIME NULL,
    Notes TEXT NULL,                           -- Ghi chú của reviewer
    FOREIGN KEY (PostID) REFERENCES ItemPosts(PostID) ON DELETE CASCADE,
    FOREIGN KEY (RequestedBy) REFERENCES Users(UserID) ON DELETE CASCADE,
    FOREIGN KEY (AssignedTo) REFERENCES Users(UserID) ON DELETE SET NULL,
    INDEX idx_status (Status),
    INDEX idx_assigned_to (AssignedTo),
    INDEX idx_requested_at (RequestedAt)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. Create trigger to auto-create approval request when post is created
-- Note: Drop trigger first if it exists (MySQL doesn't support IF NOT EXISTS for triggers)
DROP TRIGGER IF EXISTS trg_create_approval_request;

DELIMITER $$

CREATE TRIGGER trg_create_approval_request
AFTER INSERT ON ItemPosts
FOR EACH ROW
BEGIN
    -- Tự động tạo yêu cầu duyệt khi bài đăng được tạo
    INSERT INTO PostApprovalRequests (PostID, RequestedBy, Status)
    VALUES (NEW.PostID, NEW.UserID, 'Pending');
    
    -- Gửi thông báo đến các reviewer (có thể thêm vào bảng Notifications)
    -- INSERT INTO Notifications (UserID, Title, Message, Type)
    -- SELECT UserID, 'Yêu cầu duyệt bài đăng mới', 
    --        CONCAT('Có bài đăng mới cần duyệt: ', NEW.Title), 
    --        'ApprovalRequest'
    -- FROM Users WHERE Role = 'Reviewer' AND Status = 'Active';
END$$

DELIMITER ;

-- 6. Create trigger to update approval status when request is reviewed
DROP TRIGGER IF EXISTS trg_update_post_approval;

DELIMITER $$

CREATE TRIGGER trg_update_post_approval
AFTER UPDATE ON PostApprovalRequests
FOR EACH ROW
BEGIN
    -- Khi yêu cầu duyệt được cập nhật, cập nhật trạng thái bài đăng
    IF NEW.Status = 'Approved' AND OLD.Status != 'Approved' THEN
        UPDATE ItemPosts 
        SET ApprovalStatus = 'Đã duyệt',
            ReviewerID = NEW.AssignedTo,
            ReviewedAt = NOW()
        WHERE PostID = NEW.PostID;
    ELSEIF NEW.Status = 'Rejected' AND OLD.Status != 'Rejected' THEN
        UPDATE ItemPosts 
        SET ApprovalStatus = 'Từ chối',
            ReviewerID = NEW.AssignedTo,
            ReviewedAt = NOW(),
            RejectionReason = NEW.Notes
        WHERE PostID = NEW.PostID;
    END IF;
END$$

DELIMITER ;

-- 7. Insert sample Reviewer user (optional - bạn có thể tạo user reviewer thủ công)
-- INSERT INTO Users (FullName, DisplayName, Email, Phone, PasswordHash, Role, Status)
-- VALUES ('Reviewer', 'Reviewer', 'reviewer@greenmap.local', NULL, 
--         '$2b$10$example_hash_here', 'Reviewer', 'Active');

SELECT 'Migration completed successfully!' AS Status;

