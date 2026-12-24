/**
 * Script to create user notifications for existing volunteers and organizations
 */

require('dotenv').config();
const { getPool } = require('../config/database');
const { createUserNotification } = require('../utils/notificationHelper');

async function createUserNotificationsForExisting() {
  const pool = await getPool();
  
  try {
    console.log('\n=== Creating User Notifications for Existing Registrations ===\n');
    
    // Get all pending volunteers
    const [volunteers] = await pool.query(`
      SELECT VolunteerID, UserID, FullName, Status, RegisteredDate
      FROM Volunteers
      WHERE Status = 'Pending'
      ORDER BY RegisteredDate DESC
    `);
    
    console.log(`Found ${volunteers.length} pending volunteers`);
    
    // Get existing user notifications for volunteers
    const [existingVolunteerNotifs] = await pool.query(`
      SELECT RelatedEntityID, UserID, COUNT(*) as count
      FROM Notifications
      WHERE RelatedEntityType = 'Volunteer' 
        AND Type = 'StatusUpdate'
        AND UserID IN (SELECT UserID FROM Volunteers WHERE Status = 'Pending')
      GROUP BY RelatedEntityID, UserID
    `);
    
    const notifiedVolunteers = new Set(
      existingVolunteerNotifs.map(n => `${n.UserID}-${n.RelatedEntityID}`)
    );
    
    // Find volunteers without user notifications
    const volunteersWithoutNotifs = volunteers.filter(vol => {
      const key = `${vol.UserID}-${vol.VolunteerID}`;
      return !notifiedVolunteers.has(key);
    });
    
    console.log(`Found ${volunteersWithoutNotifs.length} volunteers without user notifications`);
    
    // Create notifications for missing ones
    if (volunteersWithoutNotifs.length > 0) {
      console.log(`\n=== Creating User Notifications for Volunteers ===\n`);
      
      for (const vol of volunteersWithoutNotifs) {
        console.log(`Creating notification for User ${vol.UserID} - Volunteer ID ${vol.VolunteerID}...`);
        
        await createUserNotification({
          userID: vol.UserID,
          title: 'Đơn đăng ký tình nguyện viên của bạn đang chờ duyệt',
          message: `Đơn đăng ký tình nguyện viên của bạn đã được gửi thành công và đang chờ được duyệt. Chúng tôi sẽ thông báo cho bạn ngay khi có kết quả.`,
          entityType: 'Volunteer',
          entityID: vol.VolunteerID,
          actionURL: `/profile/volunteer-status.html?id=${vol.VolunteerID}`,
          priority: 'Normal',
          type: 'StatusUpdate'
        });
        
        console.log(`✅ Notification created for User ${vol.UserID} - Volunteer ID ${vol.VolunteerID}\n`);
      }
    }
    
    // Get all pending organizations
    const [organizations] = await pool.query(`
      SELECT OrganizationID, UserID, OrgName, Status, CreatedAt
      FROM Organizations
      WHERE Status = 'Pending'
      ORDER BY CreatedAt DESC
    `);
    
    console.log(`\nFound ${organizations.length} pending organizations`);
    
    // Get existing user notifications for organizations
    const [existingOrgNotifs] = await pool.query(`
      SELECT RelatedEntityID, UserID, COUNT(*) as count
      FROM Notifications
      WHERE RelatedEntityType = 'Organization' 
        AND Type = 'StatusUpdate'
        AND UserID IN (SELECT UserID FROM Organizations WHERE Status = 'Pending')
      GROUP BY RelatedEntityID, UserID
    `);
    
    const notifiedOrgs = new Set(
      existingOrgNotifs.map(n => `${n.UserID}-${n.RelatedEntityID}`)
    );
    
    // Find organizations without user notifications
    const orgsWithoutNotifs = organizations.filter(org => {
      const key = `${org.UserID}-${org.OrganizationID}`;
      return !notifiedOrgs.has(key);
    });
    
    console.log(`Found ${orgsWithoutNotifs.length} organizations without user notifications`);
    
    // Create notifications for missing ones
    if (orgsWithoutNotifs.length > 0) {
      console.log(`\n=== Creating User Notifications for Organizations ===\n`);
      
      for (const org of orgsWithoutNotifs) {
        console.log(`Creating notification for User ${org.UserID} - Organization ID ${org.OrganizationID}...`);
        
        await createUserNotification({
          userID: org.UserID,
          title: `Đơn đăng ký tổ chức của bạn đang chờ duyệt`,
          message: `Đơn đăng ký tổ chức "${org.OrgName}" của bạn đã được gửi thành công và đang chờ được duyệt. Chúng tôi sẽ thông báo cho bạn ngay khi có kết quả.`,
          entityType: 'Organization',
          entityID: org.OrganizationID,
          actionURL: `/profile/organization-status.html?id=${org.OrganizationID}`,
          priority: 'Normal',
          type: 'StatusUpdate'
        });
        
        console.log(`✅ Notification created for User ${org.UserID} - Organization ID ${org.OrganizationID}\n`);
      }
    }
    
    console.log(`\n✅ Done!\n`);
    
  } catch (error) {
    console.error('❌ Error:', error);
    console.error('Stack:', error.stack);
  } finally {
    await pool.end();
  }
}

createUserNotificationsForExisting().then(() => {
  process.exit(0);
}).catch(error => {
  console.error('Fatal error:', error);
  process.exit(1);
});

