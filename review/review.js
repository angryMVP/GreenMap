// API Base URL
const API_BASE_URL = '/api';

// Global state
let currentUser = null;
let allPosts = [];
let allOrganizations = [];
let allVolunteers = [];
let currentRejectPostId = null;
let currentRejectEntityType = null; // 'Post', 'Organization', 'Volunteer'
let currentTab = 'posts';

// Tạo placeholder SVG an toàn
function getPlaceholderImage() {
    // Dùng encodeURIComponent để hỗ trợ Unicode (tiếng Việt)
    const svgContent = '<svg width="200" height="200" xmlns="http://www.w3.org/2000/svg"><rect width="200" height="200" fill="#f0f0f0"/><text x="50%" y="50%" font-family="Arial" font-size="14" fill="#999" text-anchor="middle" dy=".3em">Không có ảnh</text></svg>';
    // Encode SVG bằng encodeURIComponent thay vì btoa để hỗ trợ Unicode
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgContent)}`;
}

// Initialize
document.addEventListener('DOMContentLoaded', async () => {
    await checkUserSession();
    await loadAllPendingItems();
    setupEventListeners();
});

// Check user session and role
async function checkUserSession() {
    try {
        const response = await fetch(`${API_BASE_URL}/me`, {
            credentials: 'include'
        });

        if (!response.ok) {
            throw new Error('Not authenticated');
        }

        const data = await response.json();
        if (data.user) {
            currentUser = data.user;
            
            // Check if user is Moderator or Admin
            if (currentUser.role !== 'Moderator' && currentUser.role !== 'Admin') {
                showMessage('Bạn không có quyền truy cập trang này. Chỉ Moderator và Admin mới có quyền duyệt bài.', 'error');
                setTimeout(() => {
                    window.location.href = '/trangchu/index.html';
                }, 2000);
                return;
            }

            document.getElementById('userName').textContent = currentUser.fullname || currentUser.displayname || currentUser.email;
            
            // Show Admin Dashboard button only for Admin
            if (currentUser.role === 'Admin') {
                const btnAdminDashboard = document.getElementById('btnAdminDashboard');
                if (btnAdminDashboard) {
                    btnAdminDashboard.style.display = 'inline-block';
                }
            }
        } else {
            throw new Error('No user data');
        }
    } catch (error) {
        console.error('Session check error:', error);
        showMessage('Vui lòng đăng nhập để tiếp tục.', 'error');
        setTimeout(() => {
            window.location.href = '/dangnhap/dangnhap.html';
        }, 2000);
    }
}

// Setup event listeners
function setupEventListeners() {
    // Logout button
    document.getElementById('btnLogout').addEventListener('click', handleLogout);

    // Refresh button
    document.getElementById('btnRefresh').addEventListener('click', () => {
        if (currentTab === 'posts') {
            loadPendingPosts();
        } else if (currentTab === 'organizations') {
            loadPendingOrganizations();
        } else if (currentTab === 'volunteers') {
            loadPendingVolunteers();
        }
    });

    // Filters
    document.getElementById('statusFilter').addEventListener('change', filterPosts);
    document.getElementById('categoryFilter').addEventListener('change', filterPosts);

    // Modal close buttons
    document.getElementById('closeModal').addEventListener('click', closePostModal);
    document.getElementById('closeRejectModal').addEventListener('click', closeRejectModal);
    document.getElementById('cancelReject').addEventListener('click', closeRejectModal);

    // Confirm reject button
    document.getElementById('confirmReject').addEventListener('click', confirmReject);

    // Organization modal close
    document.getElementById('closeOrganizationModal').addEventListener('click', closeOrganizationModal);
    document.getElementById('organizationModal').addEventListener('click', (e) => {
        if (e.target.id === 'organizationModal') {
            closeOrganizationModal();
        }
    });

    // Volunteer modal close
    document.getElementById('closeVolunteerModal').addEventListener('click', closeVolunteerModal);
    document.getElementById('volunteerModal').addEventListener('click', (e) => {
        if (e.target.id === 'volunteerModal') {
            closeVolunteerModal();
        }
    });

    // Close modal when clicking outside
    document.getElementById('postModal').addEventListener('click', (e) => {
        if (e.target.id === 'postModal') {
            closePostModal();
        }
    });

    document.getElementById('rejectModal').addEventListener('click', (e) => {
        if (e.target.id === 'rejectModal') {
            closeRejectModal();
        }
    });
}

// Load pending posts
async function loadPendingPosts() {
    const loadingIndicator = document.getElementById('loadingIndicator');
    const postsList = document.getElementById('postsList');
    const emptyState = document.getElementById('emptyState');

    try {
        loadingIndicator.style.display = 'block';
        postsList.innerHTML = '';
        emptyState.style.display = 'none';

        const response = await fetch(`${API_BASE_URL}/posts/review/pending`, {
            credentials: 'include'
        });

        if (!response.ok) {
            if (response.status === 403) {
                throw new Error('Bạn không có quyền truy cập. Chỉ Moderator và Admin mới có quyền duyệt bài.');
            }
            throw new Error('Không thể tải danh sách bài đăng');
        }

        const data = await response.json();
        allPosts = data.posts || [];

        if (allPosts.length === 0) {
            emptyState.style.display = 'block';
        } else {
            renderPosts(allPosts);
        }

        // Load stats from API (not from allPosts which only contains pending)
        await updateStats();
    } catch (error) {
        console.error('Load posts error:', error);
        showMessage(error.message || 'Không thể tải danh sách bài đăng. Vui lòng thử lại sau.', 'error');
        emptyState.style.display = 'block';
    } finally {
        loadingIndicator.style.display = 'none';
    }
}

// Load statistics from API
async function loadStats() {
    try {
        const response = await fetch(`${API_BASE_URL}/posts/review/stats`, {
            credentials: 'include'
        });

        if (!response.ok) {
            throw new Error('Không thể tải thống kê');
        }

        const data = await response.json();
        return {
            pending: data.pending || 0,
            approved: data.approved || 0,
            rejected: data.rejected || 0
        };
    } catch (error) {
        console.error('Load stats error:', error);
        // Fallback: return 0 for all stats
        return { pending: 0, approved: 0, rejected: 0 };
    }
}

// Render posts
function renderPosts(posts) {
    const postsList = document.getElementById('postsList');
    postsList.innerHTML = '';

    posts.forEach(post => {
        const postCard = createPostCard(post);
        postsList.appendChild(postCard);
    });
}

// Create post card
function createPostCard(post) {
    const card = document.createElement('div');
    card.className = 'post-card';
    card.dataset.postId = post.postid || post.PostID;

    const status = post.approvalstatus || post.ApprovalStatus || 'Chờ duyệt';
    const statusClass = status === 'Đã duyệt' ? 'approved' : status === 'Từ chối' ? 'rejected' : 'pending';

    card.innerHTML = `
        <div class="post-header">
            <div>
                <div class="post-title">${escapeHtml(post.title || post.Title)}</div>
                <div class="post-meta">
                    <span class="post-badge badge-category">${escapeHtml(post.category || post.Category)}</span>
                    <span class="post-badge badge-condition">${escapeHtml(post.condition || post.Condition)}</span>
                    <span class="badge-status badge-${statusClass}">${escapeHtml(status)}</span>
                </div>
            </div>
        </div>
        <div class="post-info">
            <div><strong>Địa chỉ:</strong> ${escapeHtml(post.address || post.Address)}</div>
            <div><strong>Người đăng:</strong> ${escapeHtml(post.authorName || post.AuthorName || 'N/A')}</div>
            <div><strong>Ngày đăng:</strong> ${formatDate(post.createdat || post.CreatedAt)}</div>
        </div>
        <div class="post-actions">
            <button class="btn-action btn-view" onclick="viewPostDetail(${post.postid || post.PostID})">
                Xem chi tiết
            </button>
            ${status === 'Chờ duyệt' ? `
                <button class="btn-action btn-approve" onclick="approvePost(${post.postid || post.PostID})">
                    Duyệt
                </button>
                <button class="btn-action btn-reject" onclick="showRejectModal(${post.postid || post.PostID})">
                    Từ chối
                </button>
            ` : ''}
        </div>
    `;

    return card;
}

// View post detail
async function viewPostDetail(postId) {
    try {
        const response = await fetch(`${API_BASE_URL}/posts/${postId}`, {
            credentials: 'include'
        });

        if (!response.ok) {
            throw new Error('Không thể tải chi tiết bài đăng');
        }

        const data = await response.json();
        const post = data.post;

        // Populate modal
        document.getElementById('modalTitle').textContent = post.title;
        
        const modalBody = document.getElementById('modalBody');
        modalBody.innerHTML = `
            <div class="post-detail">
                <div class="detail-row">
                    <div class="detail-label">Tiêu đề:</div>
                    <div class="detail-value">${escapeHtml(post.title)}</div>
                </div>
                <div class="detail-row">
                    <div class="detail-label">Danh mục:</div>
                    <div class="detail-value">
                        <span class="post-badge badge-category">${escapeHtml(post.category)}</span>
                    </div>
                </div>
                <div class="detail-row">
                    <div class="detail-label">Tình trạng:</div>
                    <div class="detail-value">
                        <span class="post-badge badge-condition">${escapeHtml(post.condition)}</span>
                    </div>
                </div>
                <div class="detail-row">
                    <div class="detail-label">Địa chỉ:</div>
                    <div class="detail-value">${escapeHtml(post.address)}</div>
                </div>
                <div class="detail-row">
                    <div class="detail-label">Tọa độ:</div>
                    <div class="detail-value">${post.latitude}, ${post.longitude}</div>
                </div>
                <div class="detail-row">
                    <div class="detail-label">Email liên hệ:</div>
                    <div class="detail-value">${escapeHtml(post.contactemail || 'N/A')}</div>
                </div>
                <div class="detail-row">
                    <div class="detail-label">Số điện thoại:</div>
                    <div class="detail-value">${escapeHtml(post.contactphone || 'N/A')}</div>
                </div>
                <div class="detail-row">
                    <div class="detail-label">Mô tả:</div>
                    <div class="detail-value">${escapeHtml(post.description || 'Không có mô tả')}</div>
                </div>
                ${post.images && post.images.length > 0 ? `
                <div class="detail-row">
                    <div class="detail-label">Hình ảnh:</div>
                    <div class="detail-value">
                        <div class="post-images">
                            ${post.images.map(img => {
                                const placeholderSvg = getPlaceholderImage();
                                const imageUrl = img.imageurl || placeholderSvg;
                                const escapedImageUrl = escapeHtml(imageUrl);
                                const escapedPlaceholder = escapeHtml(placeholderSvg);
                                return `<img src="${escapedImageUrl}" alt="Post image" class="post-image" onerror="this.src='${escapedPlaceholder}'">`;
                            }).join('')}
                        </div>
                    </div>
                </div>
                ` : ''}
                <div class="detail-row">
                    <div class="detail-label">Trạng thái duyệt:</div>
                    <div class="detail-value">
                        <span class="badge-status badge-${post.approvalstatus === 'Đã duyệt' ? 'approved' : post.approvalstatus === 'Từ chối' ? 'rejected' : 'pending'}">
                            ${escapeHtml(post.approvalstatus)}
                        </span>
                    </div>
                </div>
                <div class="detail-row">
                    <div class="detail-label">Ngày đăng:</div>
                    <div class="detail-value">${formatDate(post.createdat)}</div>
                </div>
            </div>
        `;

        const modalFooter = document.getElementById('modalFooter');
        if (post.approvalstatus === 'Chờ duyệt') {
            modalFooter.innerHTML = `
                <button class="btn-action btn-approve" onclick="approvePost(${post.postid})">Duyệt bài</button>
                <button class="btn-action btn-reject" onclick="closePostModal(); showRejectModal(${post.postid})">Từ chối</button>
                <button class="btn-action btn-cancel" onclick="closePostModal()">Đóng</button>
            `;
        } else {
            modalFooter.innerHTML = `
                <button class="btn-action btn-cancel" onclick="closePostModal()">Đóng</button>
            `;
        }

        document.getElementById('postModal').style.display = 'flex';
    } catch (error) {
        console.error('View post detail error:', error);
        showMessage('Không thể tải chi tiết bài đăng. Vui lòng thử lại sau.', 'error');
    }
}

// Approve post
async function approvePost(postId) {
    if (!confirm('Bạn có chắc chắn muốn duyệt bài đăng này?')) {
        return;
    }

    try {
        const response = await fetch(`${API_BASE_URL}/posts/${postId}/approve`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
            },
            credentials: 'include',
            body: JSON.stringify({
                notes: 'Bài đăng đã được duyệt'
            })
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error || 'Không thể duyệt bài đăng');
        }

        showMessage('Bài đăng đã được duyệt thành công!', 'success');
        closePostModal();
        await loadPendingPosts(); // This will also call updateStats()
    } catch (error) {
        console.error('Approve post error:', error);
        showMessage(error.message || 'Không thể duyệt bài đăng. Vui lòng thử lại sau.', 'error');
    }
}

// Show reject modal
function showRejectModal(postId) {
    currentRejectPostId = postId;
    document.getElementById('rejectionReason').value = '';
    document.getElementById('rejectModal').style.display = 'flex';
}

// Close reject modal
function closeRejectModal() {
    document.getElementById('rejectModal').style.display = 'none';
    currentRejectPostId = null;
}

// Confirm reject
async function confirmReject() {
    const reason = document.getElementById('rejectionReason').value.trim();

    if (!reason) {
        showMessage('Vui lòng nhập lý do từ chối.', 'error');
        return;
    }

    if (!currentRejectPostId) {
        return;
    }

    try {
        const response = await fetch(`${API_BASE_URL}/posts/${currentRejectPostId}/reject`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
            },
            credentials: 'include',
            body: JSON.stringify({
                rejectionReason: reason
            })
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error || 'Không thể từ chối bài đăng');
        }

        showMessage('Bài đăng đã bị từ chối.', 'success');
        closeRejectModal();
        closePostModal();
        await loadPendingPosts(); // This will also call updateStats()
    } catch (error) {
        console.error('Reject post error:', error);
        showMessage(error.message || 'Không thể từ chối bài đăng. Vui lòng thử lại sau.', 'error');
    }
}

// Close post modal
function closePostModal() {
    document.getElementById('postModal').style.display = 'none';
}

// Filter posts
function filterPosts() {
    const statusFilter = document.getElementById('statusFilter').value;
    const categoryFilter = document.getElementById('categoryFilter').value;

    let filtered = allPosts;

    if (statusFilter !== 'all') {
        filtered = filtered.filter(post => {
            const status = post.approvalstatus || post.ApprovalStatus;
            return status === statusFilter;
        });
    }

    if (categoryFilter !== 'all') {
        filtered = filtered.filter(post => {
            const category = post.category || post.Category;
            return category === categoryFilter;
        });
    }

    renderPosts(filtered);
}

// Update stats from API
async function updateStats() {
    try {
        const stats = await loadStats();
        document.getElementById('pendingCount').textContent = stats.pending;
        document.getElementById('approvedCount').textContent = stats.approved;
        document.getElementById('rejectedCount').textContent = stats.rejected;
        
        console.log('[Stats] Updated:', stats);
    } catch (error) {
        console.error('Update stats error:', error);
        // Fallback: show 0 if API fails
        document.getElementById('pendingCount').textContent = 0;
        document.getElementById('approvedCount').textContent = 0;
        document.getElementById('rejectedCount').textContent = 0;
    }
}

// Show message
function showMessage(message, type = 'success') {
    const messagesDiv = document.getElementById('messages');
    messagesDiv.textContent = message;
    messagesDiv.className = `messages ${type}`;
    messagesDiv.style.display = 'block';

    setTimeout(() => {
        messagesDiv.style.display = 'none';
    }, 5000);
}

// Handle logout
async function handleLogout() {
    try {
        await fetch(`${API_BASE_URL}/logout`, {
            method: 'POST',
            credentials: 'include'
        });
        window.location.href = '/dangnhap/dangnhap.html';
    } catch (error) {
        console.error('Logout error:', error);
        window.location.href = '/dangnhap/dangnhap.html';
    }
}

// Utility functions
function escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function formatDate(dateString) {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleString('vi-VN', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit'
    });
}

// Switch tab
function switchTab(tab) {
    currentTab = tab;
    
    // Update tab buttons
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    document.querySelector(`[data-tab="${tab}"]`).classList.add('active');
    
    // Update content sections
    document.querySelectorAll('.content-section').forEach(section => {
        section.style.display = 'none';
        section.classList.remove('active');
    });
    
    if (tab === 'posts') {
        document.getElementById('postsSection').style.display = 'block';
        document.getElementById('postsSection').classList.add('active');
        loadPendingPosts();
    } else if (tab === 'organizations') {
        document.getElementById('organizationsSection').style.display = 'block';
        document.getElementById('organizationsSection').classList.add('active');
        loadPendingOrganizations();
    } else if (tab === 'volunteers') {
        document.getElementById('volunteersSection').style.display = 'block';
        document.getElementById('volunteersSection').classList.add('active');
        loadPendingVolunteers();
    }
}

// Load all pending items for stats
async function loadAllPendingItems() {
    await Promise.all([
        loadPendingPosts(),
        loadPendingOrganizations(),
        loadPendingVolunteers()
    ]);
    await updateAllStats();
}

// Load pending organizations
async function loadPendingOrganizations() {
    const loadingIndicator = document.getElementById('loadingIndicatorOrgs');
    const organizationsList = document.getElementById('organizationsList');
    const emptyState = document.getElementById('emptyStateOrgs');

    try {
        loadingIndicator.style.display = 'block';
        organizationsList.innerHTML = '';
        emptyState.style.display = 'none';

        // Use existing organizations route with status filter
        const response = await fetch(`${API_BASE_URL}/organizations?status=Pending`, {
            credentials: 'include'
        });

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            throw new Error(errorData.error || `Không thể tải danh sách tổ chức (${response.status})`);
        }

        const data = await response.json();
        allOrganizations = data.organizations || [];

        if (allOrganizations.length === 0) {
            emptyState.style.display = 'block';
        } else {
            renderOrganizations(allOrganizations);
        }
    } catch (error) {
        console.error('Load organizations error:', error);
        showMessage(error.message || 'Không thể tải danh sách tổ chức. Vui lòng thử lại sau.', 'error');
        emptyState.style.display = 'block';
    } finally {
        loadingIndicator.style.display = 'none';
    }
}

// Render organizations
function renderOrganizations(organizations) {
    const organizationsList = document.getElementById('organizationsList');
    organizationsList.innerHTML = '';

    organizations.forEach(org => {
        const card = createOrganizationCard(org);
        organizationsList.appendChild(card);
    });
}

// Create organization card
function createOrganizationCard(org) {
    const card = document.createElement('div');
    card.className = 'post-card';
    card.dataset.orgId = org.OrganizationID;

    const status = org.Status || 'Pending';
    const statusClass = status === 'Approved' ? 'approved' : status === 'Rejected' ? 'rejected' : 'pending';

    card.innerHTML = `
        <div class="post-header">
            <div>
                <div class="post-title">${escapeHtml(org.OrgName)}</div>
                <div class="post-meta">
                    <span class="post-badge badge-category">${escapeHtml(org.Field)}</span>
                    <span class="badge-status badge-${statusClass}">${escapeHtml(status === 'Pending' ? 'Chờ duyệt' : status === 'Approved' ? 'Đã duyệt' : 'Từ chối')}</span>
                </div>
            </div>
        </div>
        <div class="post-info">
            <div><strong>Người đại diện:</strong> ${escapeHtml(org.RepresentativeName)}</div>
            <div><strong>Email:</strong> ${escapeHtml(org.RepresentativeEmail)}</div>
            <div><strong>SĐT:</strong> ${escapeHtml(org.RepresentativePhone)}</div>
            <div><strong>Ngày đăng ký:</strong> ${formatDate(org.CreatedAt)}</div>
            ${org.FileCount > 0 ? `<div><strong>Files đính kèm:</strong> ${org.FileCount} file</div>` : ''}
        </div>
        <div class="post-actions">
            <button class="btn-action btn-view" onclick="viewOrganizationDetail(${org.OrganizationID})">
                Xem chi tiết
            </button>
            ${status === 'Pending' ? `
                <button class="btn-action btn-approve" onclick="approveOrganization(${org.OrganizationID})">
                    Duyệt
                </button>
                <button class="btn-action btn-reject" onclick="showRejectModal(${org.OrganizationID}, 'Organization')">
                    Từ chối
                </button>
            ` : ''}
        </div>
    `;

    return card;
}

// View organization detail
async function viewOrganizationDetail(orgId) {
    try {
        const response = await fetch(`${API_BASE_URL}/organizations/${orgId}`, {
            credentials: 'include'
        });

        if (!response.ok) {
            throw new Error('Không thể tải chi tiết tổ chức');
        }

        const data = await response.json();
        const org = data.organization;
        const files = data.files || [];

        document.getElementById('organizationModalTitle').textContent = org.OrgName;
        
        const modalBody = document.getElementById('organizationModalBody');
        modalBody.innerHTML = `
            <div class="post-detail">
                <div class="detail-row">
                    <div class="detail-label">Tên tổ chức:</div>
                    <div class="detail-value">${escapeHtml(org.OrgName)}</div>
                </div>
                <div class="detail-row">
                    <div class="detail-label">Ngày thành lập:</div>
                    <div class="detail-value">${formatDate(org.FoundedDate)}</div>
                </div>
                ${org.Website ? `
                <div class="detail-row">
                    <div class="detail-label">Website:</div>
                    <div class="detail-value"><a href="${escapeHtml(org.Website)}" target="_blank">${escapeHtml(org.Website)}</a></div>
                </div>
                ` : ''}
                <div class="detail-row">
                    <div class="detail-label">Lĩnh vực hoạt động:</div>
                    <div class="detail-value">${escapeHtml(org.Field)}</div>
                </div>
                <div class="detail-row">
                    <div class="detail-label">Địa chỉ trụ sở:</div>
                    <div class="detail-value">${escapeHtml(org.Address)}</div>
                </div>
                <div class="detail-row">
                    <div class="detail-label">Thông tin giới thiệu:</div>
                    <div class="detail-value">${org.Introduction ? `<div style="white-space: pre-wrap; line-height: 1.6;">${escapeHtml(org.Introduction)}</div>` : 'Không có'}</div>
                </div>
                <div class="detail-row">
                    <div class="detail-label">Thành tích, khen thưởng:</div>
                    <div class="detail-value">${org.Achievements ? `<div style="white-space: pre-wrap; line-height: 1.6;">${escapeHtml(org.Achievements)}</div>` : 'Không có'}</div>
                </div>
                <div class="detail-row">
                    <div class="detail-label">Người đại diện:</div>
                    <div class="detail-value">${escapeHtml(org.RepresentativeName)}</div>
                </div>
                <div class="detail-row">
                    <div class="detail-label">Email:</div>
                    <div class="detail-value">${escapeHtml(org.RepresentativeEmail)}</div>
                </div>
                <div class="detail-row">
                    <div class="detail-label">Số điện thoại:</div>
                    <div class="detail-value">${escapeHtml(org.RepresentativePhone)}</div>
                </div>
                ${files.length > 0 ? `
                <div class="detail-row">
                    <div class="detail-label">Files đính kèm:</div>
                    <div class="detail-value">
                        <div class="post-images">
                            ${files.map(file => {
                                if (file.FileType.startsWith('image/')) {
                                    return `<img src="/${file.FilePath}" alt="${escapeHtml(file.FileName)}" class="post-image" style="max-width: 200px; max-height: 200px; object-fit: contain;">`;
                                } else {
                                    return `<div class="file-item"><a href="/${file.FilePath}" download>📎 ${escapeHtml(file.FileName)}</a> (${formatFileSize(file.FileSize)})</div>`;
                                }
                            }).join('')}
                        </div>
                    </div>
                </div>
                ` : ''}
                <div class="detail-row">
                    <div class="detail-label">Ngày đăng ký:</div>
                    <div class="detail-value">${formatDate(org.CreatedAt)}</div>
                </div>
                ${org.ReviewedAt ? `
                <div class="detail-row">
                    <div class="detail-label">Ngày duyệt:</div>
                    <div class="detail-value">${formatDate(org.ReviewedAt)}</div>
                </div>
                ` : ''}
                ${org.ReviewNote ? `
                <div class="detail-row">
                    <div class="detail-label">Ghi chú từ người duyệt:</div>
                    <div class="detail-value">${escapeHtml(org.ReviewNote)}</div>
                </div>
                ` : ''}
                <div class="detail-row">
                    <div class="detail-label">Trạng thái:</div>
                    <div class="detail-value">
                        <span class="badge-status badge-${org.Status === 'Approved' ? 'approved' : org.Status === 'Rejected' ? 'rejected' : 'pending'}">
                            ${escapeHtml(org.Status === 'Pending' ? 'Chờ duyệt' : org.Status === 'Approved' ? 'Đã duyệt' : 'Từ chối')}
                        </span>
                    </div>
                </div>
            </div>
        `;

        const modalFooter = document.getElementById('organizationModalFooter');
        if (org.Status === 'Pending') {
            modalFooter.innerHTML = `
                <button class="btn-action btn-approve" onclick="approveOrganization(${org.OrganizationID})">Duyệt</button>
                <button class="btn-action btn-reject" onclick="closeOrganizationModal(); showRejectModal(${org.OrganizationID}, 'Organization')">Từ chối</button>
                <button class="btn-action btn-cancel" onclick="closeOrganizationModal()">Đóng</button>
            `;
        } else {
            modalFooter.innerHTML = `
                <button class="btn-action btn-cancel" onclick="closeOrganizationModal()">Đóng</button>
            `;
        }

        document.getElementById('organizationModal').style.display = 'flex';
    } catch (error) {
        console.error('View organization detail error:', error);
        showMessage('Không thể tải chi tiết tổ chức. Vui lòng thử lại sau.', 'error');
    }
}

// Approve organization
async function approveOrganization(orgId) {
    if (!confirm('Bạn có chắc chắn muốn duyệt tổ chức này?')) {
        return;
    }

    try {
        const response = await fetch(`${API_BASE_URL}/organizations/${orgId}/status`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
            },
            credentials: 'include',
            body: JSON.stringify({
                status: 'Approved'
            })
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error || 'Không thể duyệt tổ chức');
        }

        showMessage('Tổ chức đã được duyệt thành công!', 'success');
        closeOrganizationModal();
        await loadPendingOrganizations();
        await updateAllStats();
    } catch (error) {
        console.error('Approve organization error:', error);
        showMessage(error.message || 'Không thể duyệt tổ chức. Vui lòng thử lại sau.', 'error');
    }
}

// Close organization modal
function closeOrganizationModal() {
    document.getElementById('organizationModal').style.display = 'none';
}

// Load pending volunteers
async function loadPendingVolunteers() {
    const loadingIndicator = document.getElementById('loadingIndicatorVolunteers');
    const volunteersList = document.getElementById('volunteersList');
    const emptyState = document.getElementById('emptyStateVolunteers');

    try {
        loadingIndicator.style.display = 'block';
        volunteersList.innerHTML = '';
        emptyState.style.display = 'none';

        // Query volunteers directly from database via a simple endpoint
        // We'll need to add this to volunteers route or create a simple query
        const response = await fetch(`${API_BASE_URL}/volunteers?status=Pending`, {
            credentials: 'include'
        });

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            throw new Error(errorData.error || `Không thể tải danh sách tình nguyện viên (${response.status})`);
        }

        const data = await response.json();
        allVolunteers = data.volunteers || [];

        if (allVolunteers.length === 0) {
            emptyState.style.display = 'block';
        } else {
            renderVolunteers(allVolunteers);
        }
    } catch (error) {
        console.error('Load volunteers error:', error);
        showMessage(error.message || 'Không thể tải danh sách tình nguyện viên. Vui lòng thử lại sau.', 'error');
        emptyState.style.display = 'block';
    } finally {
        loadingIndicator.style.display = 'none';
    }
}

// Render volunteers
function renderVolunteers(volunteers) {
    const volunteersList = document.getElementById('volunteersList');
    volunteersList.innerHTML = '';

    volunteers.forEach(volunteer => {
        const card = createVolunteerCard(volunteer);
        volunteersList.appendChild(card);
    });
}

// Create volunteer card
function createVolunteerCard(volunteer) {
    const card = document.createElement('div');
    card.className = 'post-card';
    card.dataset.volunteerId = volunteer.VolunteerID;

    const status = volunteer.Status || 'Pending';
    const statusClass = status === 'Approved' ? 'approved' : status === 'Rejected' ? 'rejected' : 'pending';

    card.innerHTML = `
        <div class="post-header">
            <div>
                <div class="post-title">${escapeHtml(volunteer.FullName || volunteer.fullname || 'N/A')}</div>
                <div class="post-meta">
                    <span class="badge-status badge-${statusClass}">${escapeHtml(status === 'Pending' ? 'Chờ duyệt' : status === 'Approved' ? 'Đã duyệt' : 'Từ chối')}</span>
                </div>
            </div>
        </div>
        <div class="post-info">
            <div><strong>Email:</strong> ${escapeHtml(volunteer.Email || volunteer.email || 'N/A')}</div>
            <div><strong>SĐT:</strong> ${escapeHtml(volunteer.Phone || volunteer.phone || 'N/A')}</div>
            ${volunteer.SkillSet ? `<div><strong>Kỹ năng:</strong> ${escapeHtml(volunteer.SkillSet)}</div>` : ''}
            ${volunteer.PreferredArea ? `<div><strong>Khu vực ưa thích:</strong> ${escapeHtml(volunteer.PreferredArea)}</div>` : ''}
            <div><strong>Ngày đăng ký:</strong> ${formatDate(volunteer.RegisteredDate)}</div>
        </div>
        <div class="post-actions">
            <button class="btn-action btn-view" onclick="viewVolunteerDetail(${volunteer.VolunteerID})">
                Xem chi tiết
            </button>
            ${status === 'Pending' ? `
                <button class="btn-action btn-approve" onclick="approveVolunteer(${volunteer.VolunteerID})">
                    Duyệt
                </button>
                <button class="btn-action btn-reject" onclick="showRejectModal(${volunteer.VolunteerID}, 'Volunteer')">
                    Từ chối
                </button>
            ` : ''}
        </div>
    `;

    return card;
}

// View volunteer detail
async function viewVolunteerDetail(volunteerId) {
    try {
        console.log('[Review] Fetching volunteer detail for ID:', volunteerId);
        const response = await fetch(`${API_BASE_URL}/volunteers/${volunteerId}`, {
            credentials: 'include'
        });

        console.log('[Review] Response status:', response.status);
        
        if (!response.ok) {
            const errorData = await response.json().catch(() => ({ error: 'Unknown error' }));
            console.error('[Review] Error response:', errorData);
            throw new Error(errorData.error || `Không thể tải chi tiết tình nguyện viên (${response.status})`);
        }

        const data = await response.json();
        const volunteer = data.volunteer;
        const files = data.files || [];

        if (!volunteer) {
            throw new Error('Không tìm thấy tình nguyện viên');
        }

        document.getElementById('volunteerModalTitle').textContent = volunteer.FullName || 'Tình nguyện viên';
        
        const modalBody = document.getElementById('volunteerModalBody');
        modalBody.innerHTML = `
            <div class="post-detail">
                <div class="detail-row">
                    <div class="detail-label">Họ và tên:</div>
                    <div class="detail-value">${escapeHtml(volunteer.FullName || 'N/A')}</div>
                </div>
                <div class="detail-row">
                    <div class="detail-label">Ngày tháng năm sinh:</div>
                    <div class="detail-value">${volunteer.DateOfBirth ? formatDate(volunteer.DateOfBirth) : 'N/A'}</div>
                </div>
                <div class="detail-row">
                    <div class="detail-label">Email:</div>
                    <div class="detail-value">${escapeHtml(volunteer.Email || 'N/A')}</div>
                </div>
                <div class="detail-row">
                    <div class="detail-label">Tài khoản mạng xã hội:</div>
                    <div class="detail-value">${volunteer.SocialMedia ? `<a href="${escapeHtml(volunteer.SocialMedia)}" target="_blank">${escapeHtml(volunteer.SocialMedia)}</a>` : 'N/A'}</div>
                </div>
                <div class="detail-row">
                    <div class="detail-label">Địa chỉ thường trú:</div>
                    <div class="detail-value">${escapeHtml(volunteer.PermanentAddress || 'N/A')}</div>
                </div>
                <div class="detail-row">
                    <div class="detail-label">Tên CLB/Đội/Nhóm:</div>
                    <div class="detail-value">${escapeHtml(volunteer.ClubName || 'N/A')}</div>
                </div>
                <div class="detail-row">
                    <div class="detail-label">Vai trò trong CLB/Đội/Nhóm:</div>
                    <div class="detail-value">${escapeHtml(volunteer.ClubRole || 'N/A')}</div>
                </div>
                ${volunteer.ClubLogoPath ? `
                <div class="detail-row">
                    <div class="detail-label">Logo/Hình ảnh nhận diện:</div>
                    <div class="detail-value">
                        <img src="/${volunteer.ClubLogoPath}" alt="Club Logo" class="post-image" style="max-width: 300px; max-height: 300px; object-fit: contain; border-radius: 8px;">
                    </div>
                </div>
                ` : ''}
                <div class="detail-row">
                    <div class="detail-label">Tổ chức trực thuộc/bảo trợ:</div>
                    <div class="detail-value">${escapeHtml(volunteer.AffiliatedOrganization || 'N/A')}</div>
                </div>
                <div class="detail-row">
                    <div class="detail-label">Đường dẫn/link hoạt động:</div>
                    <div class="detail-value">${volunteer.ActivityLinks ? `<div style="white-space: pre-wrap;">${escapeHtml(volunteer.ActivityLinks)}</div>` : 'N/A'}</div>
                </div>
                <div class="detail-row">
                    <div class="detail-label">Mô tả, giới thiệu hoạt động:</div>
                    <div class="detail-value">${volunteer.ActivityDescription ? `<div style="white-space: pre-wrap;">${escapeHtml(volunteer.ActivityDescription)}</div>` : 'N/A'}</div>
                </div>
                <div class="detail-row">
                    <div class="detail-label">Thành tích, khen thưởng:</div>
                    <div class="detail-value">${volunteer.Achievements ? `<div style="white-space: pre-wrap;">${escapeHtml(volunteer.Achievements)}</div>` : 'N/A'}</div>
                </div>
                ${files.length > 0 ? `
                <div class="detail-row">
                    <div class="detail-label">Files đính kèm (${files.length}):</div>
                    <div class="detail-value">
                        <div class="post-images">
                            ${files.map(file => {
                                if (file.FileType.startsWith('image/')) {
                                    return `<img src="/${file.FilePath}" alt="${escapeHtml(file.FileName)}" class="post-image" style="max-width: 200px; max-height: 200px; object-fit: contain; margin: 8px;">`;
                                } else {
                                    return `<div class="file-item" style="margin: 8px 0;"><a href="/${file.FilePath}" download>📎 ${escapeHtml(file.FileName)}</a> (${formatFileSize(file.FileSize)})</div>`;
                                }
                            }).join('')}
                        </div>
                    </div>
                </div>
                ` : ''}
                ${volunteer.SkillSet ? `
                <div class="detail-row">
                    <div class="detail-label">Kỹ năng:</div>
                    <div class="detail-value">${escapeHtml(volunteer.SkillSet)}</div>
                </div>
                ` : ''}
                ${volunteer.PreferredArea ? `
                <div class="detail-row">
                    <div class="detail-label">Khu vực ưa thích:</div>
                    <div class="detail-value">${escapeHtml(volunteer.PreferredArea)}</div>
                </div>
                ` : ''}
                <div class="detail-row">
                    <div class="detail-label">Ngày đăng ký:</div>
                    <div class="detail-value">${formatDate(volunteer.RegisteredDate)}</div>
                </div>
                <div class="detail-row">
                    <div class="detail-label">Trạng thái:</div>
                    <div class="detail-value">
                        <span class="badge-status badge-${volunteer.Status === 'Approved' ? 'approved' : volunteer.Status === 'Rejected' ? 'rejected' : 'pending'}">
                            ${escapeHtml(volunteer.Status === 'Pending' ? 'Chờ duyệt' : volunteer.Status === 'Approved' ? 'Đã duyệt' : 'Từ chối')}
                        </span>
                    </div>
                </div>
            </div>
        `;

        const modalFooter = document.getElementById('volunteerModalFooter');
        if (volunteer.Status === 'Pending') {
            modalFooter.innerHTML = `
                <button class="btn-action btn-approve" onclick="approveVolunteer(${volunteer.VolunteerID})">Duyệt</button>
                <button class="btn-action btn-reject" onclick="closeVolunteerModal(); showRejectModal(${volunteer.VolunteerID}, 'Volunteer')">Từ chối</button>
                <button class="btn-action btn-cancel" onclick="closeVolunteerModal()">Đóng</button>
            `;
        } else {
            modalFooter.innerHTML = `
                <button class="btn-action btn-cancel" onclick="closeVolunteerModal()">Đóng</button>
            `;
        }

        document.getElementById('volunteerModal').style.display = 'flex';
    } catch (error) {
        console.error('View volunteer detail error:', error);
        showMessage('Không thể tải chi tiết tình nguyện viên. Vui lòng thử lại sau.', 'error');
    }
}

// Approve volunteer
async function approveVolunteer(volunteerId) {
    if (!confirm('Bạn có chắc chắn muốn duyệt tình nguyện viên này?')) {
        return;
    }

    try {
        const response = await fetch(`${API_BASE_URL}/volunteers/${volunteerId}/status`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
            },
            credentials: 'include',
            body: JSON.stringify({
                status: 'Approved'
            })
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error || 'Không thể duyệt tình nguyện viên');
        }

        showMessage('Tình nguyện viên đã được duyệt thành công!', 'success');
        closeVolunteerModal();
        await loadPendingVolunteers();
        await updateAllStats();
    } catch (error) {
        console.error('Approve volunteer error:', error);
        showMessage(error.message || 'Không thể duyệt tình nguyện viên. Vui lòng thử lại sau.', 'error');
    }
}

// Close volunteer modal
function closeVolunteerModal() {
    document.getElementById('volunteerModal').style.display = 'none';
}

// Update all stats
async function updateAllStats() {
    try {
        const [postsStats, orgsResponse, volsResponse] = await Promise.all([
            loadStats(),
            fetch(`${API_BASE_URL}/organizations?status=Pending`, { credentials: 'include' }).then(r => r.json()).catch(() => ({ organizations: [] })),
            fetch(`${API_BASE_URL}/volunteers?status=Pending`, { credentials: 'include' }).then(r => r.json()).catch(() => ({ volunteers: [] }))
        ]);

        // Update post stats
        document.getElementById('pendingCount').textContent = postsStats.pending;
        document.getElementById('approvedCount').textContent = postsStats.approved;
        document.getElementById('rejectedCount').textContent = postsStats.rejected;

        // Update tab badges
        document.getElementById('postsBadge').textContent = postsStats.pending;
        document.getElementById('organizationsBadge').textContent = (orgsResponse.organizations || []).length;
        document.getElementById('volunteersBadge').textContent = (volsResponse.volunteers || []).length;
    } catch (error) {
        console.error('Update all stats error:', error);
    }
}

// Update showRejectModal to support different entity types
function showRejectModal(entityId, entityType) {
    currentRejectPostId = entityId;
    currentRejectEntityType = entityType;
    document.getElementById('rejectionReason').value = '';
    
    // Update modal title and message based on entity type
    const titles = {
        'Post': 'Từ chối bài đăng',
        'Organization': 'Từ chối tổ chức',
        'Volunteer': 'Từ chối tình nguyện viên'
    };
    const messages = {
        'Post': 'Vui lòng nhập lý do từ chối bài đăng:',
        'Organization': 'Vui lòng nhập lý do từ chối tổ chức:',
        'Volunteer': 'Vui lòng nhập lý do từ chối tình nguyện viên:'
    };
    
    document.getElementById('rejectModalTitle').textContent = titles[entityType] || 'Từ chối';
    document.getElementById('rejectModalMessage').textContent = messages[entityType] || 'Vui lòng nhập lý do từ chối:';
    
    document.getElementById('rejectModal').style.display = 'flex';
}

// Update confirmReject to handle different entity types
async function confirmReject() {
    const reason = document.getElementById('rejectionReason').value.trim();

    if (!reason) {
        showMessage('Vui lòng nhập lý do từ chối.', 'error');
        return;
    }

    if (!currentRejectPostId || !currentRejectEntityType) {
        return;
    }

    try {
        let response;
        
        if (currentRejectEntityType === 'Post') {
            response = await fetch(`${API_BASE_URL}/posts/${currentRejectPostId}/reject`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                },
                credentials: 'include',
                body: JSON.stringify({
                    rejectionReason: reason
                })
            });
        } else if (currentRejectEntityType === 'Organization') {
            response = await fetch(`${API_BASE_URL}/organizations/${currentRejectPostId}/status`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                },
                credentials: 'include',
                body: JSON.stringify({
                    status: 'Rejected',
                    reviewNote: reason
                })
            });
        } else if (currentRejectEntityType === 'Volunteer') {
            response = await fetch(`${API_BASE_URL}/volunteers/${currentRejectPostId}/status`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                },
                credentials: 'include',
                body: JSON.stringify({
                    status: 'Rejected',
                    reviewNote: reason
                })
            });
        }

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error || 'Không thể từ chối');
        }

        showMessage('Đã từ chối thành công.', 'success');
        closeRejectModal();
        closePostModal();
        closeOrganizationModal();
        closeVolunteerModal();
        
        // Reload appropriate list
        if (currentRejectEntityType === 'Post') {
            await loadPendingPosts();
        } else if (currentRejectEntityType === 'Organization') {
            await loadPendingOrganizations();
        } else if (currentRejectEntityType === 'Volunteer') {
            await loadPendingVolunteers();
        }
        
        await updateAllStats();
    } catch (error) {
        console.error('Reject error:', error);
        showMessage(error.message || 'Không thể từ chối. Vui lòng thử lại sau.', 'error');
    }
}

// Format file size
function formatFileSize(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
}

// Make functions global for onclick handlers
window.viewPostDetail = viewPostDetail;
window.approvePost = approvePost;
window.showRejectModal = showRejectModal;
window.switchTab = switchTab;
window.viewOrganizationDetail = viewOrganizationDetail;
window.approveOrganization = approveOrganization;
window.viewVolunteerDetail = viewVolunteerDetail;
window.approveVolunteer = approveVolunteer;

