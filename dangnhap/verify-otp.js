// API Base URL
const API_BASE_URL = '/api';

// Function to show message
function showMessage(message, type = 'error') {
    const messageContainer = document.getElementById('form-messages');
    if (messageContainer) {
        messageContainer.innerHTML = `<div class="form-message ${type}">${message}</div>`;
        messageContainer.style.display = 'block';
    }
}

// Function to hide message
function hideMessage() {
    const messageContainer = document.getElementById('form-messages');
    if (messageContainer) {
        messageContainer.style.display = 'none';
        messageContainer.innerHTML = '';
    }
}

// Get email from sessionStorage
const email = sessionStorage.getItem('resetPasswordEmail');
const expiresIn = parseInt(sessionStorage.getItem('otpExpiresIn') || '300', 10);

if (!email) {
    // Nếu không có email, quay lại trang forgot-password
    window.location.href = 'forgot-password.html';
}

// Display email
document.getElementById('otpEmail').textContent = email;

// Countdown timer
let timeLeft = expiresIn; // seconds
const countdownElement = document.getElementById('countdown');
const timerTextElement = document.getElementById('timerText');
const btnResend = document.getElementById('btnResend');

function updateCountdown() {
    const minutes = Math.floor(timeLeft / 60);
    const seconds = timeLeft % 60;
    countdownElement.textContent = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
    
    if (timeLeft <= 0) {
        countdownElement.textContent = '00:00';
        timerTextElement.textContent = 'Mã OTP đã hết hạn. ';
        btnResend.disabled = false;
        btnResend.textContent = 'Gửi lại mã OTP';
        clearInterval(countdownInterval);
    } else {
        timeLeft--;
    }
}

// Start countdown
const countdownInterval = setInterval(updateCountdown, 1000);
updateCountdown(); // Initial call

// Resend OTP handler
btnResend.addEventListener('click', async function() {
    if (btnResend.disabled) return;
    
    btnResend.disabled = true;
    btnResend.textContent = 'Đang gửi...';
    hideMessage();
    
    try {
        const response = await fetch(`${API_BASE_URL}/forgot-password`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            credentials: 'include',
            body: JSON.stringify({
                email: email
            })
        });
        
        const data = await response.json();
        
        if (response.ok) {
            // Reset countdown
            timeLeft = data.expires_in || 300;
            sessionStorage.setItem('otpExpiresIn', timeLeft);
            timerTextElement.textContent = 'Mã OTP còn hiệu lực trong: ';
            countdownElement.textContent = `${String(Math.floor(timeLeft / 60)).padStart(2, '0')}:${String(timeLeft % 60).padStart(2, '0')}`;
            
            // Restart countdown
            clearInterval(countdownInterval);
            const newInterval = setInterval(updateCountdown, 1000);
            countdownInterval = newInterval;
            
            showMessage('Mã OTP mới đã được gửi tới email của bạn.', 'success');
            btnResend.disabled = true;
            btnResend.textContent = 'Đã gửi lại';
            
            setTimeout(() => {
                btnResend.disabled = true;
                btnResend.textContent = 'Gửi lại mã OTP';
            }, 60000); // Enable after 60 seconds
        } else {
            showMessage(data.error || data.message || 'Không thể gửi lại mã OTP. Vui lòng thử lại sau.', 'error');
            btnResend.disabled = false;
            btnResend.textContent = 'Gửi lại mã OTP';
        }
    } catch (error) {
        console.error('Network error:', error);
        showMessage('Lỗi kết nối đến server. Vui lòng kiểm tra lại!', 'error');
        btnResend.disabled = false;
        btnResend.textContent = 'Gửi lại mã OTP';
    }
});

// Verify OTP form handler
document.getElementById('verifyOtpForm').addEventListener('submit', async function(e) {
    e.preventDefault();
    
    const otpCode = document.getElementById('otpCode').value.trim();
    const submitButton = document.querySelector('.btn-login');
    const originalText = submitButton.textContent;
    
    // Clear previous messages
    hideMessage();
    
    // Basic validation
    if (!otpCode) {
        showMessage('Vui lòng nhập mã OTP!', 'error');
        return;
    }

    if (otpCode.length !== 6 || !/^\d{6}$/.test(otpCode)) {
        showMessage('Mã OTP phải có 6 chữ số!', 'error');
        return;
    }
    
    // Disable button và hiển thị loading
    submitButton.disabled = true;
    submitButton.textContent = 'Đang xác nhận...';
    
    try {
        const response = await fetch(`${API_BASE_URL}/verify-otp-reset`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            credentials: 'include',
            body: JSON.stringify({
                email: email,
                otp_code: otpCode
            })
        });
        
        const data = await response.json();
        
        if (response.ok) {
            showMessage(data.message || 'Xác thực OTP thành công!', 'success');
            
            // Chuyển đến trang reset password sau 1 giây
            setTimeout(() => {
                window.location.href = 'reset-password.html';
            }, 1000);
        } else {
            showMessage(data.error || data.message || 'Mã OTP không đúng hoặc đã hết hạn.', 'error');
        }
    } catch (error) {
        console.error('Network error:', error);
        showMessage('Lỗi kết nối đến server. Vui lòng kiểm tra lại!', 'error');
    } finally {
        // Khôi phục button
        submitButton.disabled = false;
        submitButton.textContent = originalText;
    }
});

// Auto-focus và chỉ cho phép nhập số
document.getElementById('otpCode').addEventListener('input', function(e) {
    // Chỉ cho phép số
    e.target.value = e.target.value.replace(/\D/g, '');
    hideMessage();
});

// Clear message when user starts typing
document.getElementById('otpCode')?.addEventListener('input', hideMessage);

