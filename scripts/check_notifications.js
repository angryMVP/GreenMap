/**
 * Script to check notifications in database
 * Usage: node scripts/check_notifications.js [volunteerId]
 */

require('dotenv').config();
const { getPool } = require('../config/database');

async function checkNotifications(volunteerId = null) {
  const pool = await getPool();
  
  try {
    console.log('\n=== Checking Notifications ===\n');
    
    // Check moderators
    const [moderators] = await pool.query(`
      SELECT UserID, FullName, Email, Role, Status
      FROM Users 
      WHERE Role IN ('Moderator', 'Admin')
    `);
    
    console.log(`Found ${moderators.length} moderators/admins:`);
    moderators.forEach(mod => {
      console.log(`  - UserID: ${mod.UserID}, Name: ${mod.FullName}, Role: ${mod.Role}, Status: ${mod.Status}`);
    });
    
    // Check notifications
    let query = `
      SELECT 
        NotificationID,
        UserID,
        Title,
        Message,
        Type,
        Priority,
        RelatedEntityType,
        RelatedEntityID,
        ActionURL,
        IsRead,
        CreatedAt
      FROM Notifications
    `;
    
    const params = [];
    if (volunteerId) {
      query += ` WHERE RelatedEntityType = 'Volunteer' AND RelatedEntityID = ?`;
      params.push(volunteerId);
    } else {
      query += ` WHERE RelatedEntityType = 'Volunteer' OR RelatedEntityType = 'Organization'`;
    }
    
    query += ` ORDER BY CreatedAt DESC LIMIT 20`;
    
    const [notifications] = await pool.query(query, params);
    
    console.log(`\nFound ${notifications.length} notifications:`);
    notifications.forEach(notif => {
      console.log(`\n  NotificationID: ${notif.NotificationID}`);
      console.log(`  UserID: ${notif.UserID}`);
      console.log(`  Title: ${notif.Title}`);
      console.log(`  Message: ${notif.Message}`);
      console.log(`  Type: ${notif.Type}`);
      console.log(`  Priority: ${notif.Priority}`);
      console.log(`  RelatedEntityType: ${notif.RelatedEntityType}`);
      console.log(`  RelatedEntityID: ${notif.RelatedEntityID}`);
      console.log(`  ActionURL: ${notif.ActionURL}`);
      console.log(`  IsRead: ${notif.IsRead}`);
      console.log(`  CreatedAt: ${notif.CreatedAt}`);
    });
    
    // Check volunteers
    if (volunteerId) {
      const [volunteers] = await pool.query(`
        SELECT VolunteerID, UserID, FullName, Status, RegisteredDate
        FROM Volunteers
        WHERE VolunteerID = ?
      `, [volunteerId]);
      
      console.log(`\n=== Volunteer Info ===`);
      if (volunteers.length > 0) {
        const vol = volunteers[0];
        console.log(`  VolunteerID: ${vol.VolunteerID}`);
        console.log(`  UserID: ${vol.UserID}`);
        console.log(`  FullName: ${vol.FullName}`);
        console.log(`  Status: ${vol.Status}`);
        console.log(`  RegisteredDate: ${vol.RegisteredDate}`);
      } else {
        console.log(`  Volunteer not found!`);
      }
    }
    
  } catch (error) {
    console.error('Error:', error);
    console.error('Stack:', error.stack);
  } finally {
    await pool.end();
  }
}

// Get volunteer ID from command line argument
const volunteerId = process.argv[2] ? parseInt(process.argv[2]) : null;

checkNotifications(volunteerId).then(() => {
  console.log('\n=== Done ===\n');
  process.exit(0);
}).catch(error => {
  console.error('Fatal error:', error);
  process.exit(1);
});

