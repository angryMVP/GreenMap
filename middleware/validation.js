const User = require('../models/User');

// Helper function to parse email_or_phone
function parseEmailOrPhone(value) {
  const trimmed = value.trim();
  if (trimmed.includes('@')) {
    return { email: trimmed, phone: null };
  } else {
    // Nếu là số điện thoại, tạo email tạm
    return { email: `${trimmed}@greenmap.local`, phone: trimmed };
  }
}

// Validate email format
function isValidEmail(email) {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

// Validate phone format (Vietnamese phone numbers)
function isValidPhone(phone) {
  const phoneRegex = /^(0|\+84)[0-9]{9,10}$/;
  return phoneRegex.test(phone.replace(/\s/g, ''));
}

// Register validation
async function validateRegister(req, res, next) {
  const { email_or_phone, password, password2, captcha, otp_code } = req.body;
  const errors = [];
  let isEmailRegistration = false;

  // Debug logging
  console.log('📝 Register validation - Request body:', {
    email_or_phone: email_or_phone ? email_or_phone.substring(0, 20) + '...' : 'missing',
    password: password ? '***' : 'missing',
    password2: password2 ? '***' : 'missing',
    captcha: captcha || 'missing',
    sessionCaptcha: req.session.captcha_code || 'missing'
  });

  // Validate email_or_phone
  let parsedResult = null;

  if (!email_or_phone || !email_or_phone.trim()) {
    errors.push('Vui lòng nhập email hoặc số điện thoại!');
  } else {
    parsedResult = parseEmailOrPhone(email_or_phone);
    isEmailRegistration = email_or_phone.includes('@');
    
    // Check if it's an email
    if (email_or_phone.includes('@')) {
      if (!isValidEmail(parsedResult.email)) {
        errors.push('Email không hợp lệ!');
      }
    } else {
      // Check if it's a valid phone
      if (!isValidPhone(parsedResult.phone)) {
        errors.push('Số điện thoại không hợp lệ!');
      }
    }

    // Check if email already exists (only if no other errors)
    if (parsedResult.email && errors.length === 0) {
      try {
        const exists = await User.emailExists(parsedResult.email);
        if (exists) {
          errors.push('Email đã tồn tại trong hệ thống!');
        }
      } catch (dbError) {
        console.error('⚠️  Database error checking email:', dbError);
        console.warn('⚠️  Skipping email check - continuing with registration');
        // Không chặn đăng ký nếu database lỗi
        // Backend sẽ kiểm tra lại khi tạo user
      }
    }
  }

  // Validate password
  if (!password) {
    errors.push('Vui lòng nhập mật khẩu!');
  } else if (password.length < 8) {
    errors.push('Mật khẩu phải có ít nhất 8 ký tự!');
  }

  // Validate password confirmation
  if (!password2) {
    errors.push('Vui lòng xác nhận mật khẩu!');
  } else if (password && password !== password2) {
    errors.push('Mật khẩu xác nhận không khớp!');
  }

  // Validate captcha - SKIP nếu đang xác thực OTP (đã verify captcha ở trang đăng ký)
  if (isEmailRegistration && otp_code && otp_code.trim()) {
    console.log('ℹ️  Bỏ qua kiểm tra captcha - đang xác thực OTP');
    // Đang ở trang OTP, đã verify captcha ở trang đăng ký rồi
  } else {
    // Kiểm tra captcha bình thường
    if (!captcha || !captcha.trim()) {
      errors.push('Vui lòng nhập mã captcha!');
    } else {
      const sessionCaptcha = req.session.captcha_code;
      if (!sessionCaptcha) {
        console.warn('⚠️  No captcha in session, generating new one');
        // Generate new captcha if missing
        const { setNewCaptcha } = require('../utils/captcha');
        setNewCaptcha(req.session);
        errors.push('Mã captcha đã hết hạn. Vui lòng làm mới và thử lại!');
      } else if (captcha.trim().toUpperCase() !== sessionCaptcha.toUpperCase()) {
        errors.push('Mã captcha không đúng!');
      }
    }
  }

  if (isEmailRegistration) {
    if (!otp_code || !otp_code.trim()) {
      errors.push('Vui lòng nhập mã OTP đã được gửi tới email!');
    }
  }

  if (errors.length > 0) {
    console.log('❌ Validation errors:', errors);
    return res.status(400).json({
      error: errors[0], // Return first error
      errors: errors
    });
  }

  // Attach parsed data to request
  req.parsedData = parsedResult || parseEmailOrPhone(email_or_phone);
  req.isEmailRegistration = isEmailRegistration;
  next();
}

// Login validation
async function validateLogin(req, res, next) {
  const { email_or_phone, email, password } = req.body;
  const errors = [];

  console.log('🔍 [Validation] Bắt đầu validate login:', {
    hasEmailOrPhone: !!(email_or_phone || email),
    hasPassword: !!password,
    passwordLength: password ? password.length : 0
  });

  // Support both email_or_phone (new) and email (backward compatibility)
  const identifier = email_or_phone || email;

  if (!identifier || !identifier.trim()) {
    console.log('❌ [Validation] Thiếu identifier');
    errors.push('Vui lòng nhập email hoặc số điện thoại!');
  } else {
    const trimmed = identifier.trim();
    // Check if it's an email or phone
    if (trimmed.includes('@')) {
      // It's an email
      if (!isValidEmail(trimmed)) {
        console.log('❌ [Validation] Email không hợp lệ:', trimmed);
        errors.push('Email không hợp lệ!');
      } else {
        console.log('✅ [Validation] Email hợp lệ');
      }
    } else {
      // It's a phone number
      if (!isValidPhone(trimmed)) {
        console.log('❌ [Validation] Số điện thoại không hợp lệ:', trimmed);
        errors.push('Số điện thoại không hợp lệ!');
      } else {
        console.log('✅ [Validation] Số điện thoại hợp lệ');
      }
    }
  }

  if (!password) {
    console.log('❌ [Validation] Thiếu password');
    errors.push('Vui lòng nhập mật khẩu!');
  } else {
    console.log('✅ [Validation] Có password');
  }

  if (errors.length > 0) {
    console.log('❌ [Validation] Có lỗi validation:', errors);
    return res.status(400).json({
      error: errors[0],
      errors: errors
    });
  }

  console.log('✅ [Validation] Validation thành công');

  // Attach parsed data to request (for backward compatibility, also set email)
  const parsed = parseEmailOrPhone(identifier);
  req.parsedData = parsed;
  req.body.email_or_phone = identifier; // Ensure it's set for the endpoint

  next();
}

module.exports = {
  validateRegister,
  validateLogin,
  parseEmailOrPhone,
};

