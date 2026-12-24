// API Configuration
const API_BASE = 'http://localhost:5000/api';

// Dữ liệu mẫu (nếu chưa có backend, dùng tạm)
let users = [
    {
        id: 1,
        name: "Nguyễn Văn A",
        email: "a@gmail.com",
        phone: "0901234567",
        role: "User",
        status: "Hoạt động",
        created_date: "2023-11-01",
        history: [
            "Đăng ký tài khoản 01/11/2023",
            "Đăng bài review 02/11/2023",
            "Báo cáo vi phạm 03/11/2023"
        ]
    },
    {
        id: 2,
        name: "Trần Thị B",
        email: "b@gmail.com",
        phone: "0912345678",
        role: "Moderator",
        status: "Bị khóa",
        created_date: "2023-11-05",
        history: [
            "Đăng ký tài khoản 05/11/2023",
            "Duyệt bài review 06/11/2023"
        ]
    },
    {
        id: 3,
        name: "Lê Văn C",
        email: "c@gmail.com",
        phone: "0923456789",
        role: "Volunteer",
        status: "Hoạt động",
        created_date: "2023-11-10",
        history: [
            "Đăng ký tài khoản 10/11/2023"
        ]
    }
];
let allUsers = [...users];
let editingUserId = null;

function renderTable() {
    const tbody = document.querySelector("#usersTable tbody");
    if (!tbody) return;

    const rows = users.map((user, idx) => {
        const statusBadge = user.status === 'Hoạt động' ? 'bg-success' : 'bg-secondary';
        const statusBtnClass = user.status === 'Hoạt động' ? 'btn-danger' : 'btn-success';
        const statusBtnText = user.status === 'Hoạt động' ? 'Khóa' : 'Mở';
        return `
            <tr>
                <td>${idx + 1}</td>
                <td>${escapeHtml(user.name)}</td>
                <td>${escapeHtml(user.email)}</td>
                <td>${escapeHtml(user.phone)}</td>
                <td><span class="badge bg-info">${escapeHtml(user.role)}</span></td>
                <td><span class="badge ${statusBadge}">${escapeHtml(user.status)}</span></td>
                <td>
                    <button class="btn btn-sm btn-primary me-1" data-action="role" data-id="${user.id}">Phân quyền</button>
                    <button class="btn btn-sm ${statusBtnClass} me-1" data-action="toggle" data-id="${user.id}">${statusBtnText}</button>
                    <button class="btn btn-sm btn-secondary me-1" data-action="history" data-id="${user.id}">Lịch sử</button>
                    <button class="btn btn-sm btn-outline-danger" data-action="delete" data-id="${user.id}">Xóa</button>
                </td>
            </tr>`;
    }).join('');

    tbody.innerHTML = rows;
}

document.addEventListener('DOMContentLoaded', function() {
    renderTable();

    // Role form
    const roleForm = document.getElementById('roleForm');
    roleForm && (roleForm.onsubmit = function(e) {
        e.preventDefault();
        const role = document.getElementById('userRole').value;
        if (editingUserId) {
            const idx = users.findIndex(u => u.id === editingUserId);
            if (idx !== -1) users[idx].role = role;
            const idxAll = allUsers.findIndex(u => u.id === editingUserId);
            if (idxAll !== -1) allUsers[idxAll].role = role;
            renderTable();
        }
        const modal = document.getElementById('roleModal');
        const instance = bootstrap.Modal.getInstance(modal);
        instance && instance.hide();
    });

    // Search
    const btnSearch = document.getElementById('btnSearchUser');
    btnSearch && (btnSearch.onclick = searchUsers);

    // Reload
    const btnReload = document.getElementById('btnReloadUser');
    btnReload && (btnReload.onclick = () => {
        document.getElementById('searchUserName').value = '';
        document.getElementById('searchUserEmail').value = '';
        document.getElementById('searchUserRole').value = '';
        document.getElementById('searchUserStatus').value = '';
        document.getElementById('searchUserDateFrom').value = '';
        document.getElementById('searchUserDateTo').value = '';
        fetchUsers();
    });

    // Table actions (event delegation)
    const tbody = document.querySelector('#usersTable tbody');
    tbody && tbody.addEventListener('click', (e) => {
        const btn = e.target.closest('button');
        if (!btn) return;
        const action = btn.dataset.action;
        const id = parseInt(btn.dataset.id, 10);
        if (!action || Number.isNaN(id)) return;

        if (action === 'role') openRoleModal(id);
        else if (action === 'toggle') toggleStatus(id);
        else if (action === 'history') viewHistory(id);
        else if (action === 'delete') confirmDeleteUser(id);
    });

    // Confirm delete button
    const btnConfirmDelete = document.getElementById('btnConfirmDelete');
    btnConfirmDelete && (btnConfirmDelete.onclick = handleConfirmDelete);
});

// Mở modal phân quyền
function openRoleModal(id) {
    editingUserId = id;
    const user = users.find(u => u.id === id);
    if (!user) return;
    document.getElementById('userRole').value = user.role;
    new bootstrap.Modal(document.getElementById('roleModal')).show();
}

// Khóa/Mở tài khoản
function toggleStatus(id) {
    const idx = users.findIndex(u => u.id === id);
    if (idx === -1) return;
    const isActive = users[idx].status === 'Hoạt động';
    const confirmMsg = isActive ? 'Bạn có chắc chắn muốn khóa tài khoản này?' : 'Bạn có chắc chắn muốn mở khóa tài khoản này?';
    if (!confirm(confirmMsg)) return;
    users[idx].status = isActive ? 'Bị khóa' : 'Hoạt động';
    const idxAll = allUsers.findIndex(u => u.id === id);
    if (idxAll !== -1) allUsers[idxAll].status = users[idx].status;
    renderTable();
}

// Xem lịch sử hoạt động
function viewHistory(id) {
    const user = users.find(u => u.id === id);
    let html = "<ul>";
    user.history.forEach(item => {
        html += `<li>${item}</li>`;
    });
    html += "</ul>";
    document.getElementById('historyContent').innerHTML = html;
    new bootstrap.Modal(document.getElementById('historyModal')).show();
}
//Xác nhận xóa tài khoản
// function deleteUser(id) {
//     if (confirm("Bạn có chắc chắn muốn xóa tài khoản này?")) {
//         fetch(`/api/users/${id}`, { method: 'DELETE' })
//             .then(res => res.json())
//             .then(data => {
//                 showAlert(data.msg);
//                 fetchUsers(); // <-- PHẢI GỌI LẠI ĐỂ LOAD LẠI DANH SÁCH
//             });
//     }
// }
let deleteUserId = null;
function confirmDeleteUser(id) {
    deleteUserId = id;
    new bootstrap.Modal(document.getElementById('confirmDeleteModal')).show();
}

async function handleConfirmDelete() {
    if (!deleteUserId) return;
    const id = deleteUserId;
    // attempt API delete, fallback to local
    try {
        const res = await fetch(`/api/users/${id}`, { method: 'DELETE' });
        if (!res.ok) throw new Error('No backend');
        const data = await res.json().catch(() => ({ msg: 'Đã xóa' }));
        showAlert(data.msg || 'Đã xóa');
        fetchUsers();
    } catch (err) {
        // fallback local
        const idx = users.findIndex(u => u.id === id);
        if (idx !== -1) users.splice(idx, 1);
        const idxAll = allUsers.findIndex(u => u.id === id);
        if (idxAll !== -1) allUsers.splice(idxAll, 1);
        renderTable();
        showAlert('Đã xóa (chế độ cục bộ)');
    } finally {
        deleteUserId = null;
        const modalEl = document.getElementById('confirmDeleteModal');
        const modalInstance = bootstrap.Modal.getInstance(modalEl);
        if (modalInstance) modalInstance.hide();
    }
}
// Tìm kiếm/filter (local hoặc gọi API nếu có backend)
function searchUsers() {
    // Nếu có backend, thay đoạn này bằng fetch API
    // fetch(`/api/users?name=...&email=...&role=...&status=...&dateFrom=...&dateTo=...`).then...

    // Filter local
    const name = document.getElementById('searchUserName').value.trim().toLowerCase();
    const email = document.getElementById('searchUserEmail').value.trim().toLowerCase();
    const role = document.getElementById('searchUserRole').value;
    const status = document.getElementById('searchUserStatus').value;
    const dateFrom = document.getElementById('searchUserDateFrom').value;
    const dateTo = document.getElementById('searchUserDateTo').value;

    users = allUsers.filter(user => {
        if (name && !user.name.toLowerCase().includes(name)) return false;
        if (email && !user.email.toLowerCase().includes(email)) return false;
        if (role && user.role !== role) return false;
        if (status && user.status !== status) return false;
        if (dateFrom && user.created_date && user.created_date < dateFrom) return false;
        if (dateTo && user.created_date && user.created_date > dateTo) return false;
        return true;
    });
    renderTable();
}

// "Load lại danh sách" (hoặc "Làm mới")
function fetchUsers() {
    // Nếu có backend, ở đây sẽ gọi API để lấy danh sách.
    // Hiện tại fallback là lấy từ `allUsers` (dữ liệu mẫu hoặc trước đó đã được nạp)
    users = [...allUsers];
    renderTable();
}

function showAlert(msg, type = 'success') {
    const container = document.getElementById('alertContainer');
    if (!container) {
        // Fallback đơn giản
        alert(msg);
        return;
    }

    // Limit max alerts to avoid overflow
    const MAX_ALERTS = 4;
    while (container.children.length >= MAX_ALERTS) {
        container.removeChild(container.firstElementChild);
    }

    const id = `alert-${Date.now()}`;
    const html = `\n        <div id="${id}" class="alert alert-${type} alert-dismissible fade show" role="alert">\n            ${escapeHtml(msg)}\n            <button type="button" class="btn-close" data-bs-dismiss="alert" aria-label="Close"></button>\n        </div>`;
    container.insertAdjacentHTML('beforeend', html);

    // Auto-dismiss after 3s with fade out
    setTimeout(() => {
        const el = document.getElementById(id);
        if (!el) return;
        el.classList.remove('show');
        // wait for CSS transition then remove
        setTimeout(() => el.remove(), 300);
    }, 3000);
}

// small helper to avoid basic XSS when rendering sample data
function escapeHtml(str) {
    if (typeof str !== 'string') return str;
    return str.replace(/[&<>"'`]/g, (s) => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;',
        '`': '&#96;'
    }[s]));
}