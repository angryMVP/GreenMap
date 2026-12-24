require('dotenv').config();
const mysql = require('mysql2/promise');

async function addBioColumn() {
  const config = {
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '123456',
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
    console.log('🔄 Adding Bio column to UserProfiles table...');
    
    // Check if column exists
    const [columns] = await connection.query(`
      SELECT COUNT(*) as count 
      FROM INFORMATION_SCHEMA.COLUMNS 
      WHERE TABLE_SCHEMA = ? 
      AND TABLE_NAME = 'UserProfiles' 
      AND COLUMN_NAME = 'Bio'
    `, [config.database]);
    
    if (columns[0].count > 0) {
      console.log('✅ Bio column already exists');
    } else {
      // Add Bio column
      await connection.query(`
        ALTER TABLE UserProfiles 
        ADD COLUMN Bio TEXT NULL AFTER LanguagePreference
      `);
      console.log('✅ Bio column added successfully!');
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
  addBioColumn()
    .then(() => process.exit(0))
    .catch((error) => {
      console.error(error);
      process.exit(1);
    });
}

module.exports = { addBioColumn };

