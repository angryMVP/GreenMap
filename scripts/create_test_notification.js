/**
 * Script to manually create a notification for testing
 */

require('dotenv').config();
const { getPool } = require('../config/database');
const { createModeratorNotification } = require('../utils/notificationHelper');

async function createTestNotification() {
  try {
    console.log('\n=== Creating Test Notification ===\n');
    
    // Test creating notification for volunteer ID 1
    await createModeratorNotification({
      title: 'Đơn đăng ký tình nguyện viên mới (Test)',
      message: 'Có đơn đăng ký tình nguyện viên mới từ viết nhật cần được duyệt.',
      entityType: 'Volunteer',
      entityID: 1,
      actionURL: '/review/review.html?type=volunteer&id=1',
      priority: 'Urgent'
    });
    
    console.log('\n✅ Test notification created (if no errors above)\n');
    
    // Check if notification was created
    const pool = await getPool();
    const [notifications] = await pool.query(`
      SELECT * FROM Notifications 
      WHERE RelatedEntityType = 'Volunteer' AND RelatedEntityID = 1
      ORDER BY CreatedAt DESC
    `);
    
    console.log(`Found ${notifications.length} notifications for Volunteer ID 1:`);
    notifications.forEach(notif => {
      console.log(`  - NotificationID: ${notif.NotificationID}, UserID: ${notif.UserID}, Title: ${notif.Title}`);
    });
    
    await pool.end();
    
  } catch (error) {
    console.error('❌ Error:', error);
    console.error('Stack:', error.stack);
    process.exit(1);
  }
}

createTestNotification().then(() => {
  process.exit(0);
});

