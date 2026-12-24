CREATE DATABASE IF NOT EXISTS greenmap_db;
USE greenmap_db;

-- 1. USERS
CREATE TABLE Users (
    UserID INT AUTO_INCREMENT PRIMARY KEY,
    FullName VARCHAR(100) NOT NULL,
    DisplayName VARCHAR(100),
    Email VARCHAR(100) UNIQUE NOT NULL,
    Phone VARCHAR(20),
    PasswordHash VARCHAR(255) NOT NULL,
    GoogleID VARCHAR(255) NULL,
    Role VARCHAR(30) NOT NULL DEFAULT 'User',
    Status VARCHAR(20) DEFAULT 'Active',
    CreatedAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    LastLogin DATETIME NULL,
    CONSTRAINT chk_role CHECK (Role IN ('User','Volunteer','Driver','Admin','Moderator','Org','Reviewer'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. USER PROFILES
CREATE TABLE UserProfiles (
    ProfileID INT AUTO_INCREMENT PRIMARY KEY,
    UserID INT,
    Gender VARCHAR(10),
    DateOfBirth DATE,
    Address VARCHAR(255),
    AvatarURL LONGTEXT NULL,
    ReputationScore FLOAT DEFAULT 0,
    LanguagePreference VARCHAR(20),
    Bio TEXT NULL,
    CreatedAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (UserID) REFERENCES Users(UserID) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2.1 ITEM POSTS (Bài đăng đồ vật)
CREATE TABLE ItemPosts (
    PostID INT AUTO_INCREMENT PRIMARY KEY,
    UserID INT NOT NULL,                       -- Người đăng bài
    Title VARCHAR(200) NOT NULL,               -- Tiêu đề bài đăng
    Category ENUM('Đồ vật', 'Địa điểm') NOT NULL,  -- Danh mục
    ItemCondition ENUM('Mới', 'Đang sử dụng', 'Đã qua sử dụng', 'Hỏng', 'Khác') NOT NULL,  -- Tình trạng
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

-- 2.2 POST IMAGES (Hình ảnh của bài đăng - hỗ trợ nhiều ảnh)
CREATE TABLE PostImages (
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

-- 2.3 POST APPROVAL REQUESTS (Yêu cầu duyệt bài đăng)
CREATE TABLE PostApprovalRequests (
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
-- 3. VOLUNTEERS
CREATE TABLE Volunteers (
    VolunteerID INT AUTO_INCREMENT PRIMARY KEY,
    UserID INT,
    SkillSet VARCHAR(500),
    PreferredArea VARCHAR(200),
    Status VARCHAR(30) DEFAULT 'Pending',
    RegisteredDate DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (UserID) REFERENCES Users(UserID) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3.1 VOLUNTEER CERTIFICATIONS
CREATE TABLE VolunteerCertifications (
    CertID INT AUTO_INCREMENT PRIMARY KEY,
    VolunteerID INT,
    CertificateName VARCHAR(200),
    IssuingOrganization VARCHAR(200),
    IssueDate DATE,
    ExpiryDate DATE NULL,
    DocumentURL VARCHAR(500) NULL,
    FOREIGN KEY (VolunteerID) REFERENCES Volunteers(VolunteerID) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. DRIVERS
CREATE TABLE Drivers (
    DriverID INT AUTO_INCREMENT PRIMARY KEY,
    UserID INT,
    VehicleType VARCHAR(50),
    LicenseNumber VARCHAR(50) NOT NULL,
    VehiclePlate VARCHAR(20) NOT NULL,
    ExperienceYears INT,
    Status VARCHAR(30) DEFAULT 'Active',
    VerifiedByAdmin TINYINT(1) DEFAULT 0,
    VerifiedAt DATETIME NULL,
    FOREIGN KEY (UserID) REFERENCES Users(UserID) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. HAZARD REPORTS
CREATE TABLE HazardReports (
    HazardID INT AUTO_INCREMENT PRIMARY KEY,
    ReporterID INT,
    Type VARCHAR(50) NOT NULL,
    SeverityLevel INT CHECK (SeverityLevel BETWEEN 1 AND 5),
    Latitude FLOAT,
    Longitude FLOAT,
    Description VARCHAR(1000),
    Status VARCHAR(30) DEFAULT 'Active',
    CreatedAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    ResolvedAt DATETIME NULL,
    FOREIGN KEY (ReporterID) REFERENCES Users(UserID) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5.1 HAZARD CONFIRMATIONS
CREATE TABLE HazardConfirmations (
    ConfirmID INT AUTO_INCREMENT PRIMARY KEY,
    HazardID INT,
    ConfirmedBy INT,
    Note VARCHAR(500),
    ConfirmDate DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (HazardID) REFERENCES HazardReports(HazardID) ON DELETE CASCADE,
    FOREIGN KEY (ConfirmedBy) REFERENCES Users(UserID) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. TRIPS
CREATE TABLE Trips (
    TripID INT AUTO_INCREMENT PRIMARY KEY,
    DriverID INT,
    DriverLicenseNumber VARCHAR(50) NOT NULL,
    VehiclePlate VARCHAR(20) NOT NULL,
    StartLocation VARCHAR(255),
    EndLocation VARCHAR(255),
    StartTime DATETIME,
    EndTime DATETIME,
    Distance FLOAT,
    Purpose VARCHAR(200),
    Status VARCHAR(30) DEFAULT 'Planned',
    CreatedAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (DriverID) REFERENCES Drivers(DriverID) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6.1 TRIP LOGS
CREATE TABLE TripLogs (
    LogID INT AUTO_INCREMENT PRIMARY KEY,
    TripID INT,
    Timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
    Latitude FLOAT,
    Longitude FLOAT,
    Speed FLOAT,
    Note VARCHAR(255),
    StartLocation VARCHAR(255) NULL,
    EndLocation VARCHAR(255) NULL,
    FOREIGN KEY (TripID) REFERENCES Trips(TripID) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 7. CHARITABLE LOCATIONS
CREATE TABLE CharitableLocations (
    LocationID INT AUTO_INCREMENT PRIMARY KEY,
    Name VARCHAR(150) NOT NULL,
    Type VARCHAR(50),
    Address VARCHAR(255),
    Latitude FLOAT,
    Longitude FLOAT,
    ContactInfo VARCHAR(200),
    OpenHours VARCHAR(100),
    Status VARCHAR(30) DEFAULT 'Active',
    CreatedAt DATETIME DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 8. CONTRIBUTIONS (DONATIONS)
CREATE TABLE Contributions (
    ContributionID INT AUTO_INCREMENT PRIMARY KEY,
    UserID INT,
    Title VARCHAR(200),
    Description VARCHAR(1000),
    Quantity INT DEFAULT 1,
    ItemCondition VARCHAR(100),
    Location VARCHAR(255),
    Latitude FLOAT,
    Longitude FLOAT,
    CreatedAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    Status VARCHAR(30) DEFAULT 'Available',
    ClaimedByUserID INT NULL,
    ClaimedAt DATETIME NULL,
    FOREIGN KEY (UserID) REFERENCES Users(UserID) ON DELETE CASCADE,
    FOREIGN KEY (ClaimedByUserID) REFERENCES Users(UserID) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 9. POSTS
CREATE TABLE Posts (
    PostID INT AUTO_INCREMENT PRIMARY KEY,
    AuthorID INT,
    Title VARCHAR(200),
    Body VARCHAR(2000),
    CreatedAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    Status VARCHAR(30) DEFAULT 'Published',
    FOREIGN KEY (AuthorID) REFERENCES Users(UserID) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 10. REPORTS
CREATE TABLE Reports (
    ReportID INT AUTO_INCREMENT PRIMARY KEY,
    ReporterID INT,
    ReportType VARCHAR(30),
    TargetUserID INT NULL,
    TargetPostID INT NULL,
    TargetHazardID INT NULL,
    TargetContributionID INT NULL,
    Reason VARCHAR(1000),
    Status VARCHAR(30) DEFAULT 'Pending',
    ModeratorID INT NULL,
    ActionTaken VARCHAR(500) NULL,
    CreatedAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_report_type CHECK (ReportType IN ('User','Post','Hazard','Contribution','Other')),
    FOREIGN KEY (ReporterID) REFERENCES Users(UserID) ON DELETE SET NULL,
    FOREIGN KEY (ModeratorID) REFERENCES Users(UserID) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 11. MODERATION LOGS
CREATE TABLE ModerationLogs (
    LogID INT AUTO_INCREMENT PRIMARY KEY,
    ModeratorID INT NULL,
    ActionType VARCHAR(100),
    EntityType VARCHAR(50),
    EntityID INT NULL,
    Description VARCHAR(1000),
    Timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (ModeratorID) REFERENCES Users(UserID) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 12. NOTIFICATIONS
CREATE TABLE Notifications (
    NotificationID INT AUTO_INCREMENT PRIMARY KEY,
    UserID INT,
    Title VARCHAR(200),
    Message VARCHAR(1000),
    Type VARCHAR(50),
    IsRead TINYINT(1) DEFAULT 0,
    CreatedAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (UserID) REFERENCES Users(UserID) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 13. USER FEEDBACK
CREATE TABLE UserFeedback (
    FeedbackID INT AUTO_INCREMENT PRIMARY KEY,
    UserID INT,
    Rating INT CHECK (Rating BETWEEN 1 AND 5),
    Comment VARCHAR(1000),
    CreatedAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (UserID) REFERENCES Users(UserID) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 14. SYSTEM LOGS
CREATE TABLE SystemLogs (
    LogID INT AUTO_INCREMENT PRIMARY KEY,
    LogType VARCHAR(50),
    Message VARCHAR(1000),
    CreatedAt DATETIME DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 15. PASSWORD RESETS (Quên mật khẩu)
CREATE TABLE PasswordResets (
    ResetID INT AUTO_INCREMENT PRIMARY KEY,
    UserID INT NOT NULL,
    Email VARCHAR(100) NOT NULL,
    OTPCode VARCHAR(10) NOT NULL,
    OTPHash VARCHAR(255) NOT NULL,
    ExpiresAt DATETIME NOT NULL,
    Used BOOLEAN DEFAULT FALSE,
    CreatedAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    UsedAt DATETIME NULL,
    FOREIGN KEY (UserID) REFERENCES Users(UserID) ON DELETE CASCADE,
    INDEX idx_email (Email),
    INDEX idx_otp_code (OTPCode),
    INDEX idx_expires (ExpiresAt)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 13. ORGANIZATIONS (Đăng ký Tổ chức)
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

-- 13.1 ORGANIZATION FILES (Files đính kèm của tổ chức)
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

