/**
 * Routes for Volunteer Management
 * POST /api/volunteers/register - Register new volunteer
 * GET /api/volunteers - Get all volunteers (with optional status filter)
 * PUT /api/volunteers/:id/status - Update volunteer status (admin/moderator only)
 */

const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { getPool } = require('../config/database');
const { createModeratorNotification, createUserNotification } = require('../utils/notificationHelper');
const checkModerator = require('../middleware/checkModerator');
const requireAuth = require('../middleware/requireAuth');

console.log('[Volunteers Router] Module loaded successfully');

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(__dirname, '..', 'uploads', 'volunteers');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const ext = path.extname(file.originalname);
    cb(null, `volunteer-${uniqueSuffix}${ext}`);
  }
});

const upload = multer({
  storage: storage,
  limits: {
    fileSize: 20 * 1024 * 1024 // 20MB
  }
});

// POST /api/volunteers/register - Register new volunteer
router.post('/register', requireAuth, upload.fields([
  { name: 'clubLogo', maxCount: 1 },
  { name: 'achievementFiles', maxCount: 5 }
]), async (req, res) => {
  const pool = await getPool();
  const connection = await pool.getConnection();
  
  try {
    // Check if user is logged in
    if (!req.session?.user_id) {
      return res.status(401).json({
        error: 'Vui lòng đăng nhập để đăng ký.'
      });
    }
    
    const userId = req.session.user_id;
    
    // Get form data
    const {
      fullName,
      dateOfBirth,
      email,
      socialMedia,
      address,
      clubName,
      clubRole,
      affiliatedOrg,
      activityLinks,
      achievements
    } = req.body;
    
    // Validation
    if (!fullName || !dateOfBirth || !email || !socialMedia || !address || 
        !clubName || !clubRole || !affiliatedOrg || !activityLinks || !achievements) {
      return res.status(400).json({
        error: 'Vui lòng điền đầy đủ thông tin bắt buộc.'
      });
    }
    
    if (!req.files || !req.files.clubLogo || req.files.clubLogo.length === 0) {
      return res.status(400).json({
        error: 'Vui lòng tải lên logo/hình ảnh nhận diện CLB/Đội/Nhóm.'
      });
    }
    
    await connection.beginTransaction();
    
    // Save club logo
    const clubLogoFile = req.files.clubLogo[0];
    const clubLogoPath = `uploads/volunteers/${clubLogoFile.filename}`;
    
    // Insert volunteer record
    const [result] = await connection.query(`
      INSERT INTO Volunteers (
        UserID, FullName, DateOfBirth, Email, SocialMedia, PermanentAddress,
        ClubName, ClubRole, AffiliatedOrganization, ActivityLinks, ActivityDescription,
        Achievements, ClubLogoPath, Status, RegisteredDate
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Pending', NOW())
    `, [
      userId, fullName, dateOfBirth, email, socialMedia, address,
      clubName, clubRole, affiliatedOrg, activityLinks, activityLinks, // ActivityDescription same as ActivityLinks
      achievements, clubLogoPath
    ]);
    
    const volunteerId = result.insertId;
    
    // Save achievement files
    if (req.files.achievementFiles && req.files.achievementFiles.length > 0) {
      const fileInserts = req.files.achievementFiles.map(file => [
        volunteerId,
        file.originalname,
        `uploads/volunteers/${file.filename}`,
        file.mimetype,
        file.size
      ]);
      
      await connection.query(`
        INSERT INTO VolunteerFiles (VolunteerID, FileName, FilePath, FileType, FileSize)
        VALUES ?
      `, [fileInserts]);
    }
    
    await connection.commit();
    
    // Create notification for the user who submitted the registration
    await createUserNotification({
      userID: userId,
      title: 'Đơn đăng ký tình nguyện viên của bạn đang chờ duyệt',
      message: `Đơn đăng ký tình nguyện viên của bạn đã được gửi thành công và đang chờ được duyệt. Chúng tôi sẽ thông báo cho bạn ngay khi có kết quả.`,
      entityType: 'Volunteer',
      entityID: volunteerId,
      actionURL: `/profile/volunteer-status.html?id=${volunteerId}`,
      priority: 'Normal'
    });
    
    // Create notification for moderators
    await createModeratorNotification({
      title: 'Đơn đăng ký tình nguyện viên mới',
      message: `Có đơn đăng ký tình nguyện viên mới từ ${fullName} cần được duyệt.`,
      entityType: 'Volunteer',
      entityID: volunteerId,
      actionURL: `/review/review.html?type=volunteer&id=${volunteerId}`,
      priority: 'Urgent'
    });
    
    res.json({
      message: 'Đăng ký thành công! Chúng tôi sẽ liên hệ với bạn sớm nhất có thể.',
      volunteerId: volunteerId
    });
    
  } catch (error) {
    await connection.rollback();
    console.error('Error registering volunteer:', error);
    
    // Clean up uploaded files on error
    if (req.files) {
      Object.values(req.files).flat().forEach(file => {
        const filePath = path.join(__dirname, '..', file.path);
        if (fs.existsSync(filePath)) {
          fs.unlinkSync(filePath);
        }
      });
    }
    
    res.status(500).json({
      error: 'Có lỗi xảy ra khi đăng ký. Vui lòng thử lại sau.'
    });
  } finally {
    connection.release();
  }
});

// Test route to verify router is working (must be before /:id)
router.get('/test', (req, res) => {
  console.log('[Volunteers] GET /test - Test route called!');
  res.json({ message: 'Volunteers router is working!' });
});

// GET /api/volunteers/my/:id - Get volunteer by ID for the user who submitted it
router.get('/my/:id', requireAuth, async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.session.user_id;
    
    if (!userId) {
      return res.status(401).json({
        error: 'Vui lòng đăng nhập để xem đơn đăng ký.'
      });
    }
    
    if (!id || isNaN(parseInt(id)) || parseInt(id) <= 0) {
      return res.status(400).json({
        error: 'ID không hợp lệ.'
      });
    }
    
    const volunteerId = parseInt(id);
    const pool = await getPool();
    
    // Get volunteer - only if it belongs to the current user
    const [volunteers] = await pool.query(`
      SELECT 
        v.*,
        u.FullName as SubmitterName,
        u.Email as SubmitterEmail,
        u.Phone as SubmitterPhone
      FROM Volunteers v
      LEFT JOIN Users u ON v.UserID = u.UserID
      WHERE v.VolunteerID = ? AND v.UserID = ?
    `, [volunteerId, userId]);
    
    if (volunteers.length === 0) {
      return res.status(404).json({
        error: 'Không tìm thấy đơn đăng ký hoặc bạn không có quyền xem đơn này.'
      });
    }
    
    // Get files
    const [files] = await pool.query(`
      SELECT FileID, FileName, FilePath, FileType, FileSize, UploadedAt
      FROM VolunteerFiles
      WHERE VolunteerID = ?
      ORDER BY UploadedAt ASC
    `, [volunteerId]);
    
    res.json({
      volunteer: volunteers[0],
      files: files
    });
    
  } catch (error) {
    console.error('[Volunteers] GET /my/:id - Error:', error);
    res.status(500).json({
      error: 'Có lỗi xảy ra khi lấy thông tin đơn đăng ký.',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// GET /api/volunteers - Get all volunteers (admin/moderator only, with optional status filter)
// IMPORTANT: This route must be defined BEFORE router.get('/:id') to avoid route conflicts
router.get('/', checkModerator, async (req, res) => {
  try {
    console.log('[Volunteers] GET / - Query:', req.query);
    console.log('[Volunteers] Session user:', req.session?.user);
    
    const pool = await getPool();
    const { status } = req.query;
    
    let query = `
      SELECT 
        v.*,
        u.FullName,
        u.Email,
        u.Phone,
        u.CreatedAt as UserCreatedAt
      FROM Volunteers v
      LEFT JOIN Users u ON v.UserID = u.UserID
    `;
    
    const params = [];
    if (status) {
      query += ` WHERE v.Status = ?`;
      params.push(status);
    }
    
    query += ` ORDER BY v.RegisteredDate DESC`;
    
    const [volunteers] = await pool.query(query, params);
    
    res.json({ volunteers });
    
  } catch (error) {
    console.error('Error fetching volunteers:', error);
    console.error('Error stack:', error.stack);
    res.status(500).json({
      error: 'Có lỗi xảy ra khi lấy danh sách tình nguyện viên.',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// GET /api/volunteers/:id - Get volunteer by ID (admin/moderator only)
// IMPORTANT: This route must be defined AFTER router.get('/') to avoid route conflicts
router.get('/:id', checkModerator, async (req, res) => {
  try {
    console.log('[Volunteers] GET /:id - Route handler called!');
    console.log('[Volunteers] GET /:id - Request received, ID:', req.params.id);
    console.log('[Volunteers] GET /:id - Session user_id:', req.session?.user_id);
    console.log('[Volunteers] GET /:id - Full URL:', req.originalUrl);
    console.log('[Volunteers] GET /:id - Path:', req.path);
    
    // Validate that id is a number
    const { id } = req.params;
    console.log('[Volunteers] GET /:id - Parsed ID:', id, 'Type:', typeof id);
    
    if (!id || id === '' || isNaN(parseInt(id)) || parseInt(id) <= 0) {
      console.log('[Volunteers] GET /:id - Invalid ID:', id);
      return res.status(400).json({
        error: 'ID không hợp lệ.'
      });
    }
    
    const volunteerId = parseInt(id);
    console.log('[Volunteers] GET /:id - Validated ID:', volunteerId);
    
    const pool = await getPool();
    
    // Get volunteer
    const [volunteers] = await pool.query(`
      SELECT 
        v.*,
        u.FullName as SubmitterName,
        u.Email as SubmitterEmail,
        u.Phone as SubmitterPhone
      FROM Volunteers v
      LEFT JOIN Users u ON v.UserID = u.UserID
      WHERE v.VolunteerID = ?
    `, [volunteerId]);
    
    if (volunteers.length === 0) {
      return res.status(404).json({
        error: 'Không tìm thấy tình nguyện viên.'
      });
    }
    
    // Get files
    const [files] = await pool.query(`
      SELECT FileID, FileName, FilePath, FileType, FileSize, UploadedAt
      FROM VolunteerFiles
      WHERE VolunteerID = ?
      ORDER BY UploadedAt ASC
    `, [volunteerId]);
    
    res.json({
      volunteer: volunteers[0],
      files: files
    });
    
  } catch (error) {
    console.error('[Volunteers] GET /:id - Error:', error);
    console.error('[Volunteers] GET /:id - Error stack:', error.stack);
    res.status(500).json({
      error: 'Có lỗi xảy ra khi lấy thông tin tình nguyện viên.',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// PUT /api/volunteers/:id/status - Update volunteer status (admin/moderator only)
router.put('/:id/status', checkModerator, async (req, res) => {
  const pool = await getPool();
  const connection = await pool.getConnection();
  
  try {
    const { id } = req.params;
    
    // Validate that id is a number
    if (!id || isNaN(parseInt(id))) {
      return res.status(400).json({
        error: 'ID không hợp lệ.'
      });
    }
    
    const { status, reviewNote } = req.body;
    
    // Validate status
    if (!['Pending', 'Approved', 'Rejected', 'Active'].includes(status)) {
      return res.status(400).json({
        error: 'Trạng thái không hợp lệ.'
      });
    }
    
    await connection.beginTransaction();
    
    // Get volunteer info for notification
    const [volunteers] = await connection.query(`
      SELECT v.*, u.FullName, u.Email 
      FROM Volunteers v
      LEFT JOIN Users u ON v.UserID = u.UserID
      WHERE v.VolunteerID = ?
    `, [id]);
    
    if (volunteers.length === 0) {
      await connection.rollback();
      return res.status(404).json({
        error: 'Không tìm thấy tình nguyện viên.'
      });
    }
    
    // Update volunteer status
    await connection.query(`
      UPDATE Volunteers
      SET Status = ?
      WHERE VolunteerID = ?
    `, [status, id]);
    
    await connection.commit();
    
    // Create notification for user
    if (volunteers[0].UserID) {
      const statusText = status === 'Approved' ? 'đã được duyệt' : status === 'Rejected' ? 'đã bị từ chối' : 'đã được cập nhật';
      await createUserNotification({
        userID: volunteers[0].UserID,
        title: `Đơn đăng ký tình nguyện viên ${statusText}`,
        message: `Đơn đăng ký tình nguyện viên của bạn ${statusText}.${reviewNote ? ' ' + reviewNote : ''}`,
        entityType: 'Volunteer',
        entityID: id
      });
    }
    
    res.json({
      message: 'Cập nhật trạng thái thành công.',
      volunteerId: id,
      status: status
    });
    
  } catch (error) {
    await connection.rollback();
    console.error('Error updating volunteer status:', error);
    res.status(500).json({
      error: 'Có lỗi xảy ra khi cập nhật trạng thái.'
    });
  } finally {
    connection.release();
  }
});

console.log('[Volunteers Router] Exporting router with', router.stack.length, 'routes');
module.exports = router;

