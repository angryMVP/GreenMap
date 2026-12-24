/**
 * Script tương tác để cấu hình SMTP
 * Chạy: node setup_smtp.js
 */

require('dotenv').config();
const readline = require('readline');
const fs = require('fs');
const path = require('path');

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

function question(query) {
  return new Promise(resolve => rl.question(query, resolve));
}

function updateEnvFile(key, value) {
  const envPath = path.join(__dirname, '.env');
  let envContent = '';
  
  if (fs.existsSync(envPath)) {
    envContent = fs.readFileSync(envPath, 'utf8');
  }
  
  // Tìm và thay thế hoặc thêm mới
  const lines = envContent.split('\n');
  let found = false;
  
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].startsWith(key + '=')) {
      lines[i] = `${key}=${value}`;
      found = true;
      break;
    }
  }
  
  if (!found) {
    lines.push(`${key}=${value}`);
  }
  
  fs.writeFileSync(envPath, lines.join('\n'), 'utf8');
  console.log(`✅ Đã cập nhật ${key}`);
}

async function main() {
  console.log('\n' + '='.repeat(60));
  console.log('🔧 CẤU HÌNH SMTP CHO GREENMAP');
  console.log('='.repeat(60));
  console.log('');
  
  // Hiển thị cấu hình hiện tại
  console.log('📋 Cấu hình hiện tại:');
  console.log('   SMTP_HOST:', process.env.SMTP_HOST || '❌ Chưa cấu hình');
  console.log('   SMTP_PORT:', process.env.SMTP_PORT || '587');
  console.log('   SMTP_USER:', process.env.SMTP_USER || '❌ Chưa cấu hình');
  console.log('   SMTP_PASS:', process.env.SMTP_PASS ? '***' + process.env.SMTP_PASS.slice(-4) : '❌ Chưa cấu hình');
  console.log('');
  
  // Hỏi email provider
  console.log('📧 Chọn email provider của bạn:');
  console.log('   1. Gmail (gmail.com)');
  console.log('   2. Outlook/Hotmail (outlook.com, hotmail.com)');
  console.log('   3. Yahoo (yahoo.com)');
  console.log('   4. Khác (tự cấu hình)');
  console.log('   0. Bỏ qua (chỉ xem hướng dẫn)');
  console.log('');
  
  const providerChoice = await question('Nhập lựa chọn (1-4, 0): ');
  console.log('');
  
  let smtpHost = process.env.SMTP_HOST || 'smtp.gmail.com';
  let smtpPort = process.env.SMTP_PORT || '587';
  let smtpUser = process.env.SMTP_USER || '';
  let smtpPass = process.env.SMTP_PASS || '';
  let useTls = process.env.SMTP_USE_TLS || 'true';
  
  if (providerChoice === '1') {
    // Gmail
    smtpHost = 'smtp.gmail.com';
    smtpPort = '587';
    useTls = 'true';
    
    console.log('📧 Cấu hình Gmail:');
    console.log('');
    console.log('⚠️  QUAN TRỌNG: Với Gmail, bạn CẦN sử dụng App Password!');
    console.log('');
    console.log('📝 Các bước tạo App Password:');
    console.log('   1. Vào: https://myaccount.google.com/security');
    console.log('   2. Bật "2-Step Verification" (nếu chưa bật)');
    console.log('   3. Vào: https://myaccount.google.com/apppasswords');
    console.log('   4. Chọn "Mail" → "Other (Custom name)"');
    console.log('   5. Nhập tên: "GreenMap OTP"');
    console.log('   6. Nhấn "Generate"');
    console.log('   7. Copy mật khẩu 16 ký tự (bỏ khoảng trắng)');
    console.log('');
    
    smtpUser = await question('Nhập email Gmail của bạn: ');
    console.log('');
    console.log('📝 Nhập App Password (16 ký tự, không có khoảng trắng):');
    smtpPass = await question('App Password: ');
    
  } else if (providerChoice === '2') {
    // Outlook/Hotmail
    smtpHost = 'smtp-mail.outlook.com';
    smtpPort = '587';
    useTls = 'true';
    
    console.log('📧 Cấu hình Outlook/Hotmail:');
    console.log('');
    console.log('💡 Lưu ý:');
    console.log('   - Nếu chưa bật 2FA: Dùng mật khẩu thường');
    console.log('   - Nếu đã bật 2FA: Cần tạo App Password');
    console.log('   - Link tạo App Password: https://account.microsoft.com/security');
    console.log('');
    
    smtpUser = await question('Nhập email Outlook/Hotmail của bạn: ');
    smtpPass = await question('Nhập mật khẩu hoặc App Password: ');
    
  } else if (providerChoice === '3') {
    // Yahoo
    smtpHost = 'smtp.mail.yahoo.com';
    smtpPort = '587';
    useTls = 'true';
    
    console.log('📧 Cấu hình Yahoo:');
    console.log('');
    console.log('⚠️  Yahoo yêu cầu App Password!');
    console.log('   Link tạo App Password: https://login.yahoo.com/account/security');
    console.log('');
    
    smtpUser = await question('Nhập email Yahoo của bạn: ');
    smtpPass = await question('Nhập App Password: ');
    
  } else if (providerChoice === '4') {
    // Khác
    console.log('📧 Cấu hình SMTP tùy chỉnh:');
    smtpHost = await question('SMTP Host (ví dụ: smtp.example.com): ') || smtpHost;
    smtpPort = await question('SMTP Port (mặc định 587): ') || smtpPort;
    smtpUser = await question('SMTP Username (email): ');
    smtpPass = await question('SMTP Password: ');
    const tlsChoice = await question('Sử dụng TLS? (y/n, mặc định y): ');
    useTls = (tlsChoice.toLowerCase() !== 'n') ? 'true' : 'false';
    
  } else if (providerChoice === '0') {
    // Chỉ xem hướng dẫn
    console.log('📖 Hướng dẫn chi tiết có trong file: HUONG_DAN_KHAC_PHUC_LOI_SMTP.md');
    console.log('');
    console.log('💡 Hoặc chạy: node check_smtp_config.js để kiểm tra cấu hình');
    rl.close();
    return;
  } else {
    console.log('❌ Lựa chọn không hợp lệ!');
    rl.close();
    return;
  }
  
  // Xác nhận
  console.log('');
  console.log('📋 Xác nhận cấu hình:');
  console.log('   SMTP_HOST:', smtpHost);
  console.log('   SMTP_PORT:', smtpPort);
  console.log('   SMTP_USER:', smtpUser);
  console.log('   SMTP_PASS:', smtpPass ? '***' + smtpPass.slice(-4) : '(trống)');
  console.log('   SMTP_USE_TLS:', useTls);
  console.log('');
  
  const confirm = await question('Bạn có muốn lưu cấu hình này? (y/n): ');
  
  if (confirm.toLowerCase() === 'y') {
    updateEnvFile('SMTP_HOST', smtpHost);
    updateEnvFile('SMTP_PORT', smtpPort);
    updateEnvFile('SMTP_USER', smtpUser);
    updateEnvFile('SMTP_PASS', smtpPass);
    updateEnvFile('SMTP_USE_TLS', useTls);
    updateEnvFile('OTP_SENDER_EMAIL', smtpUser);
    
    console.log('');
    console.log('✅ Đã cập nhật file .env thành công!');
    console.log('');
    console.log('🔄 Bước tiếp theo:');
    console.log('   1. Khởi động lại server (Ctrl+C rồi chạy lại npm start)');
    console.log('   2. Test gửi OTP: node check_smtp_config.js');
    console.log('   3. Hoặc test trực tiếp trên website');
  } else {
    console.log('❌ Đã hủy. Cấu hình không được lưu.');
  }
  
  rl.close();
}

main().catch(console.error);

