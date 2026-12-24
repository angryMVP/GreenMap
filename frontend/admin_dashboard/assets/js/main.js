document.addEventListener('DOMContentLoaded', function() {
    // Load sidebar and header components
    fetch('components/sidebar.html')
        .then(res => res.text())
        .then(data => { document.getElementById('sidebar').innerHTML = data; });

    fetch('components/header.html')
        .then(res => res.text())
        .then(data => {
            document.getElementById('header').innerHTML = data;
            // After header is loaded, attach logout handler
            attachLogoutHandler();
        });

    // Notification badge demo
    function updateNotification(count) {
        const badge = document.getElementById('notiBadge');
        if (badge) {
            if (count > 0) {
                badge.textContent = count;
                badge.style.display = 'inline-block';
            } else {
                badge.style.display = 'none';
            }
        }
    }
    updateNotification(3); // Ví dụ có 3 thông báo mới
});

// Utility function to show alert in modal
function showAlert(message, callback) {
    const alertModal = document.getElementById('alertModal');
    if (alertModal) {
        document.getElementById('alertModalBody').textContent = message;
        const modal = new bootstrap.Modal(alertModal);
        modal.show();
        if (callback) {
            alertModal.addEventListener('hidden.bs.modal', function handler() {
                alertModal.removeEventListener('hidden.bs.modal', handler);
                callback();
            }, { once: true });
        }
    } else {
        alert(message);
        if (callback) callback();
    }
}

// Attach logout handler to all logout buttons
function attachLogoutHandler() {
    document.querySelectorAll('.btn-logout').forEach(btn => {
        btn.onclick = function(e) {
            e.preventDefault();
            // Clear stored user data then redirect to the login page (outside admin_dashboard)
            try {
                localStorage.removeItem('userName');
                localStorage.removeItem('userAvatar');
            } catch (err) {
                // ignore storage errors
            }
            // Use absolute path so it works when current page is inside admin_dashboard
            window.location.href = '/dangnhap/dangnhap.html';
        };
    });

    // Also attach home button handler if present
    const btnHome = document.getElementById('btnHome');
    if (btnHome) {
        btnHome.addEventListener('click', function(e) {
            // allow normal anchor navigation, but enforce absolute path
            e.preventDefault();
            window.location.href = '/trangchu/index.html';
        });
    }
}

// User Profile Handler (Avatar + Name combined)
// Profile editing (avatar/name) removed to simplify UI.

// XSS protection helper
function escapeHtml(text) {
    const map = {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;'
    };
    return text.replace(/[&<>"']/g, m => map[m]);
}