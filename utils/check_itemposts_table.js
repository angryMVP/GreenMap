// Script để kiểm tra và tạo bảng ItemPosts nếu chưa có
const { getPool } = require('../config/database');

async function checkAndCreateTables() {
  try {
    const pool = await getPool();
    
    // Kiểm tra bảng ItemPosts có tồn tại không
    const [tables] = await pool.query(`
      SELECT TABLE_NAME 
      FROM information_schema.TABLES 
      WHERE TABLE_SCHEMA = DATABASE() 
      AND TABLE_NAME = 'ItemPosts'
    `);
    
    if (tables.length === 0) {
      console.log('⚠️  Bảng ItemPosts chưa tồn tại. Đang tạo...');
      
      // Tạo bảng ItemPosts
      await pool.query(`
        CREATE TABLE ItemPosts (
          PostID INT AUTO_INCREMENT PRIMARY KEY,
          UserID INT NOT NULL,
          Title VARCHAR(200) NOT NULL,
          Category ENUM('Đồ vật', 'Địa điểm') NOT NULL,
          \`Condition\` ENUM('Mới', 'Đang sử dụng', 'Đã qua sử dụng', 'Hỏng', 'Khác') NOT NULL,
          Address VARCHAR(255) NOT NULL,
          Latitude DECIMAL(10, 8) NOT NULL,
          Longitude DECIMAL(11, 8) NOT NULL,
          ContactEmail VARCHAR(100),
          ContactPhone VARCHAR(20),
          Description TEXT,
          ApprovalStatus ENUM('Chờ duyệt', 'Đã duyệt', 'Từ chối') DEFAULT 'Chờ duyệt',
          ReviewerID INT NULL,
          ReviewedAt DATETIME NULL,
          RejectionReason TEXT NULL,
          Status ENUM('Active', 'Inactive', 'Completed', 'Deleted') DEFAULT 'Active',
          CreatedAt DATETIME DEFAULT CURRENT_TIMESTAMP,
          UpdatedAt DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
          FOREIGN KEY (UserID) REFERENCES Users(UserID) ON DELETE CASCADE,
          FOREIGN KEY (ReviewerID) REFERENCES Users(UserID) ON DELETE SET NULL,
          INDEX idx_category (Category),
          INDEX idx_approval_status (ApprovalStatus),
          INDEX idx_location (Latitude, Longitude),
          INDEX idx_created_at (CreatedAt)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
      `);
      
      console.log('✅ Đã tạo bảng ItemPosts');
    } else {
      console.log('✅ Bảng ItemPosts đã tồn tại');
    }
    
    // Kiểm tra bảng PostImages
    const [imageTables] = await pool.query(`
      SELECT TABLE_NAME 
      FROM information_schema.TABLES 
      WHERE TABLE_SCHEMA = DATABASE() 
      AND TABLE_NAME = 'PostImages'
    `);
    
    if (imageTables.length === 0) {
      console.log('⚠️  Bảng PostImages chưa tồn tại. Đang tạo...');
      
      await pool.query(`
        CREATE TABLE PostImages (
          ImageID INT AUTO_INCREMENT PRIMARY KEY,
          PostID INT NOT NULL,
          ImageURL LONGTEXT NOT NULL,
          ImageOrder INT DEFAULT 0,
          IsPrimary TINYINT(1) DEFAULT 0,
          CreatedAt DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (PostID) REFERENCES ItemPosts(PostID) ON DELETE CASCADE,
          INDEX idx_post_id (PostID),
          INDEX idx_is_primary (IsPrimary)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
      `);
      
      console.log('✅ Đã tạo bảng PostImages');
    } else {
      console.log('✅ Bảng PostImages đã tồn tại');
      
      // Kiểm tra và cập nhật cột ImageURL nếu cần
      const [columns] = await pool.query(`
        SELECT DATA_TYPE, CHARACTER_MAXIMUM_LENGTH
        FROM information_schema.COLUMNS
        WHERE TABLE_SCHEMA = DATABASE()
        AND TABLE_NAME = 'PostImages'
        AND COLUMN_NAME = 'ImageURL'
      `);
      
      if (columns.length > 0 && columns[0].DATA_TYPE === 'varchar') {
        console.log('⚠️  Cột ImageURL đang là VARCHAR, đang cập nhật sang LONGTEXT...');
        await pool.query(`
          ALTER TABLE PostImages 
          MODIFY COLUMN ImageURL LONGTEXT NOT NULL
        `);
        console.log('✅ Đã cập nhật cột ImageURL thành LONGTEXT');
      } else if (columns.length > 0 && columns[0].DATA_TYPE === 'longtext') {
        console.log('✅ Cột ImageURL đã là LONGTEXT');
      }
    }
    
    // Kiểm tra bảng PostApprovalRequests
    const [requestTables] = await pool.query(`
      SELECT TABLE_NAME 
      FROM information_schema.TABLES 
      WHERE TABLE_SCHEMA = DATABASE() 
      AND TABLE_NAME = 'PostApprovalRequests'
    `);
    
    if (requestTables.length === 0) {
      console.log('⚠️  Bảng PostApprovalRequests chưa tồn tại. Đang tạo...');
      
      await pool.query(`
        CREATE TABLE PostApprovalRequests (
          RequestID INT AUTO_INCREMENT PRIMARY KEY,
          PostID INT NOT NULL,
          RequestedBy INT NOT NULL,
          AssignedTo INT NULL,
          Status ENUM('Pending', 'In Review', 'Approved', 'Rejected') DEFAULT 'Pending',
          Priority ENUM('Low', 'Normal', 'High') DEFAULT 'Normal',
          RequestedAt DATETIME DEFAULT CURRENT_TIMESTAMP,
          AssignedAt DATETIME NULL,
          ReviewedAt DATETIME NULL,
          Notes TEXT NULL,
          FOREIGN KEY (PostID) REFERENCES ItemPosts(PostID) ON DELETE CASCADE,
          FOREIGN KEY (RequestedBy) REFERENCES Users(UserID) ON DELETE CASCADE,
          FOREIGN KEY (AssignedTo) REFERENCES Users(UserID) ON DELETE SET NULL,
          INDEX idx_status (Status),
          INDEX idx_assigned_to (AssignedTo),
          INDEX idx_requested_at (RequestedAt)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
      `);
      
      console.log('✅ Đã tạo bảng PostApprovalRequests');
    } else {
      console.log('✅ Bảng PostApprovalRequests đã tồn tại');
    }
    
    console.log('✅ Tất cả các bảng đã sẵn sàng!');
    return true;
  } catch (error) {
    console.error('❌ Lỗi kiểm tra/tạo bảng:', error);
    throw error;
  }
}

// Chạy nếu được gọi trực tiếp
if (require.main === module) {
  checkAndCreateTables()
    .then(() => {
      console.log('Hoàn thành!');
      process.exit(0);
    })
    .catch((error) => {
      console.error('Lỗi:', error);
      process.exit(1);
    });
}

module.exports = { checkAndCreateTables };

