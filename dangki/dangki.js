// API Base URL - use relative path to avoid CORS issues
const API_BASE_URL = '/api';

// Generate random captcha code
function generateCaptcha() {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let result = '';
    for (let i = 0; i < 5; i++) {
        result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
}

// Initialize captcha on page load - fetch from server to sync with session
let currentCaptcha = '';
async function initializeCaptcha() {
    try {
        // Luôn luôn lấy captcha mới từ server (đặc biệt khi quay lại từ trang OTP)
        const response = await fetch(`${API_BASE_URL}/captcha`, {
            method: 'GET',
            credentials: 'include'
        });
        if (response.ok) {
            const data = await response.json();
            currentCaptcha = data.code;
            console.log('✅ Đã tạo captcha mới:', currentCaptcha);
        } else {
            // Fallback to client-side generation
            currentCaptcha = generateCaptcha();
        }
    } catch (error) {
        // Fallback to client-side generation
        currentCaptcha = generateCaptcha();
    }
    
    const captchaCodeElement = document.getElementById('captcha-code');
    if (captchaCodeElement) {
        captchaCodeElement.textContent = currentCaptcha;
        captchaCodeElement.setAttribute('data-code', currentCaptcha);
    }
}

// Khi trang load, luôn tạo captcha mới
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initializeCaptcha);
} else {
    initializeCaptcha();
}

// Khi người dùng quay lại trang (từ trang OTP), làm mới captcha
window.addEventListener('pageshow', function(event) {
    // event.persisted = true nghĩa là trang được load từ bfcache (back/forward)
    if (event.persisted) {
        console.log('ℹ️  Người dùng quay lại trang, làm mới captcha...');
        initializeCaptcha();
        
        // Xóa data cũ
        const captchaInput = document.getElementById('captcha');
        if (captchaInput) {
            captchaInput.value = '';
        }
    }
});

// Function to show error message (global scope)
function showError(message) {
    const errorContainer = document.getElementById('form-messages');
    if (errorContainer) {
        errorContainer.innerHTML = `<div class="form-message error">${message}</div>`;
        errorContainer.style.display = 'block';
    }
}

function showSuccess(message) {
    const container = document.getElementById('form-messages');
    if (container) {
        container.innerHTML = `<div class="form-message success">${message}</div>`;
        container.style.display = 'block';
    }
}

// Function to hide error message (global scope)
function hideError() {
    const errorContainer = document.getElementById('form-messages');
    if (errorContainer) {
        errorContainer.style.display = 'none';
        errorContainer.innerHTML = '';
    }
}

// Register form handler
document.addEventListener('DOMContentLoaded', function() {
    const form = document.getElementById('registerForm');
    if (!form) return;
    const otpButton = document.getElementById('send-otp-btn');
    const emailInput = document.getElementById('email-phone');
    const otpInput = document.getElementById('otp-code');
    let otpCooldownTimeout = null;
    let otpCooldownInterval = null;

    // Set custom validation messages (tiếng Việt)
    const validationMessages = {
        'email-phone': 'Vui lòng nhập email của bạn',
        'password': 'Vui lòng nhập mật khẩu',
        'confirm-password': 'Vui lòng nhập xác nhận mật khẩu'
    };

    Object.keys(validationMessages).forEach(fieldId => {
        const field = document.getElementById(fieldId);
        if (field) {
            field.addEventListener('invalid', function(e) {
                e.preventDefault();
                this.setCustomValidity(validationMessages[fieldId]);
            });
            
            field.addEventListener('input', function() {
                this.setCustomValidity('');
            });
        }
    });

    function clearOtpCountdown() {
        if (otpCooldownTimeout) {
            clearTimeout(otpCooldownTimeout);
            otpCooldownTimeout = null;
        }
        if (otpCooldownInterval) {
            clearInterval(otpCooldownInterval);
            otpCooldownInterval = null;
        }
    }

    function startOtpCountdown(seconds) {
        if (!otpButton) return;
        let remaining = seconds;
        otpButton.disabled = true;
        otpButton.textContent = `Gửi lại (${remaining}s)`;

        otpCooldownInterval = setInterval(() => {
            remaining -= 1;
            if (remaining <= 0) {
                clearOtpCountdown();
                otpButton.disabled = false;
                otpButton.textContent = 'Gửi OTP';
            } else {
                otpButton.textContent = `Gửi lại (${remaining}s)`;
            }
        }, 1000);

        otpCooldownTimeout = setTimeout(() => {
            clearOtpCountdown();
            if (otpButton) {
                otpButton.disabled = false;
                otpButton.textContent = 'Gửi OTP';
            }
        }, seconds * 1000);
    }

    async function handleSendOtp() {
        if (!otpButton) return;
        const email = emailInput?.value.trim();
        if (!email) {
            showError('Vui lòng nhập email trước khi yêu cầu OTP!');
            return;
        }
        if (!email.includes('@')) {
            showError('Vui lòng sử dụng email hợp lệ để nhận OTP!');
            return;
        }

        otpButton.disabled = true;
        otpButton.textContent = 'Đang gửi...';

        try {
            const response = await fetch(`${API_BASE_URL}/send-otp`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                credentials: 'include',
                body: JSON.stringify({ email }),
            });

            const data = await response.json();
            if (!response.ok) {
                showError(data.error || 'Không thể gửi OTP. Vui lòng thử lại!');
                otpButton.disabled = false;
                otpButton.textContent = 'Gửi OTP';
                return;
            }

            showSuccess(data.message || 'Mã OTP đã được gửi đến email của bạn!');
            const retryAfter = data.retry_after || 60;
            clearOtpCountdown();
            startOtpCountdown(retryAfter);
        } catch (error) {
            console.error('Send OTP error:', error);
            showError('Không thể gửi OTP. Vui lòng kiểm tra kết nối!');
            otpButton.disabled = false;
            otpButton.textContent = 'Gửi OTP';
        }
    }

    otpButton?.addEventListener('click', handleSendOtp);

    emailInput?.addEventListener('input', () => {
        if (otpInput && emailInput.value.trim() === '') {
            otpInput.value = '';
        }
        if (otpButton) {
            clearOtpCountdown();
            otpButton.disabled = false;
            otpButton.textContent = 'Gửi OTP';
        }
    });
    
    // Function to refresh captcha from server (defined before use)
    async function refreshCaptchaFromServer() {
        try {
            const response = await fetch(`${API_BASE_URL}/captcha`, {
                method: 'GET',
                credentials: 'include'
            });
            if (response.ok) {
                const data = await response.json();
                currentCaptcha = data.code;
                const captchaCodeElement = document.getElementById('captcha-code');
                if (captchaCodeElement) {
                    captchaCodeElement.textContent = currentCaptcha;
                    captchaCodeElement.setAttribute('data-code', currentCaptcha);
                }
            } else {
                // Fallback to client-side generation
                currentCaptcha = generateCaptcha();
                const captchaCodeElement = document.getElementById('captcha-code');
                if (captchaCodeElement) {
                    captchaCodeElement.textContent = currentCaptcha;
                    captchaCodeElement.setAttribute('data-code', currentCaptcha);
                }
            }
        } catch (error) {
            // Fallback to client-side generation
            currentCaptcha = generateCaptcha();
            const captchaCodeElement = document.getElementById('captcha-code');
            if (captchaCodeElement) {
                captchaCodeElement.textContent = currentCaptcha;
                captchaCodeElement.setAttribute('data-code', currentCaptcha);
            }
        }
    }
    
    form.addEventListener('submit', async function(e) {
        // Kiểm tra validation trước
        if (!form.checkValidity()) {
            // Để trình duyệt hiển thị validation message
            return;
        }
        
        e.preventDefault();
        
        const email = document.getElementById('email-phone').value.trim();
        const password = document.getElementById('password').value;
        const confirmPassword = document.getElementById('confirm-password').value;
        const captcha = document.getElementById('captcha').value.trim().toUpperCase();
        const submitButton = document.querySelector('.btn-register-primary');
        const originalText = submitButton.textContent;
        
        // Clear previous errors
        hideError();
        
        // Kiểm tra email hợp lệ
        if (!email.includes('@')) {
            showError('Vui lòng nhập địa chỉ email hợp lệ!');
            return;
        }
        
        // Basic client-side validation (backend will validate more thoroughly)
        if (password.length < 8) {
            showError('Mật khẩu phải có ít nhất 8 ký tự!');
            return;
        }
        
        if (password !== confirmPassword) {
            showError('Mật khẩu xác nhận không khớp!');
            return;
        }
        
        if (!captcha) {
            showError('Vui lòng nhập mã captcha!');
            return;
        }
        
        // Kiểm tra captcha đúng không
        console.log('🔍 Kiểm tra captcha:', {
            'Bạn nhập': captcha,
            'Mã đúng': currentCaptcha,
            'Khớp?': captcha === currentCaptcha
        });
        
        if (captcha !== currentCaptcha) {
            showError(`Mã captcha không đúng! Bạn nhập "${captcha}", mã đúng là "${currentCaptcha}". Vui lòng nhập lại.`);
            
            // Tự động làm mới captcha
            await refreshCaptchaFromServer();
            
            // Xóa input captcha
            const captchaInput = document.getElementById('captcha');
            if (captchaInput) {
                captchaInput.value = '';
                captchaInput.focus();
            }
            
            // Khôi phục button
            submitButton.disabled = false;
            submitButton.textContent = originalText;
            
            return;
        }
        
        console.log('✅ Captcha đúng! Tiếp tục...');
        
        // Hiển thị loading
        submitButton.disabled = true;
        submitButton.textContent = 'Đang gửi OTP...';
        
        try {
            // GỬI OTP TRƯỚC KHI CHUYỂN TRANG
            console.log('📧 Đang gửi OTP đến:', email);
            
            const otpResponse = await fetch(`${API_BASE_URL}/send-otp`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                credentials: 'include',
                body: JSON.stringify({ email: email })
            });
            
            const otpData = await otpResponse.json();
            
            if (!otpResponse.ok) {
                showError(otpData.error || 'Không thể gửi OTP. Vui lòng thử lại!');
                submitButton.disabled = false;
                submitButton.textContent = originalText;
                return;
            }
            
            console.log('✅ OTP đã được gửi thành công!');
            
            // 🔐 Mã hóa password trước khi lưu
            const encryptedPassword = await window.CryptoUtil.encrypt(password);
            console.log('🔒 Password đã được mã hóa');
            
            // Lưu thông tin đăng ký vào sessionStorage (với password đã mã hóa)
            sessionStorage.setItem('registrationData', JSON.stringify({
                email: email,
                password: encryptedPassword,
                captcha: captcha
            }));
            
            // Đánh dấu đã gửi OTP
            sessionStorage.setItem('otpSent', 'true');
            
            // Chuyển sang trang xác thực OTP
            showSuccess('✅ Mã OTP đã được gửi! Đang chuyển đến trang xác thực...');
            
            setTimeout(() => {
                window.location.href = 'xac-thuc-otp.html';
            }, 1000);
            
        } catch (error) {
            console.error('❌ Lỗi gửi OTP:', error);
            showError('Không thể gửi OTP. Vui lòng kiểm tra kết nối!');
            submitButton.disabled = false;
            submitButton.textContent = originalText;
        }
        
        return; // Dừng xử lý tại đây
        
        // Code cũ (không chạy nữa)
        try {
            const response = await fetch(`${API_BASE_URL}/register`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                credentials: 'include',
                body: JSON.stringify({
                    email_or_phone: email,
                    password: password,
                    password2: confirmPassword,
                    captcha: captcha,
                    otp_code: ''
                })
            });
            
            // Check if response is ok before parsing
            const contentType = response.headers.get('content-type');
            let data;
            
            if (contentType && contentType.includes('application/json')) {
                try {
                    data = await response.json();
                } catch (parseError) {
                    console.error('Failed to parse JSON response:', parseError);
                    showError('Lỗi xử lý phản hồi từ server. Vui lòng thử lại!');
                    await refreshCaptchaFromServer();
                    return;
                }
            } else {
                // If not JSON, try to get text
                const text = await response.text();
                console.error('Non-JSON response:', text);
                showError('Lỗi từ server: ' + (text || 'Vui lòng thử lại!'));
                await refreshCaptchaFromServer();
                return;
            }
            
            if (response.ok) {
                // Lưu user vào localStorage nếu cần
                if (data.user) {
                    localStorage.setItem('user', JSON.stringify(data.user));
                }
                
                // Hiển thị thông báo thành công
                const successContainer = document.getElementById('form-messages');
                showSuccess('Đăng ký thành công! Đang chuyển đến trang đăng nhập...');
                
                // Chuyển hướng đến trang đăng nhập
                setTimeout(() => {
                    window.location.href = '/dangnhap/dangnhap.html';
                }, 1500);
            } else {
                // Xử lý lỗi từ server (400, 500, etc.)
                console.error('Registration error - Status:', response.status);
                console.error('Registration error - Data:', data);
                
                // Extract error message
                let errorMsg = 'Đăng ký không thành công. Vui lòng thử lại!';
                
                if (data) {
                    if (data.error) {
                        errorMsg = data.error;
                    } else if (data.message) {
                        errorMsg = data.message;
                    } else if (data.errors && Array.isArray(data.errors) && data.errors.length > 0) {
                        errorMsg = data.errors[0];
                    } else if (typeof data === 'string') {
                        errorMsg = data;
                    } else if (typeof data === 'object') {
                        // Try to extract first error from object
                        const firstKey = Object.keys(data)[0];
                        if (firstKey) {
                            const firstValue = data[firstKey];
                            if (Array.isArray(firstValue) && firstValue.length > 0) {
                                errorMsg = firstValue[0];
                            } else if (typeof firstValue === 'string') {
                                errorMsg = firstValue;
                            }
                        }
                    }
                } else {
                    // If no data, use status text
                    errorMsg = `Lỗi ${response.status}: ${response.statusText || 'Vui lòng thử lại!'}`;
                }
                
                showError(errorMsg);
                
                // Refresh captcha on error (especially for 400 errors or captcha errors)
                if (response.status === 400 || errorMsg.includes('captcha') || errorMsg.includes('Captcha')) {
                    await refreshCaptchaFromServer();
                    // Clear captcha input
                    const captchaInput = document.getElementById('captcha');
                    if (captchaInput) {
                        captchaInput.value = '';
                    }
                }
            }
        } catch (error) {
            console.error('Network error:', error);
            showError('Lỗi kết nối đến server. Vui lòng kiểm tra lại!');
            // Refresh captcha on network error
            try {
                await refreshCaptchaFromServer();
            } catch (refreshError) {
                // If refresh fails, use client-side generation
                currentCaptcha = generateCaptcha();
                const captchaCodeElement = document.getElementById('captcha-code');
                if (captchaCodeElement) {
                    captchaCodeElement.textContent = currentCaptcha;
                    captchaCodeElement.setAttribute('data-code', currentCaptcha);
                }
            }
        } finally {
            // Khôi phục button
            submitButton.disabled = false;
            submitButton.textContent = originalText;
        }
    });
    
    // Captcha refresh handler
    const refreshCaptchaBtn = document.getElementById('refresh-captcha');
    if (refreshCaptchaBtn) {
        refreshCaptchaBtn.addEventListener('click', async function() {
            await refreshCaptchaFromServer();
            // Clear captcha input
            const captchaInput = document.getElementById('captcha');
            if (captchaInput) {
                captchaInput.value = '';
            }
            // Clear error when refreshing captcha
            hideError();
        });
    }
    
    // Clear error when user starts typing
    document.getElementById('email-phone')?.addEventListener('input', hideError);
    document.getElementById('password')?.addEventListener('input', hideError);
    document.getElementById('confirm-password')?.addEventListener('input', hideError);
    document.getElementById('captcha')?.addEventListener('input', hideError);
    document.getElementById('otp-code')?.addEventListener('input', hideError);
    
    // Toggle password visibility
    document.querySelectorAll('.toggle-password').forEach(button => {
        button.addEventListener('click', function() {
            const targetId = this.getAttribute('data-target');
            const input = document.getElementById(targetId);
            if (!input) return;
            
            const isPassword = input.type === 'password';
            
            input.type = isPassword ? 'text' : 'password';
            this.setAttribute('aria-pressed', isPassword ? 'true' : 'false');
            
            // Toggle icon visibility
            const openIcon = this.querySelector('.toggle-password__icon--open');
            const closedIcon = this.querySelector('.toggle-password__icon--closed');
            if (openIcon && closedIcon) {
                openIcon.style.display = isPassword ? 'none' : 'block';
                closedIcon.style.display = isPassword ? 'block' : 'none';
            }
        });
    });
});
