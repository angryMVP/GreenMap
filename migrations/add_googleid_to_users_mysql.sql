-- Migration: Add GoogleID column to Users table (MySQL version)
-- Run this SQL script on your MySQL database to support Google OAuth

USE GreenMap_DB;

-- Check if column already exists and add if not
SET @col_exists = (
    SELECT COUNT(*) 
    FROM INFORMATION_SCHEMA.COLUMNS 
    WHERE TABLE_SCHEMA = 'GreenMap_DB' 
    AND TABLE_NAME = 'Users' 
    AND COLUMN_NAME = 'GoogleID'
);

SET @sql = IF(@col_exists = 0,
    'ALTER TABLE Users ADD COLUMN GoogleID VARCHAR(255) NULL AFTER PasswordHash',
    'SELECT "GoogleID column already exists" AS message'
);

PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- Create index for faster lookups (if column was just added)
SET @index_exists = (
    SELECT COUNT(*) 
    FROM INFORMATION_SCHEMA.STATISTICS 
    WHERE TABLE_SCHEMA = 'GreenMap_DB' 
    AND TABLE_NAME = 'Users' 
    AND INDEX_NAME = 'IX_Users_GoogleID'
);

SET @sql_index = IF(@index_exists = 0 AND @col_exists = 0,
    'CREATE INDEX IX_Users_GoogleID ON Users(GoogleID)',
    'SELECT "Index already exists or column was not added" AS message'
);

PREPARE stmt_index FROM @sql_index;
EXECUTE stmt_index;
DEALLOCATE PREPARE stmt_index;

