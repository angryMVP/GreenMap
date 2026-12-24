-- Migration: Create UserProfiles table if not exists
USE GreenMap_DB;

CREATE TABLE IF NOT EXISTS UserProfiles (
    ProfileID INT AUTO_INCREMENT PRIMARY KEY,
    UserID INT,
    Gender VARCHAR(10),
    DateOfBirth DATE,
    Address VARCHAR(255),
    AvatarURL VARCHAR(255),
    ReputationScore FLOAT DEFAULT 0,
    LanguagePreference VARCHAR(20),
    CreatedAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (UserID) REFERENCES Users(UserID) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

