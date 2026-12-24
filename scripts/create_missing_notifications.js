/**
 * Script to create missing notifications for existing volunteers
 */

require('dotenv').config();
const { getPool } = require('../config/database');
const { createModeratorNotification } = require('../utils/notificationHelper');

async function createMissingNotifications() {
  const pool = await getPool();
  
  try {
    console.log('\n=== Checking Volunteers and Notifications ===\n');
    
    // Get all pending volunteers
    const [volunteers] = await pool.query(`
      SELECT VolunteerID, UserID, FullName, Status, RegisteredDate
      FROM Volunteers
      WHERE Status = 'Pending'
      ORDER BY RegisteredDate DESC
    `);
    
    console.log(`Found ${volunteers.length} pending volunteers:`);
    volunteers.forEach(vol => {
      console.log(`  - VolunteerID: ${vol.VolunteerID}, UserID: ${vol.UserID}, Name: ${vol.FullName}, Date: ${vol.RegisteredDate}`);
    });
    
    // Get existing notifications for volunteers
    const [existingNotifs] = await pool.query(`
      SELECT RelatedEntityID, COUNT(*) as count
      FROM Notifications
      WHERE RelatedEntityType = 'Volunteer'
      GROUP BY RelatedEntityID
    `);
    
    const notifiedVolunteerIds = new Set(existingNotifs.map(n => n.RelatedEntityID));
    console.log(`\nVolunteers with notifications:`, Array.from(notifiedVolunteerIds));
    
    // Find volunteers without notifications
    const volunteersWithoutNotifs = volunteers.filter(vol => !notifiedVolunteerIds.has(vol.VolunteerID));
    
    console.log(`\nFound ${volunteersWithoutNotifs.length} volunteers without notifications:`);
    volunteersWithoutNotifs.forEach(vol => {
      console.log(`  - VolunteerID: ${vol.VolunteerID}, Name: ${vol.FullName}`);
    });
    
    // Create notifications for missing ones
    if (volunteersWithoutNotifs.length > 0) {
      console.log(`\n=== Creating Notifications ===\n`);
      
      for (const vol of volunteersWithoutNotifs) {
        console.log(`Creating notification for Volunteer ID ${vol.VolunteerID}...`);
        
        await createModeratorNotification({
          title: 'Đơn đăng ký tình nguyện viên mới',
          message: `Có đơn đăng ký tình nguyện viên mới từ ${vol.FullName} cần được duyệt.`,
          entityType: 'Volunteer',
          entityID: vol.VolunteerID,
          actionURL: `/review/review.html?type=volunteer&id=${vol.VolunteerID}`,
          priority: 'Urgent'
        });
        
        console.log(`✅ Notification created for Volunteer ID ${vol.VolunteerID}\n`);
      }
      
      console.log(`\n✅ Created ${volunteersWithoutNotifs.length} notifications!\n`);
    } else {
      console.log(`\n✅ All volunteers already have notifications!\n`);
    }
    
    // Verify
    const [finalNotifs] = await pool.query(`
      SELECT NotificationID, UserID, Title, RelatedEntityType, RelatedEntityID, Priority, CreatedAt
      FROM Notifications
      WHERE RelatedEntityType = 'Volunteer'
      ORDER BY CreatedAt DESC
      LIMIT 10
    `);
    
    console.log(`\nLatest notifications for volunteers:`);
    finalNotifs.forEach(notif => {
      console.log(`  - NotificationID: ${notif.NotificationID}, UserID: ${notif.UserID}, VolunteerID: ${notif.RelatedEntityID}, Priority: ${notif.Priority}`);
    });
    
  } catch (error) {
    console.error('❌ Error:', error);
    console.error('Stack:', error.stack);
  } finally {
    await pool.end();
  }
}

createMissingNotifications().then(() => {
  process.exit(0);
}).catch(error => {
  console.error('Fatal error:', error);
  process.exit(1);
});

