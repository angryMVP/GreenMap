// API Configuration
const API_BASE = 'http://localhost:5000/api';

// Dữ liệu mẫu (nếu chưa có backend, dùng tạm)
let locations = [
    {
        id: 1,
        name: "Công viên Lê Văn Tám",
        address: "Đường Điện Biên Phủ, Quận 1",
        status: "Hoạt động",
        creator: "Nguyễn Văn A",
        date: "2023-11-01"
    },
    {
        id: 2,
        name: "Khu sinh thái Bình Quới",
        address: "Bình Quới, Bình Thạnh",
        status: "Tạm dừng",
        creator: "Trần Thị B",
        date: "2023-11-10"
    }
];

let allLocations = [...locations]; // Để filter local nếu chưa có backend
let editingId = null;
let deleteId = null;

function renderTable() {
    const tbody = document.querySelector("#locationsTable tbody");
    if (!tbody) return;

    const rows = locations.map((loc, idx) => `
        <tr>
            <td>${idx + 1}</td>
            <td>${escapeHtml(loc.name)}</td>
            <td>${escapeHtml(loc.address)}</td>
            <td><span class="badge ${loc.status === 'Hoạt động' ? 'bg-success' : 'bg-secondary'}">${escapeHtml(loc.status)}</span></td>
            <td>${escapeHtml(loc.creator)}</td>
            <td>${escapeHtml(loc.date)}</td>
            <td>
                <button class="btn btn-sm btn-info me-1" data-action="view" data-id="${loc.id}">Xem</button>
                <button class="btn btn-sm btn-warning me-1" data-action="edit" data-id="${loc.id}">Sửa</button>
                <button class="btn btn-sm btn-danger" data-action="delete" data-id="${loc.id}">Xóa</button>
            </td>
        </tr>`).join('');

    tbody.innerHTML = rows;
}

document.addEventListener('DOMContentLoaded', function() {
    renderTable();

    // populate review location select
    populateReviewLocationSelect();

    // Add new
    const btnAdd = document.getElementById('btnAddLocation');
    btnAdd && (btnAdd.onclick = function() {
        editingId = null;
        document.getElementById('locationModalLabel').textContent = "Thêm địa điểm xanh";
        document.getElementById('locationForm').reset();
        document.getElementById('saveLocationBtn').style.display = '';
        setFormDisabled(false);
        new bootstrap.Modal(document.getElementById('locationModal')).show();
    });

    // Save (Add/Edit)
    const form = document.getElementById('locationForm');
    form && (form.onsubmit = function(e) {
        e.preventDefault();
        const f = e.target;
        const newLoc = {
            id: editingId ? editingId : (locations.length ? Math.max(...locations.map(l => l.id)) + 1 : 1),
            name: f.name.value,
            address: f.address.value,
            status: f.status.value,
            creator: f.creator.value,
            date: f.date.value
        };
        if (editingId) {
            const idx = locations.findIndex(l => l.id === editingId);
            if (idx !== -1) locations[idx] = newLoc;
            const idxAll = allLocations.findIndex(l => l.id === editingId);
            if (idxAll !== -1) allLocations[idxAll] = newLoc;
        } else {
            locations.push(newLoc);
            allLocations.push(newLoc);
        }
        renderTable();
        populateReviewLocationSelect();
        const modal = document.getElementById('locationModal');
        const instance = bootstrap.Modal.getInstance(modal);
        instance && instance.hide();
    });

    // Search
    const btnSearch = document.getElementById('btnSearchLocation');
    btnSearch && (btnSearch.onclick = searchLocations);

    // Reload
    const btnReload = document.getElementById('btnReloadLocation');
    btnReload && (btnReload.onclick = () => {
        document.getElementById('searchLocationName').value = '';
        document.getElementById('searchLocationAddress').value = '';
        document.getElementById('searchLocationStatus').value = '';
        locations = [...allLocations];
        renderTable();
    });

    // Table actions (event delegation)
    const tbody = document.querySelector('#locationsTable tbody');
    tbody && tbody.addEventListener('click', (e) => {
        const btn = e.target.closest('button');
        if (!btn) return;
        const action = btn.dataset.action;
        const id = parseInt(btn.dataset.id, 10);
        if (!action || Number.isNaN(id)) return;

        if (action === 'view') viewLocation(id);
        else if (action === 'edit') editLocation(id);
        else if (action === 'delete') confirmDeleteLocation(id);
    });

    // confirm delete button
    const btnConfirmDelete = document.getElementById('btnConfirmDelete');
    btnConfirmDelete && (btnConfirmDelete.onclick = handleConfirmDelete);
});

// Xem chi tiết
function viewLocation(id) {
    const loc = locations.find(l => l.id === id);
    if (!loc) return;
    editingId = id;
    document.getElementById('locationModalLabel').textContent = "Chi tiết địa điểm xanh";
    document.getElementById('locationName').value = loc.name;
    document.getElementById('locationAddress').value = loc.address;
    document.getElementById('locationStatus').value = loc.status;
    document.getElementById('locationCreator').value = loc.creator;
    document.getElementById('locationDate').value = loc.date;
    setFormDisabled(true);
    document.getElementById('saveLocationBtn').style.display = 'none';
    new bootstrap.Modal(document.getElementById('locationModal')).show();
}

// Sửa
function editLocation(id) {
    const loc = locations.find(l => l.id === id);
    if (!loc) return;
    editingId = id;
    document.getElementById('locationModalLabel').textContent = "Sửa địa điểm xanh";
    document.getElementById('locationName').value = loc.name;
    document.getElementById('locationAddress').value = loc.address;
    document.getElementById('locationStatus').value = loc.status;
    document.getElementById('locationCreator').value = loc.creator;
    document.getElementById('locationDate').value = loc.date;
    setFormDisabled(false);
    document.getElementById('saveLocationBtn').style.display = '';
    new bootstrap.Modal(document.getElementById('locationModal')).show();
}

// Confirm-delete flow
function confirmDeleteLocation(id) {
    deleteId = id;
    new bootstrap.Modal(document.getElementById('confirmDeleteModal')).show();
}

async function handleConfirmDelete() {
    if (deleteId === null) return;
    const id = deleteId;
    try {
        const res = await fetch(`/api/locations/${id}`, { method: 'DELETE' });
        if (!res.ok) throw new Error('No backend');
        const data = await res.json().catch(() => ({ msg: 'Đã xóa' }));
        showAlert(data.msg || 'Đã xóa');
        // attempt to refresh from server; fallback to local
        fetchLocations();
    } catch (err) {
        locations = locations.filter(l => l.id !== id);
        allLocations = allLocations.filter(l => l.id !== id);
        renderTable();
        populateReviewLocationSelect();
        showAlert('Đã xóa (chế độ cục bộ)');
    } finally {
        deleteId = null;
        const modal = document.getElementById('confirmDeleteModal');
        const instance = bootstrap.Modal.getInstance(modal);
        instance && instance.hide();
    }
}

// Helper: Disable/Enable form
function setFormDisabled(disabled) {
    document.getElementById('locationName').disabled = disabled;
    document.getElementById('locationAddress').disabled = disabled;
    document.getElementById('locationStatus').disabled = disabled;
    document.getElementById('locationCreator').disabled = disabled;
    document.getElementById('locationDate').disabled = disabled;
}

// Tìm kiếm/filter (local hoặc gọi API nếu có backend)
function searchLocations() {
    // Nếu có backend, thay đoạn này bằng fetch API
    // fetch(`/api/locations?name=...&address=...&status=...`).then...

    // Filter local
    const name = document.getElementById('searchLocationName').value.trim().toLowerCase();
    const address = document.getElementById('searchLocationAddress').value.trim().toLowerCase();
    const status = document.getElementById('searchLocationStatus').value;

    locations = allLocations.filter(loc => {
        if (name && !loc.name.toLowerCase().includes(name)) return false;
        if (address && !loc.address.toLowerCase().includes(address)) return false;
        if (status && loc.status !== status) return false;
        return true;
    });
    renderTable();
}

// "Load lại danh sách" (hoặc "Làm mới")
function fetchLocations() {
    // placeholder for server fetch; fallback to local
    locations = [...allLocations];
    renderTable();
    populateReviewLocationSelect();
}

function showAlert(msg, type = 'success') {
    const container = document.getElementById('alertContainer');
    if (!container) { alert(msg); return; }
    const MAX_ALERTS = 4;
    while (container.children.length >= MAX_ALERTS) container.removeChild(container.firstElementChild);
    const id = `alert-${Date.now()}`;
    const html = `\n        <div id="${id}" class="alert alert-${type} alert-dismissible fade show" role="alert">\n            ${escapeHtml(msg)}\n            <button type="button" class="btn-close" data-bs-dismiss="alert" aria-label="Close"></button>\n        </div>`;
    container.insertAdjacentHTML('beforeend', html);
    setTimeout(() => {
        const el = document.getElementById(id);
        if (!el) return;
        el.classList.remove('show');
        setTimeout(() => el.remove(), 300);
    }, 3000);
}

// Populate the review location select element with current locations
function populateReviewLocationSelect() {
    const sel = document.getElementById('reviewLocationSelect');
    if (!sel) return;
    // Clear current options
    sel.innerHTML = '';
    // Add a placeholder option
    const placeholder = document.createElement('option');
    placeholder.value = '';
    placeholder.textContent = 'Chọn địa điểm';
    sel.appendChild(placeholder);

    // Use allLocations so reviews can be posted for any known location
    allLocations.forEach(loc => {
        const opt = document.createElement('option');
        opt.value = String(loc.id);
        opt.textContent = loc.name;
        sel.appendChild(opt);
    });
}

// Gửi đánh giá (Review)
const reviewForm = document.getElementById('reviewForm');
reviewForm && (reviewForm.onsubmit = function(e) {
    e.preventDefault();
    const contentEl = document.getElementById('reviewContent');
    const ratingEl = document.getElementById('reviewRating');
    const content = contentEl.value.trim();
    const rating = ratingEl.value;
    // Validation: location, content and rating must not be empty
    const locSelect = document.getElementById('reviewLocationSelect');
    const selectedLocId = locSelect ? locSelect.value : '';
    if (!selectedLocId) {
        showAlert('Vui lòng chọn địa điểm để đánh giá', 'danger');
        locSelect && locSelect.focus();
        return;
    }
    if (!content) {
        showAlert('Nội dung đánh giá không được để trống', 'danger');
        contentEl.focus();
        return;
    }
    if (!rating) {
        showAlert('Vui lòng chọn số điểm (rating)', 'danger');
        ratingEl.focus();
        return;
    }

    const locationId = parseInt(selectedLocId, 10) || window.locationId || 1;
    fetch('/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ location_id: locationId, content: content, rating: rating })
    })
    .then(res => res.json())
    .then(data => {
        showAlert(data.msg || "Gửi đánh giá thành công!");
        reviewForm.reset();
    })
    .catch(() => showAlert('Gửi đánh giá thất bại', 'danger'));
});

// small helper to avoid basic XSS when rendering sample data
function escapeHtml(str) {
    if (typeof str !== 'string') return str;
    return str.replace(/[&<>"'`]/g, (s) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;', '`': '&#96;' }[s]));
}
