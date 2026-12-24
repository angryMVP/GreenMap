// Test database connection và tạo table (MySQL)
const { getPool } = require('./config/database');

async function setupDatabase() {
  try {
    console.log('🔌 Đang kết nối database MySQL...');
    const pool = await getPool();
    console.log('✅ Kết nối thành công!');
    
    // Kiểm tra table Users có tồn tại không
    console.log('\n📋 Kiểm tra table Users...');
    const [tables] = await pool.query(`
      SELECT TABLE_NAME 
      FROM INFORMATION_SCHEMA.TABLES 
      WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'Users'
    `);
    
    if (tables.length === 0) {
      console.log('❌ Table Users chưa tồn tại. Đang tạo...');
      
      // Tạo table Users (MySQL syntax)
      await pool.query(`
        CREATE TABLE Users (
          UserID INT AUTO_INCREMENT PRIMARY KEY,
          FullName VARCHAR(255),
          DisplayName VARCHAR(255),
          Email VARCHAR(255) UNIQUE NOT NULL,
          Phone VARCHAR(20),
          PasswordHash VARCHAR(255) NOT NULL,
          Role VARCHAR(50) DEFAULT 'User',
          Status VARCHAR(50) DEFAULT 'Active',
          GoogleID VARCHAR(255),
          CreatedAt DATETIME DEFAULT CURRENT_TIMESTAMP,
          LastLogin DATETIME,
          Gender VARCHAR(10),
          Birthday DATE,
          Address VARCHAR(500),
          Bio TEXT
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
      `);
      
      console.log('✅ Table Users đã được tạo!');
    } else {
      console.log('✅ Table Users đã tồn tại!');
    }
    
    // Hiển thị cấu trúc table
    console.log('\n📊 Cấu trúc table Users:');
    const [columns] = await pool.query(`
      SELECT 
        COLUMN_NAME,
        DATA_TYPE,
        CHARACTER_MAXIMUM_LENGTH,
        IS_NULLABLE
      FROM INFORMATION_SCHEMA.COLUMNS
      WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'Users'
      ORDER BY ORDINAL_POSITION
    `);
    
    console.table(columns);
    
    // Đếm số user
    const [countResult] = await pool.query('SELECT COUNT(*) as total FROM Users');
    const total = countResult[0].total;
    console.log(`\n👥 Tổng số users: ${total}`);
    
    // Liệt kê các email đã đăng ký
    if (total > 0) {
      const [users] = await pool.query('SELECT UserID, Email, Role, Status, CreatedAt FROM Users ORDER BY CreatedAt DESC LIMIT 10');
      console.log('\n📧 Danh sách users đã đăng ký (10 mới nhất):');
      console.table(users);
    }
    
    console.log('\n✅ Setup database hoàn tất!');
    process.exit(0);
    
  } catch (error) {
    console.error('❌ Lỗi:', error.message);
    console.error('Chi tiết:', error);
    process.exit(1);
  }
}

setupDatabase();
