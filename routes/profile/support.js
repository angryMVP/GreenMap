// routes/profile/support.js
const express = require('express');
const router = express.Router();
const { getPool } = require('../../config/database');

// POST /api/support - người dùng gửi yêu cầu hỗ trợ
router.post('/', async (req, res) => {
  try {
    const pool = await getPool();
    const { user_id, subject, message, contact } = req.body;
    if (!subject || !message) return res.status(400).json({ error: 'subject and message required' });
    const [result] = await pool.query('INSERT INTO support_requests (user_id, subject, message, contact) VALUES (?, ?, ?, ?)', [user_id || null, subject, message, contact || null]);
    const [rows] = await pool.query('SELECT * FROM support_requests WHERE id = ?', [result.insertId]);
    res.status(201).json(rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'DB error' });
  }
});

// GET /api/support - admin xem ticket
router.get('/', async (req, res) => {
  try {
    const pool = await getPool();
    const limit = parseInt(req.query.limit) || 50;
    const offset = parseInt(req.query.offset) || 0;
    const [rows] = await pool.query('SELECT * FROM support_requests ORDER BY created_at DESC LIMIT ? OFFSET ?', [limit, offset]);
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'DB error' });
  }
});

// GET /api/support/:id - get support request by id
router.get('/:id', async (req, res) => {
  try {
    const pool = await getPool();
    const id = req.params.id;
    const [rows] = await pool.query('SELECT * FROM support_requests WHERE id = ?', [id]);
    if (rows.length === 0) return res.status(404).json({ error: 'Not found' });
    res.json(rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'DB error' });
  }
});

// PUT /api/support/:id/respond - admin trả lời ticket
router.put('/:id/respond', async (req, res) => {
  try {
    const pool = await getPool();
    const id = req.params.id;
    const { admin_response, status } = req.body; // status: open/closed/pending
    await pool.query('UPDATE support_requests SET admin_response = COALESCE(?, admin_response), status = COALESCE(?, status) WHERE id = ?', [admin_response || null, status || null, id]);
    const [rows] = await pool.query('SELECT * FROM support_requests WHERE id = ?', [id]);
    res.json(rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'DB error' });
  }
});

// PUT /api/support/:id - update support request
router.put('/:id', async (req, res) => {
  try {
    const pool = await getPool();
    const id = req.params.id;
    const { subject, message, status } = req.body;
    await pool.query(
      `UPDATE support_requests 
       SET 
          subject = COALESCE(?, subject),
          message = COALESCE(?, message),
          status = COALESCE(?, status)
       WHERE id = ?`,
      [subject, message, status, id]
    );
    const [rows] = await pool.query('SELECT * FROM support_requests WHERE id = ?', [id]);
    res.json(rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'DB error' });
  }
});

// DELETE /api/support/:id
router.delete('/:id', async (req, res) => {
  try {
    const pool = await getPool();
    const id = req.params.id;
    await pool.query('DELETE FROM support_requests WHERE id = ?', [id]);
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'DB error' });
  }
});

module.exports = router;
