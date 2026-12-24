-- Migration: Update Notifications table to support priority notifications
-- Created: For Moderator approval system
-- Description: Add Priority, RelatedEntityType, RelatedEntityID fields

USE GreenMap_DB;

-- Add new columns to Notifications table
ALTER TABLE Notifications 
ADD COLUMN IF NOT EXISTS Priority ENUM('Low', 'Normal', 'High', 'Urgent') DEFAULT 'Normal' COMMENT 'Độ ưu tiên thông báo',
ADD COLUMN IF NOT EXISTS RelatedEntityType VARCHAR(50) NULL COMMENT 'Loại entity liên quan: Post, Organization, Volunteer',
ADD COLUMN IF NOT EXISTS RelatedEntityID INT NULL COMMENT 'ID của entity liên quan',
ADD COLUMN IF NOT EXISTS ActionURL VARCHAR(500) NULL COMMENT 'URL để xử lý thông báo';

-- Add index for priority notifications
ALTER TABLE Notifications 
ADD INDEX IF NOT EXISTS idx_priority (Priority),
ADD INDEX IF NOT EXISTS idx_related_entity (RelatedEntityType, RelatedEntityID),
ADD INDEX IF NOT EXISTS idx_unread_priority (UserID, IsRead, Priority);

-- Show updated table structure
DESCRIBE Notifications;

