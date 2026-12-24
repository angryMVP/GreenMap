-- Migration: Create/Update Volunteers table to include all required fields for volunteer registration
-- This script creates the Volunteers table if it doesn't exist, or adds new columns if it exists

USE greenmap_db;

-- Create Volunteers table if it doesn't exist
CREATE TABLE IF NOT EXISTS Volunteers (
    VolunteerID INT AUTO_INCREMENT PRIMARY KEY,
    UserID INT,
    FullName VARCHAR(100),
    DateOfBirth DATE,
    Email VARCHAR(100),
    SocialMedia VARCHAR(500),
    PermanentAddress TEXT,
    ClubName VARCHAR(200),
    ClubRole ENUM('Sáng lập', 'Đại diện'),
    AffiliatedOrganization VARCHAR(200),
    ActivityLinks TEXT,
    ActivityDescription TEXT,
    Achievements TEXT,
    ClubLogoPath VARCHAR(500),
    SkillSet VARCHAR(500),
    PreferredArea VARCHAR(200),
    Status VARCHAR(30) DEFAULT 'Pending',
    RegisteredDate DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (UserID) REFERENCES Users(UserID) ON DELETE CASCADE,
    INDEX idx_user_id (UserID),
    INDEX idx_status (Status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Add new columns if table exists but columns don't exist
-- Check and add FullName
SET @col_exists = (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS 
    WHERE TABLE_SCHEMA = 'greenmap_db' AND TABLE_NAME = 'Volunteers' AND COLUMN_NAME = 'FullName');
SET @sql = IF(@col_exists = 0, 
    'ALTER TABLE Volunteers ADD COLUMN FullName VARCHAR(100) AFTER UserID', 
    'SELECT "Column FullName already exists" AS message');
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- Check and add DateOfBirth
SET @col_exists = (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS 
    WHERE TABLE_SCHEMA = 'greenmap_db' AND TABLE_NAME = 'Volunteers' AND COLUMN_NAME = 'DateOfBirth');
SET @sql = IF(@col_exists = 0, 
    'ALTER TABLE Volunteers ADD COLUMN DateOfBirth DATE AFTER FullName', 
    'SELECT "Column DateOfBirth already exists" AS message');
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- Check and add Email
SET @col_exists = (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS 
    WHERE TABLE_SCHEMA = 'greenmap_db' AND TABLE_NAME = 'Volunteers' AND COLUMN_NAME = 'Email');
SET @sql = IF(@col_exists = 0, 
    'ALTER TABLE Volunteers ADD COLUMN Email VARCHAR(100) AFTER DateOfBirth', 
    'SELECT "Column Email already exists" AS message');
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- Check and add SocialMedia
SET @col_exists = (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS 
    WHERE TABLE_SCHEMA = 'greenmap_db' AND TABLE_NAME = 'Volunteers' AND COLUMN_NAME = 'SocialMedia');
SET @sql = IF(@col_exists = 0, 
    'ALTER TABLE Volunteers ADD COLUMN SocialMedia VARCHAR(500) AFTER Email', 
    'SELECT "Column SocialMedia already exists" AS message');
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- Check and add PermanentAddress
SET @col_exists = (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS 
    WHERE TABLE_SCHEMA = 'greenmap_db' AND TABLE_NAME = 'Volunteers' AND COLUMN_NAME = 'PermanentAddress');
SET @sql = IF(@col_exists = 0, 
    'ALTER TABLE Volunteers ADD COLUMN PermanentAddress TEXT AFTER SocialMedia', 
    'SELECT "Column PermanentAddress already exists" AS message');
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- Check and add ClubName
SET @col_exists = (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS 
    WHERE TABLE_SCHEMA = 'greenmap_db' AND TABLE_NAME = 'Volunteers' AND COLUMN_NAME = 'ClubName');
SET @sql = IF(@col_exists = 0, 
    'ALTER TABLE Volunteers ADD COLUMN ClubName VARCHAR(200) AFTER PermanentAddress', 
    'SELECT "Column ClubName already exists" AS message');
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- Check and add ClubRole
SET @col_exists = (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS 
    WHERE TABLE_SCHEMA = 'greenmap_db' AND TABLE_NAME = 'Volunteers' AND COLUMN_NAME = 'ClubRole');
SET @sql = IF(@col_exists = 0, 
    "ALTER TABLE Volunteers ADD COLUMN ClubRole ENUM('Sáng lập', 'Đại diện') AFTER ClubName", 
    'SELECT "Column ClubRole already exists" AS message');
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- Check and add AffiliatedOrganization
SET @col_exists = (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS 
    WHERE TABLE_SCHEMA = 'greenmap_db' AND TABLE_NAME = 'Volunteers' AND COLUMN_NAME = 'AffiliatedOrganization');
SET @sql = IF(@col_exists = 0, 
    'ALTER TABLE Volunteers ADD COLUMN AffiliatedOrganization VARCHAR(200) AFTER ClubRole', 
    'SELECT "Column AffiliatedOrganization already exists" AS message');
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- Check and add ActivityLinks
SET @col_exists = (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS 
    WHERE TABLE_SCHEMA = 'greenmap_db' AND TABLE_NAME = 'Volunteers' AND COLUMN_NAME = 'ActivityLinks');
SET @sql = IF(@col_exists = 0, 
    'ALTER TABLE Volunteers ADD COLUMN ActivityLinks TEXT AFTER AffiliatedOrganization', 
    'SELECT "Column ActivityLinks already exists" AS message');
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- Check and add ActivityDescription
SET @col_exists = (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS 
    WHERE TABLE_SCHEMA = 'greenmap_db' AND TABLE_NAME = 'Volunteers' AND COLUMN_NAME = 'ActivityDescription');
SET @sql = IF(@col_exists = 0, 
    'ALTER TABLE Volunteers ADD COLUMN ActivityDescription TEXT AFTER ActivityLinks', 
    'SELECT "Column ActivityDescription already exists" AS message');
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- Check and add Achievements
SET @col_exists = (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS 
    WHERE TABLE_SCHEMA = 'greenmap_db' AND TABLE_NAME = 'Volunteers' AND COLUMN_NAME = 'Achievements');
SET @sql = IF(@col_exists = 0, 
    'ALTER TABLE Volunteers ADD COLUMN Achievements TEXT AFTER ActivityDescription', 
    'SELECT "Column Achievements already exists" AS message');
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- Check and add ClubLogoPath
SET @col_exists = (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS 
    WHERE TABLE_SCHEMA = 'greenmap_db' AND TABLE_NAME = 'Volunteers' AND COLUMN_NAME = 'ClubLogoPath');
SET @sql = IF(@col_exists = 0, 
    'ALTER TABLE Volunteers ADD COLUMN ClubLogoPath VARCHAR(500) AFTER Achievements', 
    'SELECT "Column ClubLogoPath already exists" AS message');
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- Create VolunteerFiles table to store achievement files
CREATE TABLE IF NOT EXISTS VolunteerFiles (
    FileID INT AUTO_INCREMENT PRIMARY KEY,
    VolunteerID INT NOT NULL,
    FileName VARCHAR(255) NOT NULL,
    FilePath VARCHAR(500) NOT NULL,
    FileType VARCHAR(100) NOT NULL,
    FileSize BIGINT NOT NULL,
    UploadedAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (VolunteerID) REFERENCES Volunteers(VolunteerID) ON DELETE CASCADE,
    INDEX idx_volunteer_id (VolunteerID)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

