const express = require('express');
const router = express.Router();
const passport = require('../config/passport');
const User = require('../models/User');
const UserProfile = require('../models/UserProfile');
const { validateRegister, validateLogin } = require('../middleware/validation');
const { setNewCaptcha } = require('../utils/captcha');
const { sendOtpEmail } = require('../utils/otpService');
const { decrypt } = require('../utils/cryptoUtil');

// Helper: Validate email format
const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
function isValidEmail(value = '') {
  return emailRegex.test(value.trim());
}

// Cấu hình OTP
const OTP_RESEND_COOLDOWN = parseInt(process.env.OTP_RESEND_COOLDOWN || '60', 10) * 1000;
const OTP_CODE_TTL = parseInt(process.env.OTP_CODE_TTL || '300', 10);

/**
 * API: Gửi mã OTP qua email
 * POST /api/send-otp
 * Body: { email: string }
 */
router.post('/send-otp', async (req, res) => {
  const { email } = req.body || {};

  // Validate email
  if (!email || !isValidEmail(email)) {
    return res.status(400).json({ 
      error: 'Vui lòng cung cấp email hợp lệ để nhận OTP!' 
    });
  }

  const now = Date.now();
  const otpSession = req.session.email_otp;

  // Kiểm tra cooldown (chống spam)
  if (otpSession?.cooldownUntil && now < otpSession.cooldownUntil) {
    const retryAfter = Math.ceil((otpSession.cooldownUntil - now) / 1000);
    return res.status(429).json({
      error: `Vui lòng đợi ${retryAfter} giây trước khi yêu cầu mã OTP mới.`,
      retry_after: retryAfter,
    });
  }

  // Kiểm tra email đã tồn tại chưa
  try {
    const emailExists = await User.emailExists(email);
    if (emailExists) {
      return res.status(400).json({
        error: 'Email này đã được đăng ký. Vui lòng đăng nhập hoặc sử dụng email khác.',
      });
    }
  } catch (dbError) {
    console.error('❌ Lỗi kiểm tra email:', dbError);
    // Tiếp tục gửi OTP nếu lỗi database (không chặn user)
  }

  // Gửi OTP qua Python service
  try {
    console.log('📧 Gửi OTP tới email:', email);
    
    const result = await sendOtpEmail(email, {
      ttl: OTP_CODE_TTL,
    });

    // Lưu OTP vào session
    const expiresAt = now + result.expiresIn * 1000;
    req.session.email_otp = {
      email: email.toLowerCase(),
      code: String(result.code),
      expiresAt,
      cooldownUntil: now + OTP_RESEND_COOLDOWN,
      sentAt: now,
    };

    console.log('✅ OTP đã được gửi và lưu vào session');
    console.log('   Email:', email);
    console.log('   Mã OTP:', result.code);
    console.log('   Hết hạn lúc:', new Date(expiresAt).toLocaleString('vi-VN'));

    return res.json({
      message: 'Mã OTP đã được gửi tới email của bạn. Vui lòng kiểm tra hộp thư.',
      expires_in: result.expiresIn,
      retry_after: Math.ceil(OTP_RESEND_COOLDOWN / 1000),
    });

  } catch (error) {
    console.error('❌ Lỗi gửi OTP:', error);
    console.error('   Error message:', error.message);
    console.error('   Error stack:', error.stack);
    
    // Xử lý lỗi cụ thể với thông báo rõ ràng
    let errorMessage = 'Không thể gửi OTP. Vui lòng thử lại sau!';
    let statusCode = 500;
    
    const errorMsg = (error.message || '').toLowerCase();
    
    // Lỗi Python không tìm thấy
    if (errorMsg.includes('python không được tìm thấy') || errorMsg.includes('python was not found') || errorMsg.includes('python: command not found')) {
      errorMessage = 'Hệ thống gửi email chưa được cấu hình đúng. Vui lòng liên hệ quản trị viên.';
      statusCode = 503; // Service Unavailable
    } 
    // Lỗi thiếu cấu hình SMTP
    else if (errorMsg.includes('thiếu cấu hình smtp') || errorMsg.includes('smtp_host') || errorMsg.includes('smtp_user') || errorMsg.includes('smtp_pass')) {
      errorMessage = 'Hệ thống gửi email chưa được cấu hình đầy đủ. Vui lòng liên hệ quản trị viên để thiết lập SMTP (SMTP_HOST, SMTP_USER, SMTP_PASS).';
      statusCode = 503; // Service Unavailable
    }
    // Lỗi xác thực SMTP (sai username/password)
    else if (errorMsg.includes('xác thực smtp thất bại') || errorMsg.includes('smtpauthenticationerror') || errorMsg.includes('authentication failed')) {
      // Giữ nguyên error message từ Python script vì nó đã có hướng dẫn chi tiết
      errorMessage = error.message || 'Lỗi xác thực email server: Tên đăng nhập hoặc mật khẩu SMTP không đúng. Vui lòng kiểm tra lại cấu hình SMTP_USER và SMTP_PASS trong file .env.';
      statusCode = 503; // Service Unavailable
    }
    // Lỗi kết nối SMTP
    else if (errorMsg.includes('lỗi smtp') || errorMsg.includes('smtpexception') || errorMsg.includes('connection refused') || errorMsg.includes('connection timeout')) {
      errorMessage = `Lỗi kết nối email server: ${error.message || 'Không thể kết nối đến SMTP server. Vui lòng kiểm tra SMTP_HOST và SMTP_PORT.'}`;
      statusCode = 503;
    }
    // Lỗi timeout
    else if (errorMsg.includes('timeout')) {
      errorMessage = 'Hệ thống gửi email đang quá tải hoặc mất kết nối. Vui lòng thử lại sau ít phút.';
      statusCode = 503;
    }
    // Lỗi Python script
    else if (errorMsg.includes('python') || errorMsg.includes('script')) {
      errorMessage = `Lỗi hệ thống gửi email: ${error.message || 'Vui lòng thử lại sau.'}`;
      statusCode = 503;
    }
    // Lỗi khác - hiển thị chi tiết trong development
    else {
      if (process.env.NODE_ENV === 'development') {
        errorMessage = `Lỗi gửi OTP: ${error.message || 'Unknown error'}`;
      } else {
        errorMessage = 'Không thể gửi OTP. Vui lòng thử lại sau hoặc liên hệ quản trị viên.';
      }
      statusCode = 500;
    }

    return res.status(statusCode).json({ 
      error: errorMessage,
      ...(process.env.NODE_ENV === 'development' && { 
        details: error.message,
        type: 'otp_send_error'
      })
    });
  }
});

/**
 * API: Đăng ký tài khoản
 * POST /api/register
 * Body: { email_or_phone, password, password2, captcha, otp_code }
 */
router.post('/register', async (req, res) => {
  try {
    // 🔓 Giải mã password trước khi validation
    let { password, password2 } = req.body;
    
    try {
      // Kiểm tra xem password có được mã hóa không (format: iv:encryptedData)
      if (password && password.includes(':')) {
        console.log('🔓 Đang giải mã password...');
        password = decrypt(password);
        req.body.password = password; // Update request body
        console.log('✅ Password đã được giải mã');
      }
      
      if (password2 && password2.includes(':')) {
        password2 = decrypt(password2);
        req.body.password2 = password2;
      }
    } catch (decryptError) {
      console.error('❌ Lỗi giải mã password:', decryptError);
      return res.status(400).json({
        error: 'Dữ liệu không hợp lệ. Vui lòng thử lại!'
      });
    }
    
    // Chạy validation sau khi đã decrypt
    await new Promise((resolve, reject) => {
      validateRegister(req, res, (err) => {
        if (err) reject(err);
        else resolve();
      });
    });
    
    const { otp_code } = req.body;
    const { email, phone } = req.parsedData || {};
    
    if (!email) {
      return res.status(400).json({
        error: 'Dữ liệu không hợp lệ. Vui lòng thử lại.',
      });
    }

    // Nếu đăng ký bằng EMAIL (không phải số điện thoại), bắt buộc xác thực OTP
    if (!phone) {
      const otpInfo = req.session.email_otp;
      
      // Kiểm tra có OTP trong session không
      if (!otpInfo) {
        return res.status(400).json({
          error: 'Vui lòng yêu cầu mã OTP trước khi đăng ký.',
        });
      }

      // Kiểm tra email khớp với OTP đã gửi (không phân biệt hoa thường và trim)
      const sessionEmail = String(otpInfo.email || '').toLowerCase().trim();
      const currentEmail = String(email || '').toLowerCase().trim();
      
      if (sessionEmail !== currentEmail) {
        console.warn('⚠️  Email không khớp:', {
          sessionEmail,
          currentEmail
        });
        return res.status(400).json({
          error: 'Email không khớp với mã OTP đã gửi. Vui lòng yêu cầu OTP mới.',
        });
      }

      // Kiểm tra OTP đã hết hạn chưa
      const now = Date.now();
      if (now > otpInfo.expiresAt) {
        delete req.session.email_otp;
        return res.status(400).json({
          error: 'Mã OTP đã hết hạn. Vui lòng yêu cầu mã mới.',
        });
      }

      // Kiểm tra mã OTP có đúng không
      const submittedCode = String(otp_code || '').trim();
      const storedCode = String(otpInfo.code).trim();
      
      console.log('🔍 Chi tiết kiểm tra OTP:', {
        'OTP đã nhập': submittedCode,
        'OTP trong session': storedCode,
        'Độ dài OTP nhập': submittedCode.length,
        'Độ dài OTP lưu': storedCode.length,
        'Khớp nhau?': submittedCode === storedCode,
        'Email hiện tại': email.toLowerCase(),
        'Email trong session': otpInfo.email,
        'OTP hết hạn lúc': new Date(otpInfo.expiresAt).toLocaleString('vi-VN'),
        'Thời gian hiện tại': new Date().toLocaleString('vi-VN')
      });
      
      if (!submittedCode) {
        console.warn('❌ Chưa nhập OTP!');
        return res.status(400).json({
          error: 'Vui lòng nhập mã OTP!',
        });
      }
      
      if (submittedCode !== storedCode) {
        console.warn('❌ OTP không khớp!', {
          expected: storedCode,
          received: submittedCode
        });
        return res.status(400).json({
          error: 'Mã OTP không đúng! Vui lòng kiểm tra lại email và nhập đúng 6 chữ số.',
        });
      }
      
      console.log('✅ OTP chính xác! Tiếp tục tạo user...');

      console.log('✅ Xác thực OTP thành công cho email:', email);
    }

    // Tạo user mới
    const localPart = email.split('@')[0] || 'user';
    const user = await User.create({
      fullname: localPart,
      displayname: localPart,
      email: email,
      phone: phone,
      password: password,
      role: 'User',
      status: 'Active',
      createdat: new Date(),
    });

    console.log('✅ Tạo user thành công:', {
      userid: user.userid,
      email: user.email,
    });

    // Xóa captcha và OTP sau khi đăng ký thành công
    delete req.session.captcha_code;
    setNewCaptcha(req.session);
    delete req.session.email_otp;

    // Đăng nhập luôn sau khi đăng ký
    req.session.user_id = user.userid;
    
    // Đảm bảo session được lưu
    return new Promise((resolve, reject) => {
      req.session.save((err) => {
        if (err) {
          console.error('❌ Register - Session save error:', err);
          return res.status(500).json({
            error: 'Lỗi lưu session. Vui lòng thử lại sau.',
          });
        }
        
        console.log('✅ Register successful - Session saved:', {
          sessionID: req.sessionID,
          userId: req.session.user_id
        });

        res.status(201).json({
          message: 'Đăng ký thành công! Chào mừng bạn đến với GreenMap.',
          user: user.toJSON(),
        });
        resolve();
      });
    }).catch((error) => {
      // This should not happen, but handle it just in case
      console.error('❌ Register Promise error:', error);
      if (!res.headersSent) {
        return res.status(500).json({
          error: 'Lỗi đăng ký. Vui lòng thử lại sau.',
        });
      }
    });

  } catch (error) {
    console.error('❌ Lỗi đăng ký:', error);
    console.error('❌ Chi tiết lỗi:', {
      message: error.message,
      code: error.code,
      stack: error.stack?.split('\n').slice(0, 3)
    });
    
    // Xử lý lỗi cụ thể
    let errorMessage = 'Đăng ký không thành công. Vui lòng thử lại sau.';
    
    if (error.message && error.message.includes('duplicate')) {
      errorMessage = 'Email hoặc số điện thoại đã tồn tại trong hệ thống.';
    } else if (error.message && error.message.includes('Connection')) {
      errorMessage = 'Không thể kết nối database. Vui lòng thử lại sau.';
    } else if (error.code === 'ESOCKET' || error.code === 'ETIMEOUT') {
      errorMessage = 'Lỗi kết nối database. Vui lòng thử lại.';
    }

    return res.status(500).json({ 
      error: errorMessage,
      detail: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// Login endpoint
router.post('/login', async (req, res) => {
  try {
    // 🔓 Giải mã password trước khi validation
    let { password, email_or_phone, email } = req.body;
    
    console.log('📥 Login request received:', {
      email_or_phone: email_or_phone || email,
      passwordLength: password ? password.length : 0,
      passwordFormat: password && password.includes(':') ? 'encrypted' : 'plain'
    });
    
    try {
      // Kiểm tra xem password có được mã hóa không
      if (password && password.includes(':')) {
        console.log('🔓 Đang giải mã password...');
        const originalPassword = password;
        password = decrypt(password);
        
        // Kiểm tra password sau khi giải mã
        if (!password || password.trim() === '') {
          console.error('❌ Password sau khi giải mã bị rỗng!');
          return res.status(400).json({
            error: 'Dữ liệu không hợp lệ. Vui lòng thử lại!'
          });
        }
        
        req.body.password = password; // Update request body
        console.log('✅ Password đã được giải mã:', {
          originalLength: originalPassword.length,
          decryptedLength: password.length,
          firstChars: password.substring(0, 3) + '...',
          isEmpty: !password || password.trim() === ''
        });
      } else {
        console.log('⚠️ Password không có format mã hóa (không có dấu ":")');
        // Nếu password không được mã hóa, vẫn tiếp tục (backward compatibility)
      }
    } catch (decryptError) {
      console.error('❌ Lỗi giải mã password:', decryptError);
      console.error('❌ Error details:', {
        message: decryptError.message,
        stack: decryptError.stack,
        passwordReceived: password ? password.substring(0, 50) + '...' : 'null'
      });
      return res.status(400).json({
        error: 'Dữ liệu không hợp lệ. Vui lòng thử lại!'
      });
    }
    
    // Chạy validation sau khi đã decrypt
    console.log('🔍 Bắt đầu validation...');
    let validationPassed = false;
    
    await new Promise((resolve, reject) => {
      validateLogin(req, res, (err) => {
        if (err) {
          console.error('❌ Validation error:', err);
          reject(err);
        } else {
          // Kiểm tra xem response đã được gửi chưa
          if (res.headersSent) {
            console.log('⚠️ Validation đã gửi response, không tiếp tục');
            reject(new Error('Validation sent response'));
          } else {
            console.log('✅ Validation passed');
            validationPassed = true;
            resolve();
          }
        }
      });
    }).catch((error) => {
      // Nếu validation đã gửi response, không cần làm gì
      if (res.headersSent) {
        console.log('⚠️ Validation đã reject request, response đã được gửi');
        return; // Response đã được gửi bởi validation middleware
      }
      // Nếu có lỗi khác, throw lại
      throw error;
    });
    
    // Nếu validation không pass, dừng lại
    if (!validationPassed || res.headersSent) {
      return;
    }
    
    // Use email_or_phone if available, otherwise fall back to email (backward compatibility)
    // email_or_phone và email đã được khai báo ở dòng 358
    const identifier = email_or_phone || email;

    console.log('🔍 Tìm kiếm user với identifier:', identifier);

    // Find user by email or phone
    const user = await User.findByEmailOrPhone(identifier);
    if (!user) {
      console.log('❌ User không tồn tại:', identifier);
      return res.status(400).json({
        error: 'Email/số điện thoại hoặc mật khẩu không chính xác.',
      });
    }

    console.log('✅ User tìm thấy:', {
      userid: user.userid,
      email: user.email,
      phone: user.phone
    });

    // Check if account is active
    if (user.status && user.status.toLowerCase() === 'inactive') {
      console.log('❌ Tài khoản bị khóa:', user.userid);
      return res.status(400).json({
        error: 'Tài khoản đang bị khoá.',
      });
    }

    // Verify password
    console.log('🔐 Đang xác thực mật khẩu...');
    const isValidPassword = await user.verifyPassword(password);
    console.log('🔐 Kết quả xác thực mật khẩu:', isValidPassword);
    
    if (!isValidPassword) {
      console.log('❌ Mật khẩu không đúng cho user:', user.userid);
      return res.status(400).json({
        error: 'Email/số điện thoại hoặc mật khẩu không chính xác.',
      });
    }

    // Update last login
    await user.updateLastLogin();

    // Set user session
    req.session.user_id = user.userid;
    
    // Đảm bảo session được lưu trước khi gửi response
    return new Promise((resolve, reject) => {
      req.session.save((err) => {
        if (err) {
          console.error('❌ Session save error:', err);
          return res.status(500).json({
            error: 'Lỗi lưu session. Vui lòng thử lại sau.',
          });
        }
        
        console.log('✅ Login successful - Session saved:', {
          sessionID: req.sessionID,
          userId: req.session.user_id,
          cookie: req.headers.cookie
        });

        res.status(200).json({
          message: 'Đăng nhập thành công!',
          user: user.toJSON(),
        });
        resolve();
      });
    }).catch((error) => {
      // This should not happen, but handle it just in case
      console.error('❌ Login Promise error:', error);
      if (!res.headersSent) {
        return res.status(500).json({
          error: 'Lỗi đăng nhập. Vui lòng thử lại sau.',
        });
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    return res.status(500).json({
      error: 'Đăng nhập không thành công. Vui lòng thử lại sau.',
    });
  }
});

// Get captcha endpoint (for frontend to get new captcha)
router.get('/captcha', (req, res) => {
  const newCode = setNewCaptcha(req.session);
  res.json({ code: newCode });
});

// Logout endpoint
router.post('/logout', (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      return res.status(500).json({ error: 'Không thể đăng xuất.' });
    }
    res.json({ message: 'Đăng xuất thành công.' });
  });
});

// Check session endpoint
router.get('/me', async (req, res) => {
  // Debug logging
  console.log('🔍 GET /api/me - Session check:', {
    sessionID: req.sessionID,
    hasSession: !!req.session,
    hasUserId: !!req.session?.user_id,
    userId: req.session?.user_id,
    sessionKeys: req.session ? Object.keys(req.session) : [],
    cookies: req.headers.cookie || 'none',
    origin: req.headers.origin || 'none',
    referer: req.headers.referer || 'none'
  });

  if (!req.session || !req.session.user_id) {
    console.log('❌ GET /api/me - No session or user_id');
    return res.status(401).json({ error: 'Chưa đăng nhập.' });
  }

  try {
    const user = await User.findById(req.session.user_id);
    if (!user) {
      req.session.destroy();
      return res.status(401).json({ error: 'Người dùng không tồn tại.' });
    }

    // Get profile data to include avatar
    const profile = await UserProfile.findByUserId(req.session.user_id);
    
    const userData = user.toJSON();
    // Merge profile data into user object for convenience
    if (profile) {
      const profileData = profile.toJSON();
      userData.avatarurl = profileData.avatarurl || null;
      userData.profile = profileData;
      console.log('GET /api/me - Profile found:', {
        hasAvatarurl: !!profileData.avatarurl,
        avatarurlLength: profileData.avatarurl ? profileData.avatarurl.length : 0
      });
    } else {
      console.log('GET /api/me - No profile found for user:', req.session.user_id);
      userData.avatarurl = null;
    }

    return res.json({ user: userData });
  } catch (error) {
    console.error('Get user error:', error);
    // If database connection error, return 503 (Service Unavailable)
    if (error.code === 'ECONNREFUSED' || error.code === 'ETIMEDOUT' || error.message.includes('Connection')) {
      return res.status(503).json({ error: 'Database connection error. Please try again later.' });
    }
    return res.status(500).json({ error: 'Lỗi server.' });
  }
});

// Lấy thông tin user theo ID (public endpoint để hiển thị tên người đăng)
// PHẢI ĐẶT TRƯỚC các route động khác để tránh conflict
router.get('/users/:id', async (req, res) => {
  try {
    const User = require('../models/User');
    const UserProfile = require('../models/UserProfile');
    
    // Parse và validate userId - đảm bảo chỉ lấy số, loại bỏ ký tự lạ
    const rawId = req.params.id;
    console.log(`[API] GET /api/users/:id - rawId: "${rawId}"`);
    
    // Loại bỏ bất kỳ ký tự không phải số nào (như :1, .1, etc)
    const cleanId = String(rawId).replace(/[^0-9]/g, '');
    const userId = parseInt(cleanId);
    
    console.log(`[API] GET /api/users/:id - cleaned userId: ${userId}`);
    
    if (!userId || isNaN(userId) || userId <= 0) {
      console.error(`[API] Invalid userId: ${rawId} -> ${userId}`);
      return res.status(400).json({ error: 'User ID không hợp lệ.' });
    }

    const user = await User.findById(userId);
    if (!user) {
      console.error(`[API] User not found: ${userId}`);
      return res.status(404).json({ error: 'Người dùng không tồn tại.' });
    }

    // Get profile data (displayname is already in User model, not in UserProfile)
    const profile = await UserProfile.findByUserId(userId);
    
    const userData = user.toJSON();
    // displayname is already in userData from User.toJSON()
    // Just add profile data if exists
    if (profile) {
      const profileData = profile.toJSON();
      userData.profile = profileData;
    }

    // Debug log to check displayname
    console.log(`[API] Get user ${userId} - displayname: "${userData.displayname || 'null'}", fullname: "${userData.fullname || 'null'}", email: "${userData.email || 'null'}"`);

    return res.json({ user: userData });
  } catch (error) {
    console.error('[API] Get user by ID error:', error);
    return res.status(500).json({ 
      error: 'Không thể lấy thông tin người dùng. Vui lòng thử lại sau.',
      message: error.message 
    });
  }
});

// Lấy thông tin cá nhân (bao gồm User và UserProfile)
router.get('/profile', async (req, res) => {
  if (!req.session || !req.session.user_id) {
    return res.status(401).json({ error: 'Chưa đăng nhập.' });
  }

  try {
    const user = await User.findById(req.session.user_id);
    if (!user) {
      return res.status(404).json({ error: 'Người dùng không tồn tại.' });
    }

    const profile = await UserProfile.findByUserId(req.session.user_id);
    
    return res.json({
      user: user.toJSON(),
      profile: profile ? profile.toJSON() : null
    });
  } catch (error) {
    console.error('Get profile error:', error);
    console.error('Error stack:', error.stack);
    if (error.code === 'ECONNREFUSED' || error.code === 'ETIMEDOUT' || error.message.includes('Connection')) {
      return res.status(503).json({ error: 'Database connection error. Please try again later.' });
    }
    return res.status(500).json({ 
      error: 'Lỗi server.',
      message: error.message 
    });
  }
});

// Cập nhật thông tin cá nhân
router.put('/profile', async (req, res) => {
  console.log('PUT /api/profile called');
  // Log request body but truncate avatarurl if it's too long
  const logBody = { ...req.body };
  if (logBody.avatarurl && logBody.avatarurl.length > 100) {
    logBody.avatarurl = logBody.avatarurl.substring(0, 100) + '... (truncated, length: ' + logBody.avatarurl.length + ')';
  }
  console.log('Request body:', logBody);
  
  if (!req.session || !req.session.user_id) {
    return res.status(401).json({ error: 'Chưa đăng nhập.' });
  }

  try {
    const { fullname, displayname, email, phone, gender, birthday, address, avatarurl, languagepreference, bio } = req.body;
    
    // Bio field is now supported in UserProfiles schema

    const { getPool } = require('../config/database');
    const pool = await getPool();

    // Get current user data to preserve existing values
    const currentUser = await User.findById(req.session.user_id);
    if (!currentUser) {
      return res.status(404).json({ error: 'Người dùng không tồn tại.' });
    }

    // Update Users table (basic info: FullName, DisplayName, Email, Phone)
    // Only update fields that are explicitly provided (not undefined)
    let userUpdateFields = [];
    let userValues = [];
    
    if (fullname !== undefined) {
      userUpdateFields.push('FullName = ?');
      userValues.push(fullname || null);
    }
    
    if (displayname !== undefined) {
      userUpdateFields.push('DisplayName = ?');
      userValues.push(displayname || null);
    }
    
    // Handle email update - check if email is being changed and if it's unique
    if (email !== undefined) {
      // Check if email is different from current email
      if (email && email !== currentUser.email) {
        // Check if new email already exists
        const existingUser = await User.findByEmail(email);
        if (existingUser && existingUser.userid !== req.session.user_id) {
          return res.status(400).json({ error: 'Email này đã được sử dụng bởi tài khoản khác.' });
        }
      }
      userUpdateFields.push('Email = ?');
      userValues.push(email || null);
    }
    
    if (phone !== undefined) {
      userUpdateFields.push('Phone = ?');
      userValues.push(phone || null);
    }

    if (userUpdateFields.length > 0) {
      userValues.push(req.session.user_id);
      console.log('Updating Users table:', userUpdateFields);
      await pool.query(
        `UPDATE Users SET ${userUpdateFields.join(', ')} WHERE UserID = ?`,
        userValues
      );
    }

    // Update or create UserProfiles table (extended info: Gender, DateOfBirth, Address, AvatarURL, LanguagePreference, Bio)
    // Only include fields that are explicitly provided
    const profileData = {};
    if (gender !== undefined) profileData.gender = gender || null;
    if (birthday !== undefined) profileData.dateofbirth = birthday || null;
    if (address !== undefined) profileData.address = address || null;
    if (avatarurl !== undefined) profileData.avatarurl = avatarurl || null;
    if (languagepreference !== undefined) profileData.languagepreference = languagepreference || null;
    if (bio !== undefined) profileData.bio = bio || null;

    if (Object.keys(profileData).length > 0) {
      // Log profile data but truncate avatarurl if it's too long
      const logProfileData = { ...profileData };
      if (logProfileData.avatarurl && logProfileData.avatarurl.length > 100) {
        logProfileData.avatarurl = logProfileData.avatarurl.substring(0, 100) + '... (truncated, length: ' + logProfileData.avatarurl.length + ')';
      }
      console.log('Updating UserProfiles table:', logProfileData);
      await UserProfile.createOrUpdate(req.session.user_id, profileData);
    }

    // Lấy lại thông tin user và profile đã cập nhật
    const user = await User.findById(req.session.user_id);
    const profile = await UserProfile.findByUserId(req.session.user_id);

    return res.json({ 
      message: 'Cập nhật thông tin thành công.',
      user: user.toJSON(),
      profile: profile ? profile.toJSON() : null
    });
  } catch (error) {
    console.error('Update profile error:', error);
    console.error('Error details:', {
      code: error.code,
      errno: error.errno,
      sqlState: error.sqlState,
      sqlMessage: error.sqlMessage,
      message: error.message
    });
    if (error.code === 'ECONNREFUSED' || error.code === 'ETIMEDOUT' || error.message.includes('Connection')) {
      return res.status(503).json({ error: 'Database connection error. Please try again later.' });
    }
    return res.status(500).json({ error: 'Lỗi server.', details: error.message });
  }
});

// Google OAuth routes (only if configured)
if (process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) {
  router.get('/auth/google',
    passport.authenticate('google', { scope: ['profile', 'email'] })
  );

  router.get('/auth/google/callback',
    passport.authenticate('google', { failureRedirect: '/dangnhap/dangnhap.html?error=google_auth_failed' }),
    async (req, res) => {
      try {
        // Set user session
        req.session.user_id = req.user.userid;
        
        // Đảm bảo session được lưu trước khi redirect
        req.session.save((err) => {
          if (err) {
            console.error('❌ Google OAuth - Session save error:', err);
            return res.redirect('/dangnhap/dangnhap.html?error=server_error');
          }
          
          console.log('✅ Google OAuth successful - Session saved:', {
            sessionID: req.sessionID,
            userId: req.session.user_id
          });
          
          // Get user to check role
          User.findById(req.user.userid).then(user => {
            let redirectUrl = '/trangchu/index.html?login=success'; // Default to home page
            
            // Admin redirect to admin dashboard
            if (user && user.role === 'Admin') {
              redirectUrl = '/frontend/admin_dashboard/index.html?login=success';
            }
            // Moderator redirect to review page
            else if (user && user.role === 'Moderator') {
              redirectUrl = '/review/review.html?login=success';
            }
            
            res.redirect(redirectUrl);
          }).catch(error => {
            console.error('Google callback - User lookup error:', error);
            res.redirect('/dangnhap/dangnhap.html?error=server_error');
          });
        });
      } catch (error) {
        console.error('Google callback error:', error);
        res.redirect('/dangnhap/dangnhap.html?error=server_error');
      }
    }
  );
} else {
  // Fallback route if Google OAuth is not configured
  router.get('/auth/google', (req, res) => {
    // Redirect to login page with error message
    res.redirect('/dangnhap/dangnhap.html?error=google_not_configured');
  });
}

// ==================== FORGOT PASSWORD ====================
const PasswordReset = require('../models/PasswordReset');
const bcrypt = require('bcrypt');
const { getPool } = require('../config/database');

/**
 * API: Gửi OTP để reset mật khẩu
 * POST /api/forgot-password
 * Body: { email: string }
 */
router.post('/forgot-password', async (req, res) => {
  const { email } = req.body || {};

  // Validate email
  if (!email || !isValidEmail(email)) {
    return res.status(400).json({ 
      error: 'Vui lòng cung cấp email hợp lệ!' 
    });
  }

  const normalizedEmail = email.toLowerCase().trim();
  const now = Date.now();

  try {
    // Kiểm tra email có tồn tại trong hệ thống không
    const user = await User.findByEmail(normalizedEmail);
    if (!user) {
      // Không tiết lộ email có tồn tại hay không (bảo mật)
      return res.json({
        message: 'Nếu email tồn tại trong hệ thống, bạn sẽ nhận được mã OTP qua email.'
      });
    }

    // Invalidate các OTP cũ của user này
    await PasswordReset.invalidateUserResets(user.userid);

    // Tạo mã OTP 6 số
    const otpCode = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = new Date(now + OTP_CODE_TTL * 1000);

    // Lưu OTP vào database
    await PasswordReset.create(user.userid, normalizedEmail, otpCode, expiresAt);

    // Gửi OTP qua email
    try {
      console.log('📧 Gửi OTP reset password tới email:', normalizedEmail);
      await sendOtpEmail(normalizedEmail, {
        code: otpCode,
        ttl: OTP_CODE_TTL,
      });

      console.log('✅ OTP reset password đã được gửi');
      console.log('   Email:', normalizedEmail);
      console.log('   Mã OTP:', otpCode);
      console.log('   Hết hạn lúc:', expiresAt.toLocaleString('vi-VN'));

      return res.json({
        message: 'Mã OTP đã được gửi tới email của bạn. Vui lòng kiểm tra hộp thư.',
        expires_in: OTP_CODE_TTL,
        email: normalizedEmail // Trả về để frontend có thể dùng
      });
    } catch (emailError) {
      console.error('❌ Lỗi gửi email OTP:', emailError);
      // Vẫn trả về success để không tiết lộ email có tồn tại
      return res.json({
        message: 'Nếu email tồn tại trong hệ thống, bạn sẽ nhận được mã OTP qua email.'
      });
    }
  } catch (error) {
    console.error('❌ Lỗi forgot password:', error);
    return res.status(500).json({
      error: 'Có lỗi xảy ra. Vui lòng thử lại sau.',
      type: 'forgot_password_error'
    });
  }
});

/**
 * API: Xác thực OTP để reset mật khẩu
 * POST /api/verify-otp-reset
 * Body: { email: string, otp_code: string }
 */
router.post('/verify-otp-reset', async (req, res) => {
  const { email, otp_code } = req.body || {};

  if (!email || !isValidEmail(email)) {
    return res.status(400).json({ 
      error: 'Email không hợp lệ!' 
    });
  }

  if (!otp_code || otp_code.length !== 6) {
    return res.status(400).json({ 
      error: 'Mã OTP phải có 6 chữ số!' 
    });
  }

  const normalizedEmail = email.toLowerCase().trim();
  const otpCode = String(otp_code).trim();

  try {
    // Tìm OTP trong database
    const reset = await PasswordReset.findByEmailAndCode(normalizedEmail, otpCode);
    
    if (!reset) {
      return res.status(400).json({
        error: 'Mã OTP không đúng hoặc đã hết hạn. Vui lòng thử lại.'
      });
    }

    // Kiểm tra OTP đã hết hạn chưa
    const now = new Date();
    if (new Date(reset.expiresat) < now) {
      return res.status(400).json({
        error: 'Mã OTP đã hết hạn. Vui lòng yêu cầu mã mới.'
      });
    }

    // Kiểm tra OTP đã được sử dụng chưa
    if (reset.used) {
      return res.status(400).json({
        error: 'Mã OTP đã được sử dụng. Vui lòng yêu cầu mã mới.'
      });
    }

    // Tạo token tạm thời để xác thực ở bước reset password
    // Lưu vào session
    req.session.password_reset_token = {
      resetId: reset.resetid,
      userId: reset.userid,
      email: normalizedEmail,
      verifiedAt: now.getTime(),
      expiresAt: now.getTime() + 10 * 60 * 1000 // 10 phút
    };

    console.log('✅ OTP verified for password reset:', normalizedEmail);

    return res.json({
      message: 'Xác thực OTP thành công. Bạn có thể đặt lại mật khẩu mới.',
      reset_token: 'session' // Token được lưu trong session
    });
  } catch (error) {
    console.error('❌ Lỗi verify OTP reset:', error);
    return res.status(500).json({
      error: 'Có lỗi xảy ra. Vui lòng thử lại sau.'
    });
  }
});

/**
 * API: Đặt lại mật khẩu mới
 * POST /api/reset-password
 * Body: { email: string, new_password: string, confirm_password: string }
 */
router.post('/reset-password', async (req, res) => {
  const { email, new_password, confirm_password } = req.body || {};

  if (!email || !isValidEmail(email)) {
    return res.status(400).json({ 
      error: 'Email không hợp lệ!' 
    });
  }

  if (!new_password || !confirm_password) {
    return res.status(400).json({ 
      error: 'Vui lòng nhập đầy đủ mật khẩu mới và xác nhận mật khẩu!' 
    });
  }

  if (new_password !== confirm_password) {
    return res.status(400).json({ 
      error: 'Mật khẩu mới và xác nhận mật khẩu không khớp!' 
    });
  }

  // Validate mật khẩu mạnh: 8-16 ký tự, có số, chữ hoa, chữ thường, ký tự đặc biệt
  const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,16}$/;
  if (!passwordRegex.test(new_password)) {
    return res.status(400).json({
      error: 'Mật khẩu phải có 8-16 ký tự, bao gồm chữ hoa, chữ thường, số và ký tự đặc biệt (@$!%*?&)'
    });
  }

  const normalizedEmail = email.toLowerCase().trim();

  try {
    // Kiểm tra session token
    const resetToken = req.session.password_reset_token;
    if (!resetToken) {
      return res.status(400).json({
        error: 'Phiên xác thực đã hết hạn. Vui lòng bắt đầu lại từ đầu.'
      });
    }

    // Kiểm tra token còn hiệu lực không
    const now = Date.now();
    if (now > resetToken.expiresAt) {
      delete req.session.password_reset_token;
      return res.status(400).json({
        error: 'Phiên xác thực đã hết hạn. Vui lòng bắt đầu lại từ đầu.'
      });
    }

    // Kiểm tra email khớp
    if (resetToken.email !== normalizedEmail) {
      return res.status(400).json({
        error: 'Email không khớp với phiên xác thực.'
      });
    }

    // Lấy user
    const user = await User.findById(resetToken.userId);
    if (!user) {
      return res.status(404).json({
        error: 'Người dùng không tồn tại.'
      });
    }

    // Hash mật khẩu mới
    const saltRounds = 10;
    const newPasswordHash = await bcrypt.hash(new_password, saltRounds);

    // Cập nhật mật khẩu trong database
    await User.updatePassword(resetToken.userId, newPasswordHash);

    // Đánh dấu OTP đã được sử dụng
    await PasswordReset.markAsUsed(resetToken.resetId);

    // Xóa session token
    delete req.session.password_reset_token;

    console.log('✅ Password reset successful for user:', normalizedEmail);

    return res.json({
      message: 'Đặt lại mật khẩu thành công! Bạn có thể đăng nhập với mật khẩu mới.'
    });
  } catch (error) {
    console.error('❌ Lỗi reset password:', error);
    return res.status(500).json({
      error: 'Có lỗi xảy ra. Vui lòng thử lại sau.'
    });
  }
});

module.exports = router;

