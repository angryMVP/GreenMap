let statData = {
    users: [10, 12, 15, 18, 20, 22, 25],
    posts: [5, 7, 8, 10, 12, 13, 15],
    reports: [1, 2, 1, 3, 2, 1, 0],
    locations: [2, 3, 4, 5, 6, 7, 8],
    labels: ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN']
};

function renderCharts() {
    new Chart(document.getElementById('userStatChart'), {
        type: 'line',
        data: {
            labels: statData.labels,
            datasets: [{
                label: 'Người dùng',
                data: statData.users,
                borderColor: '#4CAF50',
                backgroundColor: 'rgba(76,175,80,0.2)',
                fill: true,
                tension: 0.4
            }]
        },
        options: { plugins: { legend: { display: false } } }
    });

    new Chart(document.getElementById('postStatChart'), {
        type: 'bar',
        data: {
            labels: statData.labels,
            datasets: [{
                label: 'Bài viết',
                data: statData.posts,
                backgroundColor: '#2196F3'
            }]
        },
        options: { plugins: { legend: { display: false } } }
    });

    new Chart(document.getElementById('reportStatChart'), {
        type: 'bar',
        data: {
            labels: statData.labels,
            datasets: [{
                label: 'Báo cáo',
                data: statData.reports,
                backgroundColor: '#FF7043'
            }]
        },
        options: { plugins: { legend: { display: false } } }
    });

    new Chart(document.getElementById('locationStatChart'), {
        type: 'line',
        data: {
            labels: statData.labels,
            datasets: [{
                label: 'Địa điểm xanh',
                data: statData.locations,
                borderColor: '#8BC34A',
                backgroundColor: 'rgba(139,195,74,0.2)',
                fill: true,
                tension: 0.4
            }]
        },
        options: { plugins: { legend: { display: false } } }
    });
}

document.addEventListener('DOMContentLoaded', function() {
    renderCharts();
});