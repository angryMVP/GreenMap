const User = require('../models/User');

// Middleware to check if user is a Reviewer
async function checkReviewer(req, res, next) {
  try {
    if (!req.session || !req.session.user_id) {
      return res.status(401).json({
        error: 'Vui lòng đăng nhập để tiếp tục.',
      });
    }

    const user = await User.findById(req.session.user_id);
    
    if (!user) {
      return res.status(401).json({
        error: 'Người dùng không tồn tại.',
      });
    }

    // Check if user is Reviewer, Admin, or Moderator
    if (user.role !== 'Reviewer' && user.role !== 'Admin' && user.role !== 'Moderator') {
      return res.status(403).json({
        error: 'Bạn không có quyền thực hiện thao tác này. Chỉ Reviewer, Admin hoặc Moderator mới có quyền duyệt bài.',
      });
    }

    // Attach user to request for convenience
    req.user = user;
    next();
  } catch (error) {
    console.error('checkReviewer middleware error:', error);
    return res.status(500).json({
      error: 'Lỗi kiểm tra quyền. Vui lòng thử lại sau.',
    });
  }
}

module.exports = checkReviewer;

