const User = require('../models/User');

// Middleware to check if user is authenticated
async function requireAuth(req, res, next) {
  try {
    if (!req.session || !req.session.user_id) {
      return res.status(401).json({
        error: 'Vui lòng đăng nhập để tiếp tục.',
      });
    }

    const user = await User.findById(req.session.user_id);
    
    if (!user) {
      req.session.destroy();
      return res.status(401).json({
        error: 'Người dùng không tồn tại.',
      });
    }

    // Check if account is active
    if (user.status && user.status.toLowerCase() === 'inactive') {
      return res.status(403).json({
        error: 'Tài khoản đang bị khoá.',
      });
    }

    // Attach user to request
    req.user = user;
    next();
  } catch (error) {
    console.error('requireAuth middleware error:', error);
    return res.status(500).json({
      error: 'Lỗi xác thực. Vui lòng thử lại sau.',
    });
  }
}

module.exports = requireAuth;

