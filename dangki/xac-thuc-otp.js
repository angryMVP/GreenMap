// API Base URL
const API_BASE_URL = '/api';

// Lấy thông tin từ sessionStorage
const registrationData = JSON.parse(sessionStorage.getItem('registrationData') || '{}');

// Kiểm tra có dữ liệu không
if (!registrationData.email || !registrationData.password) {
    alert('Phiên đăng ký đã hết hạn. Vui lòng đăng ký lại.');
    window.location.href = 'dangki.html';
}

// Hiển thị email
document.getElementById('display-email').textContent = registrationData.email;

// OTP Timer
let timeLeft = 300; // 5 phút
let timerInterval;

function startTimer() {
    timerInterval = setInterval(() => {
        timeLeft--;
        
        const minutes = Math.floor(timeLeft / 60);
        const seconds = timeLeft % 60;
        const display = `${minutes}:${seconds.toString().padStart(2, '0')}`;
        
        document.getElementById('timer-countdown').textContent = display;
        
        if (timeLeft <= 60) {
            document.getElementById('otp-timer').classList.add('warning');
        }
        
        if (timeLeft <= 0) {
            clearInterval(timerInterval);
            showError('Mã OTP đã hết hạn. Vui lòng gửi lại mã mới.');
            disableOtpInputs();
        }
    }, 1000);
}

// OTP Input handling
const otpInputs = document.querySelectorAll('.otp-digit');

otpInputs.forEach((input, index) => {
    // Auto focus next input
    input.addEventListener('input', (e) => {
        const value = e.target.value;
        
        // Chỉ cho phép số
        if (!/^\d$/.test(value)) {
            e.target.value = '';
            return;
        }
        
        e.target.classList.add('filled');
        
        // Auto focus next
        if (value && index < otpInputs.length - 1) {
            otpInputs[index + 1].focus();
        }
        
        // Auto submit khi nhập đủ 6 số
        if (index === otpInputs.length - 1 && value) {
            setTimeout(() => {
                document.getElementById('otpForm').dispatchEvent(new Event('submit'));
            }, 300);
        }
    });
    
    // Handle backspace
    input.addEventListener('keydown', (e) => {
        if (e.key === 'Backspace' && !e.target.value && index > 0) {
            otpInputs[index - 1].focus();
            otpInputs[index - 1].value = '';
            otpInputs[index - 1].classList.remove('filled');
        }
    });
    
    // Handle paste
    input.addEventListener('paste', (e) => {
        e.preventDefault();
        const pastedData = e.clipboardData.getData('text').trim();
        
        if (/^\d{6}$/.test(pastedData)) {
            pastedData.split('').forEach((char, i) => {
                if (otpInputs[i]) {
                    otpInputs[i].value = char;
                    otpInputs[i].classList.add('filled');
                }
            });
            otpInputs[5].focus();
        }
    });
});

// Focus first input on load
otpInputs[0].focus();

// Get OTP value
function getOtpValue() {
    return Array.from(otpInputs).map(input => input.value).join('');
}

// Clear OTP
function clearOtp() {
    otpInputs.forEach(input => {
        input.value = '';
        input.classList.remove('filled', 'error');
    });
    otpInputs[0].focus();
}

// Disable OTP inputs
function disableOtpInputs() {
    otpInputs.forEach(input => {
        input.disabled = true;
    });
    document.getElementById('verify-btn').disabled = true;
}

// Show error
function showError(message) {
    const container = document.getElementById('form-messages');
    container.innerHTML = `<div class="form-message error">${message}</div>`;
    container.style.display = 'block';
    
    // Add error class to inputs
    otpInputs.forEach(input => input.classList.add('error'));
    
    setTimeout(() => {
        otpInputs.forEach(input => input.classList.remove('error'));
    }, 500);
}

// Show success
function showSuccess(message) {
    const container = document.getElementById('form-messages');
    container.innerHTML = `<div class="form-message success">${message}</div>`;
    container.style.display = 'block';
}

// Hide messages
function hideMessages() {
    document.getElementById('form-messages').style.display = 'none';
}

// Resend OTP
let resendCooldown = 0;
let resendInterval;

function startResendCooldown(seconds) {
    resendCooldown = seconds;
    const resendBtn = document.getElementById('resend-btn');
    resendBtn.disabled = true;
    
    resendInterval = setInterval(() => {
        resendCooldown--;
        resendBtn.textContent = `Gửi lại (${resendCooldown}s)`;
        
        if (resendCooldown <= 0) {
            clearInterval(resendInterval);
            resendBtn.disabled = false;
            resendBtn.textContent = 'Gửi lại';
        }
    }, 1000);
}

document.getElementById('resend-btn').addEventListener('click', async () => {
    hideMessages();
    
    try {
        const response = await fetch(`${API_BASE_URL}/send-otp`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({ email: registrationData.email })
        });
        
        const data = await response.json();
        
        if (response.ok) {
            showSuccess('Mã OTP mới đã được gửi tới email của bạn!');
            clearOtp();
            
            // Reset timer
            clearInterval(timerInterval);
            timeLeft = data.expires_in || 300;
            document.getElementById('otp-timer').classList.remove('warning');
            startTimer();
            
            // Start cooldown
            startResendCooldown(data.retry_after || 60);
        } else {
            showError(data.error || 'Không thể gửi lại OTP. Vui lòng thử lại!');
        }
    } catch (error) {
        console.error('Resend OTP error:', error);
        showError('Lỗi kết nối. Vui lòng kiểm tra internet và thử lại!');
    }
});

// Verify OTP and Register
document.getElementById('otpForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    hideMessages();
    
    const otpCode = getOtpValue();
    
    if (otpCode.length !== 6) {
        showError('Vui lòng nhập đủ 6 chữ số!');
        return;
    }
    
    const verifyBtn = document.getElementById('verify-btn');
    const originalText = verifyBtn.textContent;
    verifyBtn.disabled = true;
    verifyBtn.textContent = 'Đang xác thực...';
    
    try {
        console.log('📤 Gửi yêu cầu đăng ký với OTP:', {
            email: registrationData.email,
            otp_code: otpCode,
            captcha: registrationData.captcha || 'SKIP'
        });
        
        const response = await fetch(`${API_BASE_URL}/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({
                email_or_phone: registrationData.email,
                password: registrationData.password,
                password2: registrationData.password,
                captcha: registrationData.captcha || 'VERIFIED', // Đã verify ở trang trước
                otp_code: otpCode
            })
        });
        
        const data = await response.json();
        console.log('📥 Response từ server:', data);
        
        if (response.ok) {
            // Success!
            clearInterval(timerInterval);
            clearInterval(resendInterval);
            
            showSuccess('✅ Xác thực thành công! Đang chuyển hướng...');
            
            // Clear registration data
            sessionStorage.removeItem('registrationData');
            
            // Show success animation
            document.querySelector('.otp-container').innerHTML = `
                <div style="text-align: center; padding: 52px 0;">
                    <div class="success-icon">✅</div>
                    <h2 style="color: #48bb78; margin: 26px 0; font-size: 32px;">🎉 Đăng ký thành công!</h2>
                    <p style="color: #718096; font-size: 18px; line-height: 1.6;">
                        Chào mừng bạn đến với GreenMap!<br>
                        <strong style="color: #667eea;">Đang chuyển đến bản đồ...</strong>
                    </p>
                    <div style="margin-top: 30px;">
                        <div class="spinner" style="
                            width: 40px;
                            height: 40px;
                            border: 4px solid #e2e8f0;
                            border-top: 4px solid #667eea;
                            border-radius: 50%;
                            animation: spin 1s linear infinite;
                            margin: 0 auto;
                        "></div>
                    </div>
                    <style>
                        @keyframes spin {
                            0% { transform: rotate(0deg); }
                            100% { transform: rotate(360deg); }
                        }
                    </style>
                </div>
            `;
            
            // Redirect to map (trang chủ)
            console.log('🗺️  Chuyển đến trang chủ (Map) sau 2.5 giây...');
            setTimeout(() => {
                console.log('🗺️  Đang chuyển hướng...');
                window.location.href = '/trangchu/index.html';
            }, 2500);
        } else {
            // Hiển thị lỗi từ server
            const errorMsg = data.error || 'Mã OTP không đúng! Vui lòng thử lại!';
            console.error('❌ Lỗi xác thực OTP:', errorMsg);
            showError(errorMsg);
            clearOtp();
            verifyBtn.disabled = false;
            verifyBtn.textContent = originalText;
        }
    } catch (error) {
        console.error('Verify OTP error:', error);
        showError('Lỗi kết nối. Vui lòng kiểm tra internet và thử lại!');
        verifyBtn.disabled = false;
        verifyBtn.textContent = originalText;
    }
});

// Start timer on load
startTimer();

// OTP đã được gửi từ trang đăng ký rồi
// Chỉ cần start cooldown
if (sessionStorage.getItem('otpSent')) {
    console.log('ℹ️  OTP đã được gửi từ trang đăng ký');
    startResendCooldown(60); // Start cooldown 60s
} else {
    console.warn('⚠️  OTP chưa được gửi, tự động gửi ngay...');
    // Fallback: Gửi OTP nếu chưa có
    (async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/send-otp`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                credentials: 'include',
                body: JSON.stringify({ email: registrationData.email })
            });
            
            if (response.ok) {
                sessionStorage.setItem('otpSent', 'true');
                const data = await response.json();
                showSuccess('Mã OTP đã được gửi tới email của bạn!');
                startResendCooldown(data.retry_after || 60);
            } else {
                const data = await response.json();
                showError(data.error || 'Không thể gửi OTP!');
            }
        } catch (error) {
            console.error('Auto send OTP error:', error);
            showError('Lỗi kết nối. Vui lòng gửi lại OTP!');
        }
    })();
}

