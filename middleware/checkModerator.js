const User = require('../models/User');

// Middleware to check if user is a Moderator or Admin (for post approval)
async function checkModerator(req, res, next) {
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

    // Check if user is Moderator or Admin (only these roles can approve posts)
    if (user.role !== 'Moderator' && user.role !== 'Admin') {
      return res.status(403).json({
        error: 'Bạn không có quyền thực hiện thao tác này. Chỉ Moderator hoặc Admin mới có quyền duyệt bài.',
      });
    }

    // Attach user to request for convenience
    req.user = user;
    next();
  } catch (error) {
    console.error('checkModerator middleware error:', error);
    return res.status(500).json({
      error: 'Lỗi kiểm tra quyền. Vui lòng thử lại sau.',
    });
  }
}

module.exports = checkModerator;

