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

// Set custom validation messages (tiếng Việt)
document.addEventListener('DOMContentLoaded', function() {
    const emailField = document.getElementById('email');
    
    if (emailField) {
        emailField.addEventListener('invalid', function(e) {
            e.preventDefault();
            if (this.value === '') {
                this.setCustomValidity('Vui lòng nhập email của bạn');
            } else if (!this.validity.valid) {
                this.setCustomValidity('Email không hợp lệ');
            }
        });
        
        emailField.addEventListener('input', function() {
            this.setCustomValidity('');
        });
    }
});

// Forgot password form handler
document.getElementById('forgotPasswordForm').addEventListener('submit', async function(e) {
    const form = this;
    
    // Kiểm tra validation trước
    if (!form.checkValidity()) {
        // Để trình duyệt hiển thị validation message
        return;
    }
    
    e.preventDefault();
    
    const email = document.getElementById('email').value.trim();
    const submitButton = document.querySelector('.btn-login');
    const originalText = submitButton.textContent;
    
    // Clear previous messages
    hideMessage();
    
    // Basic validation
    if (!email) {
        showMessage('Vui lòng nhập email của bạn!', 'error');
        return;
    }

    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
        showMessage('Email không hợp lệ!', 'error');
        return;
    }
    
    // Disable button và hiển thị loading
    submitButton.disabled = true;
    submitButton.textContent = 'Đang gửi...';
    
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
            // Lưu email vào sessionStorage để dùng ở trang verify OTP
            sessionStorage.setItem('resetPasswordEmail', email);
            sessionStorage.setItem('otpExpiresIn', data.expires_in || 300);
            
            showMessage(data.message || 'Mã OTP đã được gửi tới email của bạn. Vui lòng kiểm tra hộp thư.', 'success');
            
            // Chuyển đến trang verify OTP sau 2 giây
            setTimeout(() => {
                window.location.href = 'verify-otp.html';
            }, 2000);
        } else {
            // Hiển thị thông báo (không tiết lộ email có tồn tại hay không)
            showMessage(data.error || data.message || 'Có lỗi xảy ra. Vui lòng thử lại sau.', 'error');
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

// Clear message when user starts typing
document.getElementById('email')?.addEventListener('input', hideMessage);
