const express = require('express');
const router = express.Router();
const { getPool } = require('../../config/database');

// GET /api/Notification - Get all notifications for current user, sorted by priority (Urgent first)
router.get('/', async (req, res) => {
  try {
    if (!req.session || !req.session.user_id) {
      return res.status(401).json({ error: 'Vui lòng đăng nhập để xem thông báo.' });
    }

    const pool = await getPool();
    const userId = req.session.user_id;
    
    console.log(`[Notification API] Fetching notifications for user ID: ${userId}`);

    // Get notifications sorted by: Priority (Urgent first), then IsRead (unread first), then CreatedAt (newest first)
    const [notifications] = await pool.query(`
      SELECT 
        NotificationID as id,
        Title as title,
        Message as message,
        Type as type,
        Priority as priority,
        RelatedEntityType as relatedEntityType,
        RelatedEntityID as relatedEntityID,
        ActionURL as actionURL,
        IsRead as isRead,
        CreatedAt as createdAt,
        CASE 
          WHEN Priority = 'Urgent' THEN 1
          WHEN Priority = 'High' THEN 2
          WHEN Priority = 'Normal' THEN 3
          WHEN Priority = 'Low' THEN 4
          ELSE 5
        END as priorityOrder
      FROM Notifications
      WHERE UserID = ?
      ORDER BY 
        priorityOrder ASC,
        IsRead ASC,
        CreatedAt DESC
      LIMIT 100
    `, [userId]);

    console.log(`[Notification API] Found ${notifications.length} notifications for user ${userId}`);
    
    // Format notifications for frontend
    const formattedNotifications = notifications.map(notif => {
      const timeAgo = formatTimeAgo(notif.createdAt);
      return {
        id: notif.id,
        title: notif.title,
        message: notif.message,
        type: notif.type,
        priority: notif.priority || 'Normal',
        relatedEntityType: notif.relatedEntityType,
        relatedEntityID: notif.relatedEntityID,
        actionURL: notif.actionURL,
        unread: !notif.isRead,
        time: timeAgo,
        createdAt: notif.createdAt
      };
    });

    console.log(`[Notification API] Returning ${formattedNotifications.length} formatted notifications`);
    res.json({ notifications: formattedNotifications });
  } catch (error) {
    console.error('Error fetching notifications:', error);
    res.status(500).json({ error: 'Không thể tải thông báo. Vui lòng thử lại sau.' });
  }
});

// Helper function to format time ago
function formatTimeAgo(dateString) {
  if (!dateString) return 'Vừa xong';
  
  const now = new Date();
  const date = new Date(dateString);
  const diffMs = now - date;
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return 'Vừa xong';
  if (diffMins < 60) return `${diffMins} phút trước`;
  if (diffHours < 24) return `${diffHours} giờ trước`;
  if (diffDays < 7) return `${diffDays} ngày trước`;
  
  return date.toLocaleDateString('vi-VN');
}

// GET /api/Notification/:id
router.get('/:id', async (req, res) => {
    try {
        const pool = await getPool();
        const id = req.params.id;

        const [rows] = await pool.query(
            'SELECT * FROM Notifications WHERE NotificationID = ?',
            [id]
        );

        if (rows.length === 0) {
            return res.status(404).json({ error: 'Not found' });
        }

        res.json(rows[0]);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'DB error' });
    }
});


// POST /api/Notification - create
router.post('/', async (req, res) => {
    const pool = await getPool();
    const { title, body, meta } = req.body;

    if (!title || !body) {
        return res.status(400).json({
            error: 'title and body required'
        });
    }

    try {
        const [result] = await pool.query(
            'INSERT INTO Notifications (Title, Message, Meta) VALUES (?, ?, ?)',
            [title, body, meta ? JSON.stringify(meta) : null]
        );

        const insertId = result.insertId;

        const [rows] = await pool.query(
            'SELECT * FROM Notifications WHERE NotificationID = ?',
            [insertId]
        );

        res.status(201).json(rows[0]);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'DB error' });
    }
});


// PUT /api/Notification/:id - Mark as read
router.put('/:id', async (req, res) => {
    try {
        const pool = await getPool();
        const id = req.params.id;
        const { isRead } = req.body;

        if (typeof isRead === 'boolean') {
            await pool.query(
                'UPDATE Notifications SET IsRead = ? WHERE NotificationID = ?',
                [isRead ? 1 : 0, id]
            );
        }

        const [rows] = await pool.query(
            'SELECT * FROM Notifications WHERE NotificationID = ?',
            [id]
        );

        res.json(rows[0]);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'DB error' });
    }
});


// DELETE /api/Notification/:id
router.delete('/:id', async (req, res) => {
    try {
        const pool = await getPool();
        const id = req.params.id;

        await pool.query(
            'DELETE FROM Notifications WHERE NotificationID = ?',
            [id]
        );

        res.json({ success: true });

    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'DB error' });
    }
});

module.exports = router;
