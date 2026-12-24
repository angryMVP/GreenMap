/**
 * Routes for Organization Registration
 * POST /api/organizations - Submit organization registration
 * GET /api/organizations - Get all organizations (admin/moderator only)
 * GET /api/organizations/:id - Get organization by ID
 * PUT /api/organizations/:id/status - Update organization status (admin/moderator only)
 */

const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { getPool } = require('../config/database');
const { createModeratorNotification, createUserNotification } = require('../utils/notificationHelper');
const checkModerator = require('../middleware/checkModerator');

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(__dirname, '..', 'uploads', 'organizations');
    // Create directory if it doesn't exist
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    // Generate unique filename: timestamp-originalname
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const ext = path.extname(file.originalname);
    const name = path.basename(file.originalname, ext);
    cb(null, `${uniqueSuffix}-${name}${ext}`);
  }
});

const upload = multer({
  storage: storage,
  limits: {
    fileSize: 20 * 1024 * 1024, // 20MB
    files: 5 // Maximum 5 files
  },
  fileFilter: (req, file, cb) => {
    // Accept images, Word, and Excel files
    const allowedTypes = [
      'image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp',
      'application/msword', // .doc
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document', // .docx
      'application/vnd.ms-excel', // .xls
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' // .xlsx
    ];
    
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error(`File type ${file.mimetype} is not allowed. Only images, Word, and Excel files are accepted.`));
    }
  }
});

// POST /api/organizations - Submit organization registration
router.post('/', upload.array('achievementFiles', 5), async (req, res) => {
  const pool = await getPool();
  const connection = await pool.getConnection();
  
  try {
    await connection.beginTransaction();
    
    // Get form data
    const {
      orgName,
      orgFoundedDate,
      orgWebsite,
      orgField,
      orgAddress,
      orgIntroduction,
      orgAchievements,
      representativeName,
      representativePhone,
      representativeEmail
    } = req.body;
    
    // Get user ID from session if logged in
    const userId = req.session?.user?.userid || null;
    
    // Validate required fields
    if (!orgName || !orgFoundedDate || !orgField || !orgAddress || 
        !orgIntroduction || !orgAchievements || !representativeName || 
        !representativePhone || !representativeEmail) {
      return res.status(400).json({
        error: 'Vui lòng điền đầy đủ các trường bắt buộc.'
      });
    }
    
    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(representativeEmail)) {
      return res.status(400).json({
        error: 'Email không hợp lệ.'
      });
    }
    
    // Insert organization
    const [result] = await connection.query(`
      INSERT INTO Organizations (
        UserID, OrgName, FoundedDate, Website, Field, Address,
        Introduction, Achievements, RepresentativeName, RepresentativePhone,
        RepresentativeEmail, Status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Pending')
    `, [
      userId,
      orgName,
      orgFoundedDate,
      orgWebsite || null,
      orgField,
      orgAddress,
      orgIntroduction,
      orgAchievements,
      representativeName,
      representativePhone,
      representativeEmail
    ]);
    
    const organizationId = result.insertId;
    
    // Save uploaded files
    if (req.files && req.files.length > 0) {
      const fileInserts = req.files.map(file => [
        organizationId,
        file.originalname,
        file.path,
        file.mimetype,
        file.size
      ]);
      
      await connection.query(`
        INSERT INTO OrganizationFiles (OrganizationID, FileName, FilePath, FileType, FileSize)
        VALUES ?
      `, [fileInserts]);
    }
    
    await connection.commit();
    
    // Create notification for the user who submitted the registration
    await createUserNotification({
      userID: userId,
      title: 'Đơn đăng ký tổ chức của bạn đang chờ duyệt',
      message: `Đơn đăng ký tổ chức "${orgName}" của bạn đã được gửi thành công và đang chờ được duyệt. Chúng tôi sẽ thông báo cho bạn ngay khi có kết quả.`,
      entityType: 'Organization',
      entityID: organizationId,
      actionURL: `/profile/organization-status.html?id=${organizationId}`,
      priority: 'Normal'
    });
    
    // Create priority notification for moderators
    await createModeratorNotification({
      entityType: 'Organization',
      entityID: organizationId,
      title: 'Đơn đăng ký tổ chức mới',
      message: `Có đơn đăng ký tổ chức mới: ${orgName}. Vui lòng xem xét và duyệt.`,
      priority: 'Urgent',
      actionURL: `/review/review.html?type=organization&id=${organizationId}`
    });
    
    res.status(201).json({
      message: 'Đăng ký tổ chức thành công! Chúng tôi sẽ liên hệ với bạn sớm nhất có thể.',
      organizationId: organizationId
    });
    
  } catch (error) {
    await connection.rollback();
    console.error('Error submitting organization registration:', error);
    
    // Delete uploaded files if transaction failed
    if (req.files && req.files.length > 0) {
      req.files.forEach(file => {
        if (fs.existsSync(file.path)) {
          fs.unlinkSync(file.path);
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

// GET /api/organizations - Get all organizations (admin/moderator only)
// IMPORTANT: This route must be defined BEFORE router.get('/:id') to avoid route conflicts
router.get('/', checkModerator, async (req, res) => {
  try {
    console.log('[Organizations] GET / - Query:', req.query);
    console.log('[Organizations] Session user:', req.session?.user);
    
    const pool = await getPool();
    const { status } = req.query;
    
    let baseQuery = `
      SELECT 
        o.*,
        u.FullName as SubmitterName,
        u.Email as SubmitterEmail,
        r.FullName as ReviewerName
      FROM Organizations o
      LEFT JOIN Users u ON o.UserID = u.UserID
      LEFT JOIN Users r ON o.ReviewerID = r.UserID
    `;
    
    const params = [];
    if (status) {
      baseQuery += ` WHERE o.Status = ?`;
      params.push(status);
    }
    
    baseQuery += ` ORDER BY o.CreatedAt DESC`;
    
    const [organizations] = await pool.query(baseQuery, params);
    
    // Get file count for each organization separately
    for (let org of organizations) {
      const [fileCount] = await pool.query(
        'SELECT COUNT(*) as count FROM OrganizationFiles WHERE OrganizationID = ?',
        [org.OrganizationID]
      );
      org.FileCount = fileCount[0]?.count || 0;
    }
    
    res.json({ organizations });
    
  } catch (error) {
    console.error('Error fetching organizations:', error);
    console.error('Error stack:', error.stack);
    res.status(500).json({
      error: 'Có lỗi xảy ra khi lấy danh sách tổ chức.',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// GET /api/organizations/:id - Get organization by ID
// IMPORTANT: This route must be defined AFTER router.get('/') to avoid route conflicts
router.get('/:id', async (req, res) => {
  try {
    // Validate that id is a number to avoid matching query strings
    const { id } = req.params;
    if (!id || isNaN(parseInt(id))) {
      return res.status(400).json({
        error: 'ID không hợp lệ.'
      });
    }
    
    const pool = await getPool();
    
    // Get organization
    const [organizations] = await pool.query(`
      SELECT 
        o.*,
        u.FullName as SubmitterName,
        u.Email as SubmitterEmail,
        r.FullName as ReviewerName
      FROM Organizations o
      LEFT JOIN Users u ON o.UserID = u.UserID
      LEFT JOIN Users r ON o.ReviewerID = r.UserID
      WHERE o.OrganizationID = ?
    `, [id]);
    
    if (organizations.length === 0) {
      return res.status(404).json({
        error: 'Không tìm thấy tổ chức.'
      });
    }
    
    // Get files
    const [files] = await pool.query(`
      SELECT FileID, FileName, FilePath, FileType, FileSize, UploadedAt
      FROM OrganizationFiles
      WHERE OrganizationID = ?
      ORDER BY UploadedAt ASC
    `, [id]);
    
    res.json({
      organization: organizations[0],
      files: files
    });
    
  } catch (error) {
    console.error('Error fetching organization:', error);
    res.status(500).json({
      error: 'Có lỗi xảy ra khi lấy thông tin tổ chức.'
    });
  }
});

// PUT /api/organizations/:id/status - Update organization status (admin/moderator only)
router.put('/:id/status', async (req, res) => {
  const pool = await getPool();
  const connection = await pool.getConnection();
  
  try {
    // Check if user is admin or moderator
    if (!req.session?.user || 
        (req.session.user.role !== 'Admin' && req.session.user.role !== 'Moderator')) {
      return res.status(403).json({
        error: 'Bạn không có quyền thực hiện thao tác này.'
      });
    }
    
    const { id } = req.params;
    const { status, reviewNote } = req.body;
    
    // Validate status
    if (!['Pending', 'Approved', 'Rejected'].includes(status)) {
      return res.status(400).json({
        error: 'Trạng thái không hợp lệ.'
      });
    }
    
    await connection.beginTransaction();
    
    // Get organization info for notification
    const [orgs] = await connection.query(`
      SELECT OrgName, UserID FROM Organizations WHERE OrganizationID = ?
    `, [id]);
    
    // Update organization status
    await connection.query(`
      UPDATE Organizations
      SET Status = ?,
          ReviewerID = ?,
          ReviewedAt = NOW(),
          ReviewNote = ?
      WHERE OrganizationID = ?
    `, [status, req.session.user.userid, reviewNote || null, id]);
    
    await connection.commit();
    
    // Create notification for user
    if (orgs.length > 0 && orgs[0].UserID) {
      const statusText = status === 'Approved' ? 'đã được duyệt' : 'đã bị từ chối';
      await createUserNotification({
        userID: orgs[0].UserID,
        title: `Đơn đăng ký tổ chức ${statusText}`,
        message: `Đơn đăng ký tổ chức "${orgs[0].OrgName}" của bạn ${statusText}.${reviewNote ? ' ' + reviewNote : ''}`,
        entityType: 'Organization',
        entityID: id
      });
    }
    
    res.json({
      message: 'Cập nhật trạng thái thành công.',
      organizationId: id,
      status: status
    });
    
  } catch (error) {
    await connection.rollback();
    console.error('Error updating organization status:', error);
    res.status(500).json({
      error: 'Có lỗi xảy ra khi cập nhật trạng thái.'
    });
  } finally {
    connection.release();
  }
});

module.exports = router;

