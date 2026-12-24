-- Migration: Add Bio column to UserProfiles table
USE GreenMap_DB;

-- Check if column already exists and add if not
SET @col_exists = (
    SELECT COUNT(*) 
    FROM INFORMATION_SCHEMA.COLUMNS 
    WHERE TABLE_SCHEMA = 'GreenMap_DB' 
    AND TABLE_NAME = 'UserProfiles' 
    AND COLUMN_NAME = 'Bio'
);

SET @sql = IF(@col_exists = 0,
    'ALTER TABLE UserProfiles ADD COLUMN Bio TEXT NULL AFTER LanguagePreference',
    'SELECT "Bio column already exists" AS message'
);

PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

