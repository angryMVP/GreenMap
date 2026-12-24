/**
 * OTP Service - Node.js wrapper cho Python OTP service
 * Gọi Python script để gửi OTP qua email
 */

const path = require('path');
const { spawn } = require('child_process');
const fs = require('fs');
const os = require('os');

// Cấu hình
const DEFAULT_TTL = parseInt(process.env.OTP_CODE_TTL || '300', 10);
const DEFAULT_CODE_LENGTH = parseInt(process.env.OTP_CODE_LENGTH || '6', 10);

// Tự động phát hiện Python binary dựa trên OS
// Windows thường dùng 'python', Linux/Mac dùng 'python3'
function getPythonBinary() {
  if (process.env.PYTHON_BIN) {
    return process.env.PYTHON_BIN;
  }
  
  const platform = os.platform();
  if (platform === 'win32') {
    return 'python'; // Windows thường dùng 'python'
  } else {
    return 'python3'; // Linux/Mac thường dùng 'python3'
  }
}

const PYTHON_BIN = getPythonBinary();
const PYTHON_TIMEOUT = parseInt(process.env.PYTHON_TIMEOUT || '30000', 10); // 30 seconds

const scriptPath = path.join(__dirname, '..', 'python_services', 'otp_service.py');

// Kiểm tra script tồn tại
if (!fs.existsSync(scriptPath)) {
  console.error('❌ CẢNH BÁO: Không tìm thấy script OTP Python tại:', scriptPath);
  console.error('   Vui lòng đảm bảo file python_services/otp_service.py tồn tại.');
}

/**
 * Kiểm tra xem có nên dùng chế độ console (mock) không
 * Chế độ này sẽ gọi Python với flag --console để log OTP ra console thay vì gửi email thật
 */
function shouldUseConsoleMode() {
  // Nếu có biến môi trường OTP_MOCK_MODE = true hoặc OTP_CONSOLE_MODE = true
  if (process.env.OTP_MOCK_MODE === 'true' || process.env.OTP_CONSOLE_MODE === 'true') {
    return true;
  }
  
  // Nếu thiếu cấu hình SMTP và đang ở development mode
  const smtpHost = process.env.SMTP_HOST;
  const smtpUser = process.env.SMTP_USER;
  const smtpPass = process.env.SMTP_PASS;
  
  if (process.env.NODE_ENV === 'development') {
    // Kiểm tra nếu SMTP chưa được cấu hình đúng (còn placeholder)
    if (!smtpHost || !smtpUser || !smtpPass || 
        smtpUser.includes('your-email') || smtpPass.includes('your-app-password') || 
        smtpPass.includes('your-password')) {
      return true; // Dùng console mode (vẫn gọi Python)
    }
  }
  
  return false;
}

/**
 * Gửi OTP qua email sử dụng Python service
 * LUÔN dùng Python để xử lý, không chuyển sang Node.js
 * 
 * @param {string} email - Email người nhận
 * @param {Object} options - Tùy chọn
 * @param {number} options.codeLength - Độ dài mã OTP (4-10)
 * @param {string} options.code - Mã OTP tùy chỉnh (dùng cho testing)
 * @param {number} options.ttl - Thời gian hiệu lực (giây)
 * @returns {Promise<Object>} - { code, expiresIn, email, timestamp }
 */
function sendOtpEmail(email, options = {}) {
  return new Promise((resolve, reject) => {
    // Validate email
    if (!email || typeof email !== 'string' || !email.includes('@')) {
      return reject(new Error('Email không hợp lệ'));
    }

    // Kiểm tra có nên dùng console mode không (vẫn gọi Python, nhưng Python sẽ log ra console)
    const useConsoleMode = shouldUseConsoleMode();
    
    // Chuẩn bị arguments cho Python script
    const args = ['--email', email];
    
    if (options.codeLength) {
      args.push('--code-length', String(options.codeLength));
    } else {
      args.push('--code-length', String(DEFAULT_CODE_LENGTH));
    }
    
    if (options.code) {
      args.push('--code', String(options.code));
    }
    
    if (options.ttl) {
      args.push('--ttl', String(options.ttl));
    } else {
      args.push('--ttl', String(DEFAULT_TTL));
    }
    
    // Thêm flag --console nếu cần (Python sẽ log OTP ra console thay vì gửi email)
    if (useConsoleMode) {
      args.push('--console');
    }

    console.log('🐍 Gọi Python OTP service:', PYTHON_BIN, scriptPath);
    console.log('   Email:', email);
    console.log('   TTL:', options.ttl || DEFAULT_TTL, 'giây');
    if (useConsoleMode) {
      console.log('   Mode: CONSOLE (Python sẽ log OTP ra console, không gửi email)');
    } else {
      console.log('   Mode: EMAIL (Python sẽ gửi email thật qua SMTP)');
    }

    // Spawn Python process
    const child = spawn(PYTHON_BIN, [scriptPath, ...args], {
      env: process.env,
      timeout: PYTHON_TIMEOUT,
    });

    let stdout = '';
    let stderr = '';
    let timeoutHandle;

    // Timeout handler
    timeoutHandle = setTimeout(() => {
      child.kill('SIGTERM');
      reject(new Error(`Timeout: Python script không phản hồi sau ${PYTHON_TIMEOUT}ms`));
    }, PYTHON_TIMEOUT);

    // Collect stdout
    child.stdout.on('data', (data) => {
      stdout += data.toString();
    });

    // Collect stderr
    child.stderr.on('data', (data) => {
      stderr += data.toString();
    });

    // Handle process errors
    child.on('error', (error) => {
      clearTimeout(timeoutHandle);
      console.error('❌ Lỗi khởi chạy Python:', error.message);
      
      if (error.code === 'ENOENT' || error.code === 'ENOENT') {
        const platform = os.platform();
        let installGuide = '';
        
        if (platform === 'win32') {
          installGuide = 'Vui lòng cài đặt Python từ https://www.python.org/downloads/ hoặc thiết lập biến môi trường PYTHON_BIN=python';
        } else {
          installGuide = 'Vui lòng cài đặt Python3: sudo apt-get install python3 (Ubuntu/Debian) hoặc brew install python3 (Mac)';
        }
        
        reject(new Error(
          `Không tìm thấy Python: ${PYTHON_BIN}. ${installGuide}`
        ));
      } else {
        reject(new Error(`Không thể khởi chạy Python: ${error.message}`));
      }
    });

    // Handle process exit
    child.on('close', (code) => {
      clearTimeout(timeoutHandle);
      
      const output = stdout.trim();
      const errorOutput = stderr.trim();

      // Log stderr nếu có (warnings, debug info)
      if (errorOutput) {
        console.warn('⚠️  Python stderr:', errorOutput);
      }

      // Xử lý lỗi (exit code != 0)
      if (code !== 0) {
        console.error('❌ Python script lỗi (exit code:', code + ')');
        console.error('   Output:', output);
        console.error('   Error output:', errorOutput);
        
        let errorMessage = `Script OTP lỗi (mã ${code})`;
        
        // Kiểm tra nếu là lỗi Python không tìm thấy
        if (code === 9009 || code === 2 || errorOutput.includes('Python was not found') || errorOutput.includes('python: command not found')) {
          const platform = os.platform();
          if (platform === 'win32') {
            errorMessage = `Python không được tìm thấy. Vui lòng cài đặt Python từ https://www.python.org/downloads/ và đảm bảo Python được thêm vào PATH. Hoặc thiết lập biến môi trường PYTHON_BIN=python`;
          } else {
            errorMessage = `Python3 không được tìm thấy. Vui lòng cài đặt Python3 hoặc thiết lập biến môi trường PYTHON_BIN=python3`;
          }
          return reject(new Error(errorMessage));
        }
        
        // Try parse JSON error từ output hoặc errorOutput
        // Python script có thể in JSON error vào stdout hoặc stderr
        let parsedError = null;
        try {
          if (output) {
            parsedError = JSON.parse(output);
          }
        } catch (parseError1) {
          try {
            if (errorOutput) {
              parsedError = JSON.parse(errorOutput);
            }
          } catch (parseError2) {
            // Không parse được JSON, dùng raw output
          }
        }
        
        if (parsedError && parsedError.error) {
          errorMessage = parsedError.error;
        } else if (output) {
          // Nếu output có vẻ là text error message
          errorMessage = output.trim();
        } else if (errorOutput) {
          errorMessage = errorOutput.trim();
        }
        
        return reject(new Error(errorMessage));
      }

      // Parse kết quả (có thể là success hoặc error)
      try {
        const result = JSON.parse(output);
        
        // Nếu Python script trả về error (nhưng exit code = 0)
        if (result.status === 'error') {
          console.error('❌ Python script báo lỗi:', result.error);
          return reject(new Error(result.error || 'Script OTP báo lỗi'));
        }
        
        // Validate result thành công
        if (result.status !== 'success') {
          return reject(new Error(result.error || 'Script OTP không trả về status success'));
        }
        
        if (!result.code) {
          return reject(new Error('Script OTP không trả về mã OTP'));
        }

        console.log('✅ Gửi OTP thành công tới:', email);
        console.log('   Mã OTP:', result.code);
        console.log('   Hết hạn sau:', result.expires_in, 'giây');

        // Trả về kết quả
        resolve({
          code: result.code,
          expiresIn: result.expires_in || DEFAULT_TTL,
          email: result.email || email,
          timestamp: result.timestamp || new Date().toISOString(),
        });
        
      } catch (parseError) {
        console.error('❌ Không thể parse JSON từ Python:', parseError.message);
        console.error('   Output:', output);
        console.error('   Error output:', errorOutput);
        reject(new Error(`Không thể đọc kết quả OTP: ${parseError.message}`));
      }
    });
  });
}

/**
 * Kiểm tra Python service có sẵn sàng không
 * 
 * @returns {Promise<boolean>}
 */
async function checkPythonService() {
  return new Promise((resolve) => {
    const child = spawn(PYTHON_BIN, ['--version']);
    
    child.on('error', () => {
      resolve(false);
    });
    
    child.on('close', (code) => {
      resolve(code === 0);
    });
    
    setTimeout(() => {
      child.kill();
      resolve(false);
    }, 5000);
  });
}

module.exports = {
  sendOtpEmail,
  checkPythonService,
};
