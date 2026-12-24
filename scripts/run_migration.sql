-- Migration Script: Add GoogleID column to Users table
-- Run this script in SQL Server Management Studio or sqlcmd

USE GreenMapDB;
GO

-- Check if column already exists
IF NOT EXISTS (
    SELECT * FROM INFORMATION_SCHEMA.COLUMNS 
    WHERE TABLE_NAME = 'Users' AND COLUMN_NAME = 'GoogleID'
)
BEGIN
    -- Add GoogleID column
    ALTER TABLE Users
    ADD GoogleID NVARCHAR(255) NULL;
    
    PRINT '✅ GoogleID column added successfully';
    
    -- Create index for faster lookups
    IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_Users_GoogleID')
    BEGIN
        CREATE INDEX IX_Users_GoogleID ON Users(GoogleID);
        PRINT '✅ Index IX_Users_GoogleID created successfully';
    END
    ELSE
    BEGIN
        PRINT 'ℹ️  Index IX_Users_GoogleID already exists';
    END
END
ELSE
BEGIN
    PRINT 'ℹ️  GoogleID column already exists';
END
GO

-- Verify the column was added
SELECT 
    COLUMN_NAME, 
    DATA_TYPE, 
    IS_NULLABLE,
    CHARACTER_MAXIMUM_LENGTH
FROM INFORMATION_SCHEMA.COLUMNS
WHERE TABLE_NAME = 'Users' AND COLUMN_NAME = 'GoogleID';
GO

