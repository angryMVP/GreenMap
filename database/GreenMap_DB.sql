CREATE DATABASE GreenMap_DB;
GO
USE GreenMap_DB;
GO

-- 1. USERS
CREATE TABLE Users (
    UserID INT IDENTITY(1,1) PRIMARY KEY,
    FullName NVARCHAR(100) NOT NULL,
    DisplayName NVARCHAR(100),
    Email NVARCHAR(100) UNIQUE NOT NULL,
    Phone NVARCHAR(20),
    PasswordHash NVARCHAR(255) NOT NULL,
    Role NVARCHAR(30) NOT NULL CHECK (Role IN ('User','Volunteer','Driver','Admin','Moderator','Org')),
    Status NVARCHAR(20) DEFAULT 'Active',
    CreatedAt DATETIME DEFAULT GETDATE(),
    LastLogin DATETIME
);
GO

-- 2. USER PROFILES
CREATE TABLE UserProfiles (
    ProfileID INT IDENTITY(1,1) PRIMARY KEY,
    UserID INT,
    Gender NVARCHAR(10),
    Date of Birth DATE,
    Address NVARCHAR(255),
    AvatarURL NVARCHAR(255),
    ReputationScore FLOAT DEFAULT 0,
    LanguagePreference NVARCHAR(20),
    CreatedAt DATETIME DEFAULT GETDATE()
);
GO

-- 3. VOLUNTEERS
CREATE TABLE Volunteers (
    VolunteerID INT IDENTITY(1,1) PRIMARY KEY,
    UserID INT,
    SkillSet NVARCHAR(500),
    PreferredArea NVARCHAR(200),
    Status NVARCHAR(30) DEFAULT 'Pending',
    RegisteredDate DATETIME DEFAULT GETDATE()
);
GO

-- 3.1 VOLUNTEER CERTIFICATIONS
CREATE TABLE VolunteerCertifications (
    CertID INT IDENTITY(1,1) PRIMARY KEY,
    VolunteerID INT,
    CertificateName NVARCHAR(200),
    IssuingOrganization NVARCHAR(200),
    IssueDate DATE,
    ExpiryDate DATE NULL,
    DocumentURL NVARCHAR(500) NULL
);
GO

-- 4. DRIVERS
CREATE TABLE Drivers (
    DriverID INT IDENTITY(1,1) PRIMARY KEY,
    UserID INT,
    VehicleType NVARCHAR(50),
    LicenseNumber NVARCHAR(50) NOT NULL,
    VehiclePlate NVARCHAR(20) NOT NULL,
    ExperienceYears INT,
    Status NVARCHAR(30) DEFAULT 'Active',
    VerifiedByAdmin BIT DEFAULT 0,
    VerifiedAt DATETIME NULL
);
GO

-- 5. HAZARD REPORTS
CREATE TABLE HazardReports (
    HazardID INT IDENTITY(1,1) PRIMARY KEY,
    ReporterID INT,
    Type NVARCHAR(50) NOT NULL,
    SeverityLevel INT CHECK (SeverityLevel BETWEEN 1 AND 5),
    Latitude FLOAT,
    Longitude FLOAT,
    Description NVARCHAR(1000),
    Status NVARCHAR(30) DEFAULT 'Active',
    CreatedAt DATETIME DEFAULT GETDATE(),
    ResolvedAt DATETIME NULL
);
GO

-- 5.1 HAZARD CONFIRMATIONS
CREATE TABLE HazardConfirmations (
    ConfirmID INT IDENTITY(1,1) PRIMARY KEY,
    HazardID INT,
    ConfirmedBy INT,
    Note NVARCHAR(500),
    ConfirmDate DATETIME DEFAULT GETDATE()
);
GO

-- 6. TRIPS
CREATE TABLE Trips (
    TripID INT IDENTITY(1,1) PRIMARY KEY,
    DriverID INT,
    DriverLicenseNumber NVARCHAR(50) NOT NULL,
    VehiclePlate NVARCHAR(20) NOT NULL,
    StartLocation NVARCHAR(255),
    EndLocation NVARCHAR(255),
    StartTime DATETIME,
    EndTime DATETIME,
    Distance FLOAT,
    Purpose NVARCHAR(200),
    Status NVARCHAR(30) DEFAULT 'Planned',
    CreatedAt DATETIME DEFAULT GETDATE()
);
GO

-- 6.1 TRIP LOGS
CREATE TABLE TripLogs (
    LogID INT IDENTITY(1,1) PRIMARY KEY,
    TripID INT,
    Timestamp DATETIME DEFAULT GETDATE(),
    Latitude FLOAT,
    Longitude FLOAT,
    Speed FLOAT,
    Note NVARCHAR(255),
    StartLocation NVARCHAR(255) NULL,
    EndLocation NVARCHAR(255) NULL
);
GO

-- 7. CHARITABLE LOCATIONS
CREATE TABLE CharitableLocations (
    LocationID INT IDENTITY(1,1) PRIMARY KEY,
    Name NVARCHAR(150) NOT NULL,
    Type NVARCHAR(50),
    Address NVARCHAR(255),
    Latitude FLOAT,
    Longitude FLOAT,
    ContactInfo NVARCHAR(200),
    OpenHours NVARCHAR(100),
    Status NVARCHAR(30) DEFAULT 'Active',
    CreatedAt DATETIME DEFAULT GETDATE()
);
GO

-- 8. CONTRIBUTIONS (DONATIONS)
CREATE TABLE Contributions (
    ContributionID INT IDENTITY(1,1) PRIMARY KEY,
    UserID INT,
    Title NVARCHAR(200),
    Description NVARCHAR(1000),
    Quantity INT DEFAULT 1,
    Condition NVARCHAR(100),
    Location NVARCHAR(255),
    Latitude FLOAT,
    Longitude FLOAT,
    CreatedAt DATETIME DEFAULT GETDATE(),
    Status NVARCHAR(30) DEFAULT 'Available',
    ClaimedByUserID INT NULL,
    ClaimedAt DATETIME NULL
);
GO

-- 9. POSTS
CREATE TABLE Posts (
    PostID INT IDENTITY(1,1) PRIMARY KEY,
    AuthorID INT,
    Title NVARCHAR(200),
    Body NVARCHAR(2000),
    CreatedAt DATETIME DEFAULT GETDATE(),
    Status NVARCHAR(30) DEFAULT 'Published'
);
GO

-- 10. REPORTS
CREATE TABLE Reports (
    ReportID INT IDENTITY(1,1) PRIMARY KEY,
    ReporterID INT,
    ReportType NVARCHAR(30) CHECK (ReportType IN ('User','Post','Hazard','Contribution','Other')),
    TargetUserID INT NULL,
    TargetPostID INT NULL,
    TargetHazardID INT NULL,
    TargetContributionID INT NULL,
    Reason NVARCHAR(1000),
    Status NVARCHAR(30) DEFAULT 'Pending',
    ModeratorID INT NULL,
    ActionTaken NVARCHAR(500) NULL,
    CreatedAt DATETIME DEFAULT GETDATE()
);
GO

-- 11. MODERATION LOGS
CREATE TABLE ModerationLogs (
    LogID INT IDENTITY(1,1) PRIMARY KEY,
    ModeratorID INT NULL,
    ActionType NVARCHAR(100),
    EntityType NVARCHAR(50),
    EntityID INT NULL,
    Description NVARCHAR(1000),
    Timestamp DATETIME DEFAULT GETDATE()
);
GO

-- 12. NOTIFICATIONS
CREATE TABLE Notifications (
    NotificationID INT IDENTITY(1,1) PRIMARY KEY,
    UserID INT,
    Title NVARCHAR(200),
    Message NVARCHAR(1000),
    Type NVARCHAR(50),
    IsRead BIT DEFAULT 0,
    CreatedAt DATETIME DEFAULT GETDATE()
);
GO

-- 13. USER FEEDBACK
CREATE TABLE UserFeedback (
    FeedbackID INT IDENTITY(1,1) PRIMARY KEY,
    UserID INT,
    Rating INT CHECK (Rating BETWEEN 1 AND 5),
    Comment NVARCHAR(1000),
    CreatedAt DATETIME DEFAULT GETDATE()
);
GO

-- 14. SYSTEM LOGS
CREATE TABLE SystemLogs (
    LogID INT IDENTITY(1,1) PRIMARY KEY,
    LogType NVARCHAR(50),
    Message NVARCHAR(1000),
    CreatedAt DATETIME DEFAULT GETDATE()
);
GO
