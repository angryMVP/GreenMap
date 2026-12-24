/**
 * Script kiểm tra cấu hình SMTP
 * Chạy: node check_smtp_config.js
 */

require('dotenv').config();
const { spawn } = require('child_process');
const os = require('os');

console.log('🔍 Kiểm tra cấu hình SMTP...\n');

// Kiểm tra các biến môi trường
const smtpHost = process.env.SMTP_HOST;
const smtpPort = process.env.SMTP_PORT || '587';
const smtpUser = process.env.SMTP_USER;
const smtpPass = process.env.SMTP_PASS;
const smtpUseTls = process.env.SMTP_USE_TLS || 'true';

console.log('📋 Cấu hình hiện tại:');
console.log('   SMTP_HOST:', smtpHost || '❌ CHƯA CẤU HÌNH');
console.log('   SMTP_PORT:', smtpPort);
console.log('   SMTP_USER:', smtpUser ? (smtpUser.includes('your-email') ? '❌ CHƯA CẤU HÌNH (đang dùng placeholder)' : smtpUser) : '❌ CHƯA CẤU HÌNH');
console.log('   SMTP_PASS:', smtpPass ? (smtpPass.includes('your-app-password') || smtpPass.includes('your-password') ? '❌ CHƯA CẤU HÌNH (đang dùng placeholder)' : '✅ ĐÃ CẤU HÌNH (' + smtpPass.length + ' ký tự)') : '❌ CHƯA CẤU HÌNH');
console.log('   SMTP_USE_TLS:', smtpUseTls);
console.log('');

// Kiểm tra từng trường
const errors = [];
const warnings = [];

if (!smtpHost) {
  errors.push('❌ SMTP_HOST chưa được cấu hình');
} else if (smtpHost.includes('your-') || smtpHost.includes('example')) {
  errors.push('❌ SMTP_HOST đang dùng giá trị placeholder, cần thay bằng giá trị thật');
}

if (!smtpUser) {
  errors.push('❌ SMTP_USER chưa được cấu hình');
} else if (smtpUser.includes('your-email') || smtpUser.includes('example')) {
  errors.push('❌ SMTP_USER đang dùng giá trị placeholder, cần thay bằng email thật');
}

if (!smtpPass) {
  errors.push('❌ SMTP_PASS chưa được cấu hình');
} else if (smtpPass.includes('your-app-password') || smtpPass.includes('your-password') || smtpPass.includes('example')) {
  errors.push('❌ SMTP_PASS đang dùng giá trị placeholder, cần thay bằng App Password hoặc mật khẩu thật');
} else {
  // Kiểm tra độ dài mật khẩu
  if (smtpPass.length < 8) {
    warnings.push('⚠️  SMTP_PASS quá ngắn (dưới 8 ký tự), có thể không đúng');
  }
  
  // Kiểm tra nếu là Gmail
  if (smtpUser && smtpUser.includes('@gmail.com')) {
    if (smtpPass.length !== 16 && smtpPass.length !== 20) {
      warnings.push('⚠️  Với Gmail, App Password thường có 16 ký tự. Mật khẩu hiện tại có ' + smtpPass.length + ' ký tự.');
    }
    if (smtpPass.includes(' ')) {
      warnings.push('⚠️  SMTP_PASS có chứa khoảng trắng. App Password Gmail không nên có khoảng trắng.');
    }
  }
}

// Hiển thị kết quả
if (errors.length > 0) {
  console.log('❌ CÁC LỖI CẦN SỬA:');
  errors.forEach(err => console.log('   ' + err));
  console.log('');
}

if (warnings.length > 0) {
  console.log('⚠️  CẢNH BÁO:');
  warnings.forEach(warn => console.log('   ' + warn));
  console.log('');
}

if (errors.length === 0 && warnings.length === 0) {
  console.log('✅ Cấu hình SMTP có vẻ đúng!');
  console.log('');
  console.log('🧪 Bạn có muốn test gửi email không?');
  console.log('   Chạy lệnh sau để test:');
  console.log('   python python_services\\otp_service.py --email your-test-email@example.com');
  console.log('');
  console.log('💡 Hoặc test trực tiếp trên website của bạn');
  console.log('');
} else {
  console.log('💡 TIP: Chạy "node setup_smtp.js" để cấu hình SMTP tự động');
  console.log('');
  console.log('📖 HƯỚNG DẪN KHẮC PHỤC:');
  console.log('');
  
  if (smtpUser && smtpUser.includes('@gmail.com')) {
    console.log('📧 Bạn đang dùng Gmail. Cần làm:');
    console.log('   1. Vào: https://myaccount.google.com/apppasswords');
    console.log('   2. Tạo App Password mới (chọn "Mail" và "Other")');
    console.log('   3. Copy mật khẩu 16 ký tự (bỏ khoảng trắng)');
    console.log('   4. Cập nhật SMTP_PASS trong file .env');
    console.log('');
    console.log('   ⚠️  Lưu ý: Cần bật 2-Step Verification trước khi tạo App Password');
    console.log('   Link: https://myaccount.google.com/security');
  } else if (smtpUser && (smtpUser.includes('@outlook.com') || smtpUser.includes('@hotmail.com'))) {
    console.log('📧 Bạn đang dùng Outlook/Hotmail. Cần làm:');
    console.log('   1. Vào: https://account.microsoft.com/security');
    console.log('   2. Tạo App Password (nếu đã bật 2FA)');
    console.log('   3. Hoặc dùng mật khẩu thường (nếu chưa bật 2FA)');
    console.log('   4. Cập nhật SMTP_PASS trong file .env');
  } else if (smtpUser && smtpUser.includes('@yahoo.com')) {
    console.log('📧 Bạn đang dùng Yahoo. Cần làm:');
    console.log('   1. Vào: https://login.yahoo.com/account/security');
    console.log('   2. Tạo App Password');
    console.log('   3. Cập nhật SMTP_PASS trong file .env');
  } else {
    console.log('📧 Cần cấu hình SMTP:');
    console.log('   1. Xác định email provider bạn đang dùng');
    console.log('   2. Lấy thông tin SMTP từ email provider');
    console.log('   3. Cập nhật file .env với thông tin đúng');
  }
  
  console.log('');
  console.log('📄 Xem hướng dẫn chi tiết trong file: HUONG_DAN_KHAC_PHUC_LOI_SMTP.md');
  console.log('');
}

// Kiểm tra Python
console.log('🐍 Kiểm tra Python:');
const platform = os.platform();
const pythonBin = platform === 'win32' ? 'python' : 'python3';

const pythonCheck = spawn(pythonBin, ['--version']);
pythonCheck.on('close', (code) => {
  if (code === 0) {
    console.log('   ✅ Python đã được cài đặt');
  } else {
    console.log('   ❌ Python chưa được cài đặt hoặc chưa có trong PATH');
    console.log('   📥 Tải Python tại: https://www.python.org/downloads/');
  }
  console.log('');
});

pythonCheck.on('error', () => {
  console.log('   ❌ Python chưa được cài đặt hoặc chưa có trong PATH');
  console.log('   📥 Tải Python tại: https://www.python.org/downloads/');
  console.log('');
});

