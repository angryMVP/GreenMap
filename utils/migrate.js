require('dotenv').config();
const mysql = require('mysql2/promise');
const fs = require('fs');
const path = require('path');

async function runMigration() {
  // Use same config as database.js
  const config = {
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '123456', // Use same default as database.js
    database: process.env.DB_NAME || 'GreenMap_DB',
    multipleStatements: true
  };
  
  console.log('🔌 Connecting to database:', {
    host: config.host,
    port: config.port,
    database: config.database,
    user: config.user
  });
  
  const connection = await mysql.createConnection(config);

  try {
    console.log('🔄 Running migration: Create UserProfiles table...');
    
    // Read migration file
    const migrationPath = path.join(__dirname, '../migrations/create_userprofiles_table.sql');
    const sql = fs.readFileSync(migrationPath, 'utf8');
    
    // Execute migration
    await connection.query(sql);
    
    console.log('✅ Migration completed successfully!');
    
    // Verify table exists
    const [tables] = await connection.query(
      "SHOW TABLES LIKE 'UserProfiles'"
    );
    
    if (tables.length > 0) {
      console.log('✅ UserProfiles table exists');
    } else {
      console.log('⚠️  UserProfiles table not found after migration');
    }
    
  } catch (error) {
    console.error('❌ Migration error:', error.message);
    throw error;
  } finally {
    await connection.end();
  }
}

// Run if called directly
if (require.main === module) {
  runMigration()
    .then(() => process.exit(0))
    .catch((error) => {
      console.error(error);
      process.exit(1);
    });
}

module.exports = { runMigration };

