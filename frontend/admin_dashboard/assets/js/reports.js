// Dữ liệu mẫu (nếu chưa có backend, dùng tạm)
let reports = [
    {
        id: 1,
        reporter: "Nguyễn Văn A",
        target: "Địa điểm: Công viên Lê Văn Tám",
        reason: "Địa điểm không còn tồn tại",
        time: "2023-11-15 10:30",
        status: "Chờ xử lý",
        note: "",
        detail: "Người dùng báo cáo địa điểm này đã bị phá bỏ, không còn hoạt động."
    },
    {
        id: 2,
        reporter: "Trần Thị B",
        target: "Tài khoản: user123",
        reason: "Spam bình luận",
        time: "2023-11-16 14:20",
        status: "Đã xử lý",
        note: "Đã cảnh báo tài khoản.",
        detail: "Tài khoản này liên tục spam bình luận không phù hợp."
    }
];

let allReports = [...reports];
let handlingReportId = null;

// Tải danh sách địa điểm vào dropdown
function loadLocationsToDropdown() {
    const locationSelect = document.getElementById('reportLocation');
    if (!locationSelect) return;
    
    let locations = [];
    try {
        const storedLocations = localStorage.getItem('locations');
        if (storedLocations) {
            locations = JSON.parse(storedLocations);
        } else {
            locations = [
                { id: 1, name: 'Công viên Lê Văn Tám' },
                { id: 2, name: 'Hồ Gươm' },
                { id: 3, name: 'Công viên Thống Nhất' }
            ];
        }
    } catch (e) {
        console.error('Lỗi tải danh sách địa điểm:', e);
    }
    
    let html = '<option value="">Chọn địa điểm cần báo cáo</option>';
    locations.forEach(loc => {
        html += `<option value="${loc.id}">${loc.name}</option>`;
    });
    locationSelect.innerHTML = html;
}

function renderTable() {
    const tbody = document.querySelector("#reportsTable tbody");
    tbody.innerHTML = "";
    reports.forEach((r, idx) => {
        tbody.innerHTML += `
            <tr>
                <td>${idx + 1}</td>
                <td>${r.reporter}</td>
                <td>${r.target}</td>
                <td>${r.reason}</td>
                <td>${r.time}</td>
                <td>
                    <span class="badge ${r.status === 'Chờ xử lý' ? 'bg-warning' : 'bg-success'}">${r.status}</span>
                </td>
                <td>
                    <button class="btn btn-sm btn-info me-1" onclick="viewDetail(${r.id})">Xem</button>
                    <button class="btn btn-sm btn-success" onclick="handleReport(${r.id})">Xử lý</button>
                </td>
            </tr>
        `;
    });
}

document.addEventListener('DOMContentLoaded', function() {
    renderTable();
    loadLocationsToDropdown();

    // Xử lý báo cáo
    document.getElementById('handleForm').onsubmit = function(e) {
        e.preventDefault();
        const status = document.getElementById('reportStatus').value;
        const note = document.getElementById('handleNote').value;
        if (handlingReportId) {
            const idx = reports.findIndex(r => r.id === handlingReportId);
            reports[idx].status = status;
            reports[idx].note = note;
            // Cập nhật vào allReports nếu filter local
            const idxAll = allReports.findIndex(r => r.id === handlingReportId);
            if (idxAll !== -1) {
                allReports[idxAll].status = status;
                allReports[idxAll].note = note;
            }
            renderTable();
        }
        bootstrap.Modal.getInstance(document.getElementById('handleModal')).hide();
    };

    // Tìm kiếm
    document.getElementById('btnSearchReport').onclick = function() {
        searchReports();
    };
});

// Xem chi tiết
function viewDetail(id) {
    const r = reports.find(r => r.id === id);
    let html = `
        <strong>Người báo cáo:</strong> ${r.reporter}<br>
        <strong>Đối tượng:</strong> ${r.target}<br>
        <strong>Lý do:</strong> ${r.reason}<br>
        <strong>Thời gian:</strong> ${r.time}<br>
        <strong>Trạng thái:</strong> ${r.status}<br>
        <strong>Ghi chú xử lý:</strong> ${r.note || "(Chưa có)"}<br>
        <hr>
        <strong>Chi tiết:</strong><br>
        <span>${r.detail}</span>
    `;
    document.getElementById('detailContent').innerHTML = html;
    new bootstrap.Modal(document.getElementById('detailModal')).show();
}

// Xử lý báo cáo
function handleReport(id) {
    handlingReportId = id;
    const r = reports.find(r => r.id === id);
    document.getElementById('reportStatus').value = r.status;
    document.getElementById('handleNote').value = r.note || "";
    new bootstrap.Modal(document.getElementById('handleModal')).show();
}

// Tìm kiếm/filter (local hoặc gọi API nếu có backend)
function searchReports() {
    // Nếu có backend, thay đoạn này bằng fetch API
    // fetch(`/api/reports?reporter=...&target=...&status=...`).then...

    // Filter local
    const reporter = document.getElementById('searchReporter').value.trim().toLowerCase();
    const target = document.getElementById('searchTarget').value.trim().toLowerCase();
    const status = document.getElementById('searchReportStatus').value;

    reports = allReports.filter(r => {
        if (reporter && !r.reporter.toLowerCase().includes(reporter)) return false;
        if (target && !r.target.toLowerCase().includes(target)) return false;
        if (status && r.status !== status) return false;
        return true;
    });
    renderTable();
}

// "Load lại danh sách" (hoặc "Làm mới")
document.addEventListener('DOMContentLoaded', function() {
    // ... các code khác

    document.getElementById('btnReloadReport').onclick = function() {
        document.getElementById('searchReporter').value = '';
        document.getElementById('searchTarget').value = '';
        document.getElementById('searchReportStatus').value = '';
        reports = [...allReports];
        renderTable();
    };
});

// Hàm show modal thông báo
function showAlert(message) {
    document.getElementById('alertModalBody').textContent = message;
    const modal = new bootstrap.Modal(document.getElementById('alertModal'));
    modal.show();
}

// Gửi báo cáo vi phạm
document.getElementById('reportForm').onsubmit = function(e) {
    e.preventDefault();
    const locationId = document.getElementById('reportLocation').value;
    const reason = document.getElementById('reportReason').value;
    const detail = document.getElementById('reportDetail').value.trim();
    
    if (!locationId) {
        showAlert('Vui lòng chọn địa điểm để báo cáo!');
        return;
    }

    fetch('/api/reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            location_id: locationId,
            reason: reason,
            detail: detail
        })
    })
    .then(res => res.json())
    .then(data => {
        showAlert(data.msg || "Gửi báo cáo thành công!");
        document.getElementById('reportForm').reset();
    });
};