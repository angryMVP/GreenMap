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

if (!email) {
    // Nếu không có email, quay lại trang forgot-password
    window.location.href = 'forgot-password.html';
}

// Password validation
function validatePassword(password) {
    const requirements = {
        length: password.length >= 8 && password.length <= 16,
        uppercase: /[A-Z]/.test(password),
        lowercase: /[a-z]/.test(password),
        number: /\d/.test(password),
        special: /[@$!%*?&]/.test(password)
    };
    
    return {
        valid: Object.values(requirements).every(v => v === true),
        requirements: requirements
    };
}

// Update requirements UI
function updateRequirementsUI(password) {
    const validation = validatePassword(password);
    
    const reqElements = {
        length: document.getElementById('req-length'),
        uppercase: document.getElementById('req-uppercase'),
        lowercase: document.getElementById('req-lowercase'),
        number: document.getElementById('req-number'),
        special: document.getElementById('req-special')
    };
    
    if (reqElements.length) {
        reqElements.length.classList.toggle('valid', validation.requirements.length);
    }
    if (reqElements.uppercase) {
        reqElements.uppercase.classList.toggle('valid', validation.requirements.uppercase);
    }
    if (reqElements.lowercase) {
        reqElements.lowercase.classList.toggle('valid', validation.requirements.lowercase);
    }
    if (reqElements.number) {
        reqElements.number.classList.toggle('valid', validation.requirements.number);
    }
    if (reqElements.special) {
        reqElements.special.classList.toggle('valid', validation.requirements.special);
    }
}

// Toggle password visibility
function setupTogglePassword(inputId, toggleId) {
    const input = document.getElementById(inputId);
    const toggle = document.getElementById(toggleId);
    
    if (toggle) {
        toggle.addEventListener('click', function() {
            const type = input.getAttribute('type') === 'password' ? 'text' : 'password';
            input.setAttribute('type', type);
            toggle.querySelector('svg').style.opacity = type === 'password' ? '1' : '0.5';
        });
    }
}

// Setup toggle password buttons
setupTogglePassword('newPassword', 'toggleNewPassword');
setupTogglePassword('confirmPassword', 'toggleConfirmPassword');

// Real-time password validation
document.getElementById('newPassword').addEventListener('input', function(e) {
    updateRequirementsUI(e.target.value);
    hideMessage();
});

document.getElementById('confirmPassword').addEventListener('input', function(e) {
    const newPassword = document.getElementById('newPassword').value;
    if (e.target.value && e.target.value !== newPassword) {
        e.target.setCustomValidity('Mật khẩu không khớp');
    } else {
        e.target.setCustomValidity('');
    }
    hideMessage();
});

// Set custom validation messages (tiếng Việt)
document.addEventListener('DOMContentLoaded', function() {
    const newPasswordField = document.getElementById('newPassword');
    const confirmPasswordField = document.getElementById('confirmPassword');
    
    if (newPasswordField) {
        newPasswordField.addEventListener('invalid', function(e) {
            e.preventDefault();
            this.setCustomValidity('Vui lòng nhập mật khẩu mới');
        });
        
        newPasswordField.addEventListener('input', function() {
            this.setCustomValidity('');
        });
    }
    
    if (confirmPasswordField) {
        confirmPasswordField.addEventListener('invalid', function(e) {
            e.preventDefault();
            this.setCustomValidity('Vui lòng nhập lại mật khẩu');
        });
        
        confirmPasswordField.addEventListener('input', function() {
            this.setCustomValidity('');
        });
    }
});

// Reset password form handler
document.getElementById('resetPasswordForm').addEventListener('submit', async function(e) {
    const form = this;
    
    // Kiểm tra validation trước
    if (!form.checkValidity()) {
        // Để trình duyệt hiển thị validation message
        return;
    }
    
    e.preventDefault();
    
    const newPassword = document.getElementById('newPassword').value;
    const confirmPassword = document.getElementById('confirmPassword').value;
    const submitButton = document.querySelector('.btn-login');
    const originalText = submitButton.textContent;
    
    // Clear previous messages
    hideMessage();
    
    // Basic validation
    if (!newPassword || !confirmPassword) {
        showMessage('Vui lòng nhập đầy đủ mật khẩu mới và xác nhận mật khẩu!', 'error');
        return;
    }

    if (newPassword !== confirmPassword) {
        showMessage('Mật khẩu mới và xác nhận mật khẩu không khớp!', 'error');
        return;
    }

    // Validate password strength
    const validation = validatePassword(newPassword);
    if (!validation.valid) {
        showMessage('Mật khẩu không đáp ứng yêu cầu. Vui lòng kiểm tra lại!', 'error');
        return;
    }
    
    // Disable button và hiển thị loading
    submitButton.disabled = true;
    submitButton.textContent = 'Đang xử lý...';
    
    try {
        const response = await fetch(`${API_BASE_URL}/reset-password`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            credentials: 'include',
            body: JSON.stringify({
                email: email,
                new_password: newPassword,
                confirm_password: confirmPassword
            })
        });
        
        const data = await response.json();
        
        if (response.ok) {
            showMessage(data.message || 'Đặt lại mật khẩu thành công!', 'success');
            
            // Xóa sessionStorage
            sessionStorage.removeItem('resetPasswordEmail');
            sessionStorage.removeItem('otpExpiresIn');
            
            // Chuyển đến trang đăng nhập sau 2 giây
            setTimeout(() => {
                window.location.href = 'dangnhap.html';
            }, 2000);
        } else {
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
document.getElementById('newPassword')?.addEventListener('input', hideMessage);
document.getElementById('confirmPassword')?.addEventListener('input', hideMessage);
