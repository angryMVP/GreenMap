/**
 * Script to create Organizations table for organization registration
 * Run: node scripts/create_organizations_table.js
 */

const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');

// Database configuration - using same config as database.js
const dbConfig = {
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '123456', // Same as config/database.js
  database: process.env.DB_NAME || 'GreenMap_DB', // Note: capital letters
  multipleStatements: true
};

async function createOrganizationsTable() {
  let connection;
  
  try {
    console.log('🔌 Connecting to database...');
    connection = await mysql.createConnection(dbConfig);
    console.log('✅ Connected to database');
    
    // Read SQL file
    const sqlPath = path.join(__dirname, '..', 'migrations', 'create_organizations_table.sql');
    const sql = fs.readFileSync(sqlPath, 'utf8');
    
    console.log('📝 Executing migration...');
    await connection.query(sql);
    
    console.log('✅ Organizations table created successfully!');
    console.log('✅ OrganizationFiles table created successfully!');
    
    // Verify tables exist
    const [tables] = await connection.query(`
      SELECT TABLE_NAME 
      FROM INFORMATION_SCHEMA.TABLES 
      WHERE TABLE_SCHEMA = ? 
      AND TABLE_NAME IN ('Organizations', 'OrganizationFiles')
    `, [dbConfig.database]);
    
    console.log('\n📊 Created tables:');
    tables.forEach(table => {
      console.log(`   - ${table.TABLE_NAME}`);
    });
    
  } catch (error) {
    console.error('❌ Error creating tables:', error.message);
    if (error.sql) {
      console.error('SQL:', error.sql);
    }
    process.exit(1);
  } finally {
    if (connection) {
      await connection.end();
      console.log('\n🔌 Database connection closed');
    }
  }
}

// Run migration
createOrganizationsTable();

