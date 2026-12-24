/**
 * Script to create notification for existing volunteer ID 1
 */

require('dotenv').config();
const { getPool } = require('../config/database');
const { createModeratorNotification } = require('../utils/notificationHelper');

async function createNotificationForVolunteer1() {
  try {
    console.log('\n=== Creating Notification for Volunteer ID 1 ===\n');
    
    await createModeratorNotification({
      title: 'Đơn đăng ký tình nguyện viên mới',
      message: 'Có đơn đăng ký tình nguyện viên mới từ viết nhật cần được duyệt.',
      entityType: 'Volunteer',
      entityID: 1,
      actionURL: '/review/review.html?type=volunteer&id=1',
      priority: 'Urgent'
    });
    
    console.log('\n✅ Notification created!\n');
    
    // Verify
    const pool = await getPool();
    const [notifications] = await pool.query(`
      SELECT * FROM Notifications 
      WHERE RelatedEntityType = 'Volunteer' AND RelatedEntityID = 1
      ORDER BY CreatedAt DESC
    `);
    
    console.log(`Found ${notifications.length} notifications for Volunteer ID 1`);
    
    await pool.end();
    
  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  }
}

createNotificationForVolunteer1().then(() => {
  process.exit(0);
});

