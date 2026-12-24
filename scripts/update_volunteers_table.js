/**
 * Script to update Volunteers table with new columns for volunteer registration
 */

require('dotenv').config();
const mysql = require('mysql2/promise');
const fs = require('fs');
const path = require('path');

async function updateVolunteersTable() {
  let connection;
  
  try {
    // Create connection
    connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'greenmap_db',
      multipleStatements: true
    });

    console.log('Connected to database');

    // Read SQL file
    const sqlFile = path.join(__dirname, '..', 'migrations', 'update_volunteers_table.sql');
    const sql = fs.readFileSync(sqlFile, 'utf8');

    // Execute SQL
    console.log('Executing migration...');
    await connection.query(sql);

    console.log('✅ Volunteers table updated successfully!');
    console.log('✅ VolunteerFiles table created successfully!');

  } catch (error) {
    console.error('❌ Error updating Volunteers table:', error);
    if (error.code === 'ER_DUP_FIELDNAME') {
      console.log('⚠️  Some columns may already exist. Skipping...');
    } else if (error.code === 'ER_NO_SUCH_TABLE') {
      console.log('⚠️  Volunteers table does not exist. Creating it...');
      // The SQL script should handle table creation, so this shouldn't happen
      // but if it does, we'll try to create the table
      try {
        await connection.query(`
          CREATE TABLE IF NOT EXISTS Volunteers (
            VolunteerID INT AUTO_INCREMENT PRIMARY KEY,
            UserID INT,
            FullName VARCHAR(100),
            DateOfBirth DATE,
            Email VARCHAR(100),
            SocialMedia VARCHAR(500),
            PermanentAddress TEXT,
            ClubName VARCHAR(200),
            ClubRole ENUM('Sáng lập', 'Đại diện'),
            AffiliatedOrganization VARCHAR(200),
            ActivityLinks TEXT,
            ActivityDescription TEXT,
            Achievements TEXT,
            ClubLogoPath VARCHAR(500),
            SkillSet VARCHAR(500),
            PreferredArea VARCHAR(200),
            Status VARCHAR(30) DEFAULT 'Pending',
            RegisteredDate DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (UserID) REFERENCES Users(UserID) ON DELETE CASCADE
          ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
        `);
        console.log('✅ Volunteers table created successfully!');
        // Retry the migration
        const sql = fs.readFileSync(sqlFile, 'utf8');
        await connection.query(sql);
        console.log('✅ Migration completed successfully!');
      } catch (createError) {
        console.error('❌ Error creating Volunteers table:', createError);
        throw createError;
      }
    } else {
      throw error;
    }
  } finally {
    if (connection) {
      await connection.end();
      console.log('Database connection closed');
    }
  }
}

// Run migration
updateVolunteersTable()
  .then(() => {
    console.log('Migration completed');
    process.exit(0);
  })
  .catch((error) => {
    console.error('Migration failed:', error);
    process.exit(1);
  });

