/**
 * Script to update Notifications table for priority notifications
 * Run: node scripts/update_notifications_table.js
 */

const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');

// Database configuration - using same config as database.js
const dbConfig = {
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '123456',
  database: process.env.DB_NAME || 'GreenMap_DB',
  multipleStatements: true
};

async function updateNotificationsTable() {
  let connection;
  
  try {
    console.log('🔌 Connecting to database...');
    connection = await mysql.createConnection(dbConfig);
    console.log('✅ Connected to database');
    
    // Check if Notifications table exists
    const [tables] = await connection.query(`
      SELECT TABLE_NAME 
      FROM INFORMATION_SCHEMA.TABLES 
      WHERE TABLE_SCHEMA = ? 
      AND TABLE_NAME = 'Notifications'
    `, [dbConfig.database]);
    
    if (tables.length === 0) {
      console.log('📝 Creating Notifications table...');
      await connection.query(`
        CREATE TABLE Notifications (
          NotificationID INT AUTO_INCREMENT PRIMARY KEY,
          UserID INT NULL,
          Title VARCHAR(200),
          Message VARCHAR(1000),
          Type VARCHAR(50),
          Priority ENUM('Low', 'Normal', 'High', 'Urgent') DEFAULT 'Normal' COMMENT 'Độ ưu tiên thông báo',
          RelatedEntityType VARCHAR(50) NULL COMMENT 'Loại entity liên quan: Post, Organization, Volunteer',
          RelatedEntityID INT NULL COMMENT 'ID của entity liên quan',
          ActionURL VARCHAR(500) NULL COMMENT 'URL để xử lý thông báo',
          IsRead TINYINT(1) DEFAULT 0,
          CreatedAt DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (UserID) REFERENCES Users(UserID) ON DELETE CASCADE,
          INDEX idx_priority (Priority),
          INDEX idx_related_entity (RelatedEntityType, RelatedEntityID),
          INDEX idx_unread_priority (UserID, IsRead, Priority)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
      `);
      console.log('✅ Notifications table created');
    } else {
      console.log('✅ Notifications table already exists');
    }
    
    // Check if Priority column exists
    const [columns] = await connection.query(`
      SELECT COLUMN_NAME 
      FROM INFORMATION_SCHEMA.COLUMNS 
      WHERE TABLE_SCHEMA = ? 
      AND TABLE_NAME = 'Notifications' 
      AND COLUMN_NAME = 'Priority'
    `, [dbConfig.database]);
    
    if (columns.length === 0) {
      console.log('📝 Adding Priority column...');
      await connection.query(`
        ALTER TABLE Notifications 
        ADD COLUMN Priority ENUM('Low', 'Normal', 'High', 'Urgent') DEFAULT 'Normal' COMMENT 'Độ ưu tiên thông báo'
      `);
      console.log('✅ Priority column added');
    } else {
      console.log('✅ Priority column already exists');
    }
    
    // Check if RelatedEntityType column exists
    const [columns2] = await connection.query(`
      SELECT COLUMN_NAME 
      FROM INFORMATION_SCHEMA.COLUMNS 
      WHERE TABLE_SCHEMA = ? 
      AND TABLE_NAME = 'Notifications' 
      AND COLUMN_NAME = 'RelatedEntityType'
    `, [dbConfig.database]);
    
    if (columns2.length === 0) {
      console.log('📝 Adding RelatedEntityType column...');
      await connection.query(`
        ALTER TABLE Notifications 
        ADD COLUMN RelatedEntityType VARCHAR(50) NULL COMMENT 'Loại entity liên quan: Post, Organization, Volunteer'
      `);
      console.log('✅ RelatedEntityType column added');
    } else {
      console.log('✅ RelatedEntityType column already exists');
    }
    
    // Check if RelatedEntityID column exists
    const [columns3] = await connection.query(`
      SELECT COLUMN_NAME 
      FROM INFORMATION_SCHEMA.COLUMNS 
      WHERE TABLE_SCHEMA = ? 
      AND TABLE_NAME = 'Notifications' 
      AND COLUMN_NAME = 'RelatedEntityID'
    `, [dbConfig.database]);
    
    if (columns3.length === 0) {
      console.log('📝 Adding RelatedEntityID column...');
      await connection.query(`
        ALTER TABLE Notifications 
        ADD COLUMN RelatedEntityID INT NULL COMMENT 'ID của entity liên quan'
      `);
      console.log('✅ RelatedEntityID column added');
    } else {
      console.log('✅ RelatedEntityID column already exists');
    }
    
    // Check if ActionURL column exists
    const [columns4] = await connection.query(`
      SELECT COLUMN_NAME 
      FROM INFORMATION_SCHEMA.COLUMNS 
      WHERE TABLE_SCHEMA = ? 
      AND TABLE_NAME = 'Notifications' 
      AND COLUMN_NAME = 'ActionURL'
    `, [dbConfig.database]);
    
    if (columns4.length === 0) {
      console.log('📝 Adding ActionURL column...');
      await connection.query(`
        ALTER TABLE Notifications 
        ADD COLUMN ActionURL VARCHAR(500) NULL COMMENT 'URL để xử lý thông báo'
      `);
      console.log('✅ ActionURL column added');
    } else {
      console.log('✅ ActionURL column already exists');
    }
    
    // Add indexes
    console.log('📝 Adding indexes...');
    try {
      await connection.query(`ALTER TABLE Notifications ADD INDEX idx_priority (Priority)`);
      console.log('✅ idx_priority index added');
    } catch (e) {
      if (!e.message.includes('Duplicate key name')) {
        throw e;
      }
      console.log('✅ idx_priority index already exists');
    }
    
    try {
      await connection.query(`ALTER TABLE Notifications ADD INDEX idx_related_entity (RelatedEntityType, RelatedEntityID)`);
      console.log('✅ idx_related_entity index added');
    } catch (e) {
      if (!e.message.includes('Duplicate key name')) {
        throw e;
      }
      console.log('✅ idx_related_entity index already exists');
    }
    
    try {
      await connection.query(`ALTER TABLE Notifications ADD INDEX idx_unread_priority (UserID, IsRead, Priority)`);
      console.log('✅ idx_unread_priority index added');
    } catch (e) {
      if (!e.message.includes('Duplicate key name')) {
        throw e;
      }
      console.log('✅ idx_unread_priority index already exists');
    }
    
    console.log('\n✅ Notifications table updated successfully!');
    
  } catch (error) {
    console.error('❌ Error updating table:', error.message);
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
updateNotificationsTable();

