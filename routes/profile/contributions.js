// routes/profile/contributions.js
const express = require('express');
const router = express.Router();
const { getPool } = require('../../config/database');

// POST /api/contributions - user gửi đóng góp
router.post('/', async (req, res) => {
  try {
    const pool = await getPool();
    const { user_id, title, content, attachments } = req.body; // attachments: JSON array of urls
    if (!title || !content) return res.status(400).json({ error: 'title and content required' });
    const [result] = await pool.query(
      'INSERT INTO contributions (user_id, title, content, attachments) VALUES (?, ?, ?, ?)',
      [user_id || null, title, content, attachments ? JSON.stringify(attachments) : null]
    );
    const [rows] = await pool.query('SELECT * FROM contributions WHERE id = ?', [result.insertId]);
    res.status(201).json(rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'DB error' });
  }
});

// GET /api/contributions - list (admin use). supports ?limit=&offset=
router.get('/', async (req, res) => {
  try {
    const pool = await getPool();
    const limit = parseInt(req.query.limit) || 50;
    const offset = parseInt(req.query.offset) || 0;
    const [rows] = await pool.query('SELECT * FROM contributions ORDER BY created_at DESC LIMIT ? OFFSET ?', [limit, offset]);
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'DB error' });
  }
});

// PUT /api/contributions/:id - update status or admin response
router.put('/:id', async (req, res) => {
  try {
    const pool = await getPool();
    const id = req.params.id;
    const { status, admin_response } = req.body; // status: pending/accepted/rejected
    await pool.query('UPDATE contributions SET status = COALESCE(?, status), admin_response = COALESCE(?, admin_response) WHERE id = ?', [status || null, admin_response || null, id]);
    const [rows] = await pool.query('SELECT * FROM contributions WHERE id = ?', [id]);
    res.json(rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'DB error' });
  }
});

// DELETE /api/contributions/:id
router.delete('/:id', async (req, res) => {
  try {
    const pool = await getPool();
    const id = req.params.id;
    await pool.query('DELETE FROM contributions WHERE id = ?', [id]);
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'DB error' });
  }
});

module.exports = router;
