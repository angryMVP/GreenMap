const mysql = require('mysql2/promise');

// MySQL connection configuration
const config = {
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '123456', // TODO: Thay đổi password MySQL của bạn ở đây hoặc dùng file .env
  database: process.env.DB_NAME || 'GreenMap_DB',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  enableKeepAlive: true,
  keepAliveInitialDelay: 0,
  charset: 'utf8mb4'
};

// Debug: Log connection config (without password)
console.log('🔌 Database connection config:', {
  host: config.host,
  port: config.port,
  database: config.database,
  user: config.user,
  note: 'Using MySQL connection pool'
});

let pool = null;
let isConnecting = false;

async function getPool() {
  // If pool already exists and is valid, return it
  if (pool) {
    try {
      // Test if pool is still valid
      const testConnection = await pool.getConnection();
      await testConnection.ping();
      testConnection.release();
      return pool;
    } catch (err) {
      // Pool is invalid, reset it
      console.warn('⚠️  Pool invalid, recreating...');
      pool = null;
    }
  }

  // If already connecting, wait a bit and retry
  if (isConnecting) {
    await new Promise(resolve => setTimeout(resolve, 1000));
    if (pool) {
      return pool;
    }
  }

  // Create new connection pool
  isConnecting = true;
  try {
    pool = mysql.createPool(config);
    
    // Test connection
    const connection = await pool.getConnection();
    await connection.ping();
    connection.release();
    
    // Ensure UserProfiles table exists (only once, use pool.query to avoid connection issues)
    if (!pool._userProfilesTableCreated) {
      // Also check ItemPosts tables
      try {
        const { checkAndCreateTables } = require('../utils/check_itemposts_table');
        await checkAndCreateTables();
      } catch (err) {
        console.warn('⚠️  Could not check/create ItemPosts tables:', err.message);
        // Don't fail the connection, just log the warning
      }
      
      try {
        await pool.query(`
          CREATE TABLE IF NOT EXISTS UserProfiles (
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
          ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
        `);
        
        // Update AvatarURL column type if it exists and is not LONGTEXT
        try {
          const [columns] = await pool.query(`
            SELECT COLUMN_TYPE 
            FROM INFORMATION_SCHEMA.COLUMNS 
            WHERE TABLE_SCHEMA = ? 
            AND TABLE_NAME = 'UserProfiles' 
            AND COLUMN_NAME = 'AvatarURL'
          `, [config.database]);
          
          if (columns.length > 0 && !columns[0].COLUMN_TYPE.includes('TEXT')) {
            await pool.query(`
              ALTER TABLE UserProfiles 
              MODIFY COLUMN AvatarURL LONGTEXT NULL
            `);
            console.log('✅ AvatarURL column updated to LONGTEXT');
          }
        } catch (alterErr) {
          console.warn('⚠️  Could not update AvatarURL column:', alterErr.message);
        }
        
        // Add Bio column if table exists but column doesn't
        try {
          // Check if Bio column exists
          const [columns] = await pool.query(`
            SELECT COUNT(*) as count 
            FROM INFORMATION_SCHEMA.COLUMNS 
            WHERE TABLE_SCHEMA = ? 
            AND TABLE_NAME = 'UserProfiles' 
            AND COLUMN_NAME = 'Bio'
          `, [config.database]);
          
          if (columns[0].count === 0) {
            // Column doesn't exist, add it
            await pool.query(`
              ALTER TABLE UserProfiles 
              ADD COLUMN Bio TEXT NULL AFTER LanguagePreference
            `);
            console.log('✅ Bio column added to UserProfiles table');
          }
        } catch (alterErr) {
          // Error adding column, might already exist
          console.warn('⚠️  Could not add Bio column (might already exist):', alterErr.message);
        }
        pool._userProfilesTableCreated = true;
        console.log('✅ UserProfiles table verified/created');
      } catch (tableErr) {
        // If Users table doesn't exist, skip (will fail on first query anyway)
        if (!tableErr.message.includes('Users')) {
          console.warn('⚠️  Could not create UserProfiles table:', tableErr.message);
        }
      }
    }
    
    console.log('✅ Connected to MySQL');
    isConnecting = false;
    return pool;
  } catch (err) {
    isConnecting = false;
    console.error('❌ Database connection error:', err.message);
    pool = null;
    throw err;
  }
}

async function closePool() {
  if (pool) {
    await pool.end();
    pool = null;
    console.log('Database connection closed');
  }
}

module.exports = {
  getPool,
  closePool,
  mysql,
};
