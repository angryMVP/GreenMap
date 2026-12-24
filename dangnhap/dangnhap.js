// API Base URL - use relative path to avoid CORS issues
const API_BASE_URL = '/api';

// Function to show error message
function showError(message) {
    const errorContainer = document.getElementById('form-messages');
    if (errorContainer) {
        errorContainer.innerHTML = `<div class="form-message error">${message}</div>`;
        errorContainer.style.display = 'block';
    }
}

// Function to hide error message
function hideError() {
    const errorContainer = document.getElementById('form-messages');
    if (errorContainer) {
        errorContainer.style.display = 'none';
        errorContainer.innerHTML = '';
    }
}

// Check for error messages in URL parameters
document.addEventListener('DOMContentLoaded', function() {
    const urlParams = new URLSearchParams(window.location.search);
    const error = urlParams.get('error');
    
    if (error === 'google_not_configured') {
        showError('Tính năng đăng nhập Google chưa được cấu hình. Vui lòng sử dụng email và mật khẩu để đăng nhập.');
    } else if (error === 'google_auth_failed') {
        showError('Đăng nhập Google thất bại. Vui lòng thử lại hoặc sử dụng email và mật khẩu.');
    } else if (error === 'server_error') {
        showError('Lỗi server. Vui lòng thử lại sau.');
    }
    
    // Clean URL
    if (error) {
        window.history.replaceState({}, document.title, window.location.pathname);
    }
    
    // Set custom validation messages (tiếng Việt)
    const usernameField = document.getElementById('username');
    const passwordField = document.getElementById('password');
    
    if (usernameField) {
        usernameField.addEventListener('invalid', function(e) {
            e.preventDefault();
            this.setCustomValidity('Vui lòng nhập email hoặc số điện thoại');
        });
        usernameField.addEventListener('input', function() {
            this.setCustomValidity('');
        });
    }
    
    if (passwordField) {
        passwordField.addEventListener('invalid', function(e) {
            e.preventDefault();
            this.setCustomValidity('Vui lòng nhập mật khẩu');
        });
        passwordField.addEventListener('input', function() {
            this.setCustomValidity('');
        });
    }
});

// Login form handler
document.getElementById('loginForm').addEventListener('submit', async function(e) {
    const form = this;
    
    // Kiểm tra validation trước
    if (!form.checkValidity()) {
        // Để trình duyệt hiển thị validation message
        return;
    }
    
    e.preventDefault();
    
    const email_or_phone = document.getElementById('username').value.trim(); // Email hoặc số điện thoại
    const password = document.getElementById('password').value;
    const submitButton = document.querySelector('.btn-login');
    const originalText = submitButton.textContent;
    
    // Clear previous errors
    hideError();
    
    // Basic validation
    if (!email_or_phone) {
        showError('Vui lòng nhập email của bạn!');
        return;
    }
    
    if (!password) {
        showError('Vui lòng nhập mật khẩu!');
        return;
    }
    
    // Disable button và hiển thị loading
    submitButton.disabled = true;
    submitButton.textContent = 'Đang đăng nhập...';
    
    try {
        // 🔐 Mã hóa password trước khi gửi
        const encryptedPassword = await window.CryptoUtil.encrypt(password);
        console.log('🔒 Password đã được mã hóa');
        
        const response = await fetch(`${API_BASE_URL}/login`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            credentials: 'include', // Include cookies for session
            body: JSON.stringify({
                email_or_phone: email_or_phone,
                password: encryptedPassword // ✅ Gửi password đã mã hóa
            })
        });
        
        const data = await response.json();
        
        if (response.ok) {
            // Lưu user vào localStorage
            if (data.user) {
                localStorage.setItem('user', JSON.stringify(data.user));
            }
            
            // Hiển thị thông báo thành công
            const successContainer = document.getElementById('form-messages');
            if (successContainer) {
                successContainer.innerHTML = `<div class="form-message success">Đăng nhập thành công!</div>`;
                successContainer.style.display = 'block';
            }
            console.log('User:', data.user);
            
            // Chuyển hướng dựa trên role
            let redirectUrl = '/trangchu/index.html'; // Mặc định là trang chủ
            
            if (data.user && data.user.role) {
                const userRole = data.user.role;
                // Admin chuyển đến admin dashboard
                if (userRole === 'Admin') {
                    redirectUrl = '/frontend/admin_dashboard/index.html';
                }
                // Moderator chuyển đến trang duyệt bài
                else if (userRole === 'Moderator') {
                    redirectUrl = '/review/review.html';
                }
            }
            
            // Chuyển hướng sau 1 giây
            setTimeout(() => {
                window.location.href = redirectUrl;
            }, 1000);
        } else {
            // Hiển thị lỗi
            const errorMsg = data.error || data.message || data.detail || 'Đăng nhập thất bại';
            showError(errorMsg);
            console.error('Login error:', data);
        }
    } catch (error) {
        console.error('Network error:', error);
        showError('Lỗi kết nối đến server. Vui lòng kiểm tra lại!');
    } finally {
        // Khôi phục button
        submitButton.disabled = false;
        submitButton.textContent = originalText;
    }
});

// Register button handler - Chuyển đến trang đăng ký
document.querySelector('.btn-register').addEventListener('click', function() {
    window.location.href = '../dangki/dangki.html';
});

// Google login button handler
document.querySelector('.btn-google').addEventListener('click', function() {
    // Redirect to Google OAuth endpoint
    window.location.href = `${API_BASE_URL}/auth/google`;
});

// Forgot password handler
document.querySelector('.forgot-password').addEventListener('click', function(e) {
    e.preventDefault();
    window.location.href = 'forgot-password.html';
});

// Clear error when user starts typing
document.getElementById('username')?.addEventListener('input', hideError);
document.getElementById('password')?.addEventListener('input', hideError);
