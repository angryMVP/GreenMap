require('dotenv').config();
const mysql = require('mysql2/promise');

async function changeAvatarURLToText() {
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
    console.log('🔄 Changing AvatarURL column type to LONGTEXT...');
    
    // Check current column type
    const [columns] = await connection.query(`
      SELECT COLUMN_TYPE 
      FROM INFORMATION_SCHEMA.COLUMNS 
      WHERE TABLE_SCHEMA = ? 
      AND TABLE_NAME = 'UserProfiles' 
      AND COLUMN_NAME = 'AvatarURL'
    `, [config.database]);
    
    if (columns.length === 0) {
      console.log('⚠️  AvatarURL column does not exist');
      return;
    }
    
    const currentType = columns[0].COLUMN_TYPE;
    console.log('Current AvatarURL type:', currentType);
    
    if (currentType.includes('TEXT')) {
      console.log('✅ AvatarURL is already TEXT type');
    } else {
      // Change to LONGTEXT to support large base64 images
      await connection.query(`
        ALTER TABLE UserProfiles 
        MODIFY COLUMN AvatarURL LONGTEXT NULL
      `);
      console.log('✅ AvatarURL column changed to LONGTEXT successfully!');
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
  changeAvatarURLToText()
    .then(() => process.exit(0))
    .catch((error) => {
      console.error(error);
      process.exit(1);
    });
}

module.exports = { changeAvatarURLToText };

