-- Migration: Create Organizations table for organization registration
-- Created: For Green Map project
-- Description: Stores organization registration information from the partnership form

USE GreenMap_DB;

-- Create Organizations table
CREATE TABLE IF NOT EXISTS Organizations (
    OrganizationID INT AUTO_INCREMENT PRIMARY KEY,
    UserID INT NULL,  -- User who submitted the registration (can be NULL if not logged in)
    
    -- Organization Information
    OrgName VARCHAR(255) NOT NULL,
    FoundedDate DATE NOT NULL,
    Website VARCHAR(500) NULL,
    Field VARCHAR(255) NOT NULL COMMENT 'Lĩnh vực hoạt động chính',
    Address TEXT NOT NULL COMMENT 'Địa chỉ trụ sở chính',
    Introduction TEXT NOT NULL COMMENT 'Thông tin giới thiệu hoạt động, kinh nghiệm, kế hoạch thiện nguyện',
    Achievements TEXT NOT NULL COMMENT 'Thành tích, khen thưởng, được ghi nhận',
    
    -- Representative Information
    RepresentativeName VARCHAR(100) NOT NULL,
    RepresentativePhone VARCHAR(20) NOT NULL,
    RepresentativeEmail VARCHAR(100) NOT NULL,
    
    -- Status and Metadata
    Status ENUM('Pending', 'Approved', 'Rejected') DEFAULT 'Pending' COMMENT 'Trạng thái duyệt',
    ReviewerID INT NULL COMMENT 'Người duyệt đơn',
    ReviewedAt DATETIME NULL COMMENT 'Thời gian duyệt',
    ReviewNote TEXT NULL COMMENT 'Ghi chú từ người duyệt',
    
    CreatedAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    UpdatedAt DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    -- Foreign Keys
    FOREIGN KEY (UserID) REFERENCES Users(UserID) ON DELETE SET NULL,
    FOREIGN KEY (ReviewerID) REFERENCES Users(UserID) ON DELETE SET NULL,
    
    -- Indexes
    INDEX idx_status (Status),
    INDEX idx_userid (UserID),
    INDEX idx_createdat (CreatedAt)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Create OrganizationFiles table to store uploaded files
CREATE TABLE IF NOT EXISTS OrganizationFiles (
    FileID INT AUTO_INCREMENT PRIMARY KEY,
    OrganizationID INT NOT NULL,
    FileName VARCHAR(255) NOT NULL,
    FilePath VARCHAR(500) NOT NULL COMMENT 'Đường dẫn lưu file trên server',
    FileType VARCHAR(50) NOT NULL COMMENT 'image/jpeg, application/msword, etc.',
    FileSize BIGINT NOT NULL COMMENT 'Kích thước file (bytes)',
    UploadedAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    
    FOREIGN KEY (OrganizationID) REFERENCES Organizations(OrganizationID) ON DELETE CASCADE,
    INDEX idx_organizationid (OrganizationID)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Show table structure
DESCRIBE Organizations;
DESCRIBE OrganizationFiles;

