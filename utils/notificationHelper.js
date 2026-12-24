/**
 * Helper functions for creating notifications
 */

const { getPool } = require('../config/database');

/**
 * Create a priority notification for moderators when a new approval request is submitted
 * @param {Object} options - Notification options
 * @param {string} options.entityType - Type of entity: 'Post', 'Organization', 'Volunteer'
 * @param {number} options.entityID - ID of the entity
 * @param {string} options.title - Notification title
 * @param {string} options.message - Notification message
 * @param {string} options.priority - Priority level: 'Low', 'Normal', 'High', 'Urgent'
 * @param {string} options.actionURL - URL to handle the notification
 */
async function createModeratorNotification({
  entityType,
  entityID,
  title,
  message,
  priority = 'Urgent',
  actionURL = null
}) {
  try {
    console.log(`[Notification] Creating moderator notification for ${entityType} #${entityID}`);
    console.log(`[Notification] Parameters:`, { entityType, entityID, title, message, priority, actionURL });
    
    // Validate required parameters
    if (!entityType || !entityID) {
      console.error(`[Notification] Missing required parameters: entityType=${entityType}, entityID=${entityID}`);
      return;
    }
    
    const pool = await getPool();
    
    // Get all moderators and admins
    const [moderators] = await pool.query(`
      SELECT UserID, FullName, Role
      FROM Users 
      WHERE Role IN ('Moderator', 'Admin') AND Status = 'Active'
    `);
    
    console.log(`[Notification] Found ${moderators.length} moderators/admins:`, moderators);
    
    if (moderators.length === 0) {
      console.warn('⚠️  No moderators found to notify');
      return;
    }
    
    // Create notification for each moderator/admin
    const notifications = moderators.map(mod => [
      mod.UserID,
      title,
      message,
      'ApprovalRequest',
      priority,
      entityType,
      entityID,
      actionURL || `/review/review.html?type=${entityType.toLowerCase()}&id=${entityID}`,
      0 // IsRead = false (unread)
    ]);
    
    console.log(`[Notification] Inserting ${notifications.length} notifications:`, notifications);
    
    const [result] = await pool.query(`
      INSERT INTO Notifications 
      (UserID, Title, Message, Type, Priority, RelatedEntityType, RelatedEntityID, ActionURL, IsRead)
      VALUES ?
    `, [notifications]);
    
    console.log(`✅ Created ${notifications.length} priority notifications for ${entityType} #${entityID}`);
    console.log(`[Notification] Insert result:`, result);
    
  } catch (error) {
    console.error('❌ Error creating moderator notification:', error);
    console.error('❌ Error stack:', error.stack);
    // Don't throw - notification failure shouldn't break the main flow
  }
}

/**
 * Create notification for user when their request is approved/rejected
 * @param {Object} options
 */
async function createUserNotification({
  userID,
  title,
  message,
  entityType,
  entityID,
  actionURL = null,
  priority = 'Normal',
  type = 'StatusUpdate'
}) {
  try {
    if (!userID) {
      console.warn('[Notification] Skipping user notification - no userID provided');
      return; // Skip if no user ID
    }
    
    console.log(`[Notification] Creating user notification for user ${userID}:`, { title, message, entityType, entityID, actionURL, priority });
    
    const pool = await getPool();
    
    await pool.query(`
      INSERT INTO Notifications 
      (UserID, Title, Message, Type, Priority, RelatedEntityType, RelatedEntityID, ActionURL, IsRead)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0)
    `, [userID, title, message, type, priority, entityType, entityID, actionURL]);
    
    console.log(`✅ Created notification for user ${userID}`);
    
  } catch (error) {
    console.error('❌ Error creating user notification:', error);
    console.error('❌ Error stack:', error.stack);
  }
}

module.exports = {
  createModeratorNotification,
  createUserNotification
};

