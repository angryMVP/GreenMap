document.addEventListener('DOMContentLoaded', function() {
    // Dữ liệu mẫu, thay bằng fetch API nếu có backend
    document.getElementById('new-users').textContent = 12;
    document.getElementById('green-locations').textContent = 45;
    document.getElementById('reports').textContent = 3;
    document.getElementById('new-posts').textContent = 8;
    renderUserGrowthChart([5, 8, 12, 15, 20, 25, 30]);
    renderReportChart([1, 2, 1, 3, 2, 1, 0]);
    renderLocationPieChart({ "Công viên": 20, "Trường học": 10, "Khu dân cư": 15 });
});

function renderUserGrowthChart(data) {
    new Chart(document.getElementById('userGrowthChart'), {
        type: 'line',
        data: {
            labels: ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'],
            datasets: [{
                label: 'Người dùng mới',
                data: data,
                borderColor: '#4CAF50',
                backgroundColor: 'rgba(76, 175, 80, 0.2)',
                fill: true,
                tension: 0.4
            }]
        },
        options: { plugins: { legend: { display: false } } }
    });
}

function renderReportChart(data) {
    new Chart(document.getElementById('reportChart'), {
        type: 'bar',
        data: {
            labels: ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'],
            datasets: [{
                label: 'Báo cáo vi phạm',
                data: data,
                backgroundColor: '#FF7043'
            }]
        },
        options: { plugins: { legend: { display: false } } }
    });
}

function renderLocationPieChart(data) {
    new Chart(document.getElementById('locationPieChart'), {
        type: 'pie',
        data: {
            labels: Object.keys(data),
            datasets: [{
                data: Object.values(data),
                backgroundColor: ['#4CAF50', '#8BC34A', '#CDDC39', '#FFC107']
            }]
        }
    });
}