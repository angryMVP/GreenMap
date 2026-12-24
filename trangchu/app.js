// ==================== MAPBOX ====================
mapboxgl.accessToken = "pk.eyJ1IjoibmhhdGRldnYiLCJhIjoiY21pMXBjc2RlMDNkMjJscTBvaDl0Z3M0MyJ9.Rlb-OEJF_qTGoDKqYORc5Q";

const map = new mapboxgl.Map({
  container: "map",
  style: "mapbox://styles/mapbox/streets-v12",
  center: [108.220, 16.067], // Đà Nẵng
  zoom: 13.5
});

map.addControl(
  new mapboxgl.AttributionControl({
    customAttribution: ""
  })
);

// ==================== MENU SIDE PANEL ====================
const menuButton = document.getElementById("menuButton");
const sidePanel = document.getElementById("sidePanel");
const closeSide = document.getElementById("closeSide");
const overlay = document.getElementById("overlay");
const authSection = document.getElementById("authSection");
const userSection = document.getElementById("userSection");
const userName = document.getElementById("userName");
const userEmail = document.getElementById("userEmail");
const userActionButtons = document.getElementById("userActionButtons");
const btnLogin = document.getElementById("btnLogin");
const btnRegister = document.getElementById("btnRegister");
const btnLogout = document.getElementById("btnLogout");
const btnDoVat = document.getElementById("btnDoVat");
const btnDiaDiem = document.getElementById("btnDiaDiem");
const btnPartnership = document.getElementById("btnPartnership");
const partnershipDropdown = document.getElementById("partnershipDropdown");
const btnReview = document.getElementById("btnReview");
const addPointButton = document.getElementById("addPointButton");

// API Base URL
const API_BASE_URL = "/api";

// Kiểm tra session và cập nhật giao diện
async function checkUserSession() {
  try {
    const response = await fetch(`${API_BASE_URL}/me`, {
      credentials: "include"
    });

    if (response.ok) {
      const data = await response.json();
      if (data.user) {
        console.log('checkUserSession - user data:', {
          hasAvatarurl: !!data.user.avatarurl,
          avatarurl: data.user.avatarurl ? 'present' : 'missing'
        });
        isUserLoggedIn = true;
        showUserInterface(data.user);
        loadApprovedPosts();
        return true;
      }
    }
  } catch (error) {
    console.error("Error checking session:", error);
  }

  isUserLoggedIn = false;
  showAuthInterface();

  clearPostMarkers();
  return false;
}

// Hiển thị giao diện khi đã đăng nhập
function showUserInterface(user) {
  authSection.style.display = "none";
  userSection.style.display = "flex";
  if (userActionButtons) {
    userActionButtons.style.display = "flex";
  }
  // Hiển thị nút đăng tin khi đã đăng nhập
  if (addPointButton) {
    addPointButton.style.display = "flex";
  }

  const displayName = user.displayname || user.fullname || "User";
  userName.textContent = displayName;
  userEmail.textContent = user.email || "";

  // Update avatar in side panel
  const sideAvatarIcon = document.getElementById("sideAvatarIcon");
  const sideAvatarImg = document.getElementById("sideAvatarImg");
  const sideAvatarPlaceholder = document.getElementById("sideAvatarPlaceholder");
  
  console.log('Updating side panel avatar:', user.avatarurl ? 'has avatar' : 'no avatar');
  console.log('Avatar URL value:', user.avatarurl ? (user.avatarurl.substring(0, 50) + '...') : 'null/undefined');
  
  // Only update if we have a valid avatar URL
  if (user.avatarurl && user.avatarurl.trim() !== '') {
    // Show avatar image
    if (sideAvatarImg) {
      // Only update if the src is different to avoid unnecessary reloads
      if (sideAvatarImg.src !== user.avatarurl) {
        sideAvatarImg.src = user.avatarurl;
      }
      sideAvatarImg.style.display = "block";
      sideAvatarImg.onerror = () => {
        console.error('Failed to load avatar image:', user.avatarurl);
        sideAvatarImg.style.display = "none";
        if (sideAvatarIcon) {
          sideAvatarIcon.style.display = "flex";
        }
        if (sideAvatarPlaceholder) {
          sideAvatarPlaceholder.style.display = "flex";
        }
      };
    }
    if (sideAvatarIcon) {
      sideAvatarIcon.style.display = "none";
    }
    if (sideAvatarPlaceholder) {
      sideAvatarPlaceholder.style.display = "none";
    }
  } else {
    // Show default icon only if avatar image is not already displayed
    if (sideAvatarImg && sideAvatarImg.style.display !== "block") {
      sideAvatarImg.style.display = "none";
    }
    if (sideAvatarIcon) {
      sideAvatarIcon.style.display = "flex";
    }
    if (sideAvatarPlaceholder) {
      sideAvatarPlaceholder.style.display = "flex";
    }
  }

  const badgeNumber = user.badge || user.points || 10;
  const badgeNumberEl = document.getElementById("badgeNumber");
  const userBadgeEl = document.getElementById("userBadge");
  const greenBowIcon = document.getElementById("greenBowIcon");

  if (badgeNumberEl && userBadgeEl) {
    badgeNumberEl.textContent = badgeNumber;
    userBadgeEl.style.display = "inline-flex";
  }

  if (greenBowIcon) {
    greenBowIcon.style.display = "block";
  }

  // Hiển thị nút Duyệt bài cho Moderator và Admin
  if (btnReview) {
    if (user.role === 'Moderator' || user.role === 'Admin') {
      btnReview.style.display = "flex";
    } else {
      btnReview.style.display = "none";
    }
  }

  // Ẩn menu "Trợ giúp" cho Admin và Moderator
  if (menuHelp) {
    if (user.role === 'Admin' || user.role === 'Moderator') {
      menuHelp.style.display = "none";
    } else {
      menuHelp.style.display = "flex";
    }
  }

  // Hiển thị menu "Admin Dashboard" chỉ cho Admin
  const menuAdminDashboard = document.getElementById("menuAdminDashboard");
  if (menuAdminDashboard) {
    if (user.role === 'Admin') {
      menuAdminDashboard.style.display = "flex";
    } else {
      menuAdminDashboard.style.display = "none";
    }
  }

  updateNotificationCount();
}

// Cập nhật số lượng thông báo
async function updateNotificationCount() {
  try {
    const response = await fetch("/api/Notification", {
      credentials: "include",
    });
    
    if (response.ok) {
      const data = await response.json();
      const notifications = data.notifications || [];
      
      console.log('[Notification Badge] Total notifications:', notifications.length);
      
      // Show total number of notifications (not just unread)
      const totalCount = notifications.length;
      
      console.log('[Notification Badge] Displaying total count:', totalCount);
      displayNotificationBadge(totalCount);
    } else {
      console.error('[Notification Badge] API error:', response.status);
      // If API fails, hide badge
      displayNotificationBadge(0);
    }
  } catch (error) {
    console.error("Error fetching notification count:", error);
    displayNotificationBadge(0);
  }
}

// Hiển thị badge thông báo
function displayNotificationBadge(count) {
  const notificationBadge = document.getElementById("notificationBadge");
  if (notificationBadge) {
    console.log('[Notification Badge] Display badge with count:', count);
    if (count > 0) {
      notificationBadge.textContent = count > 99 ? "99+" : count.toString();
      notificationBadge.style.display = "inline-flex";
      console.log('[Notification Badge] Badge displayed with count:', count, 'Element:', notificationBadge);
    } else {
      notificationBadge.style.display = "none";
      console.log('[Notification Badge] Badge hidden (count = 0)');
    }
  } else {
    console.error('[Notification Badge] Badge element not found!');
  }
}

// Hiển thị giao diện khi chưa đăng nhập
function showAuthInterface() {
  authSection.style.display = "flex";
  userSection.style.display = "none";
  if (userActionButtons) {
    userActionButtons.style.display = "none";
  }
  // Ẩn nút đăng tin khi chưa đăng nhập
  if (addPointButton) {
    addPointButton.style.display = "none";
  }
  userName.textContent = "Khách";
  userEmail.textContent = "";

  const userBadgeEl = document.getElementById("userBadge");
  const greenBowIcon = document.getElementById("greenBowIcon");

  if (userBadgeEl) userBadgeEl.style.display = "none";
  if (greenBowIcon) greenBowIcon.style.display = "none";
  
  // Xóa markers khi chưa đăng nhập
  isUserLoggedIn = false;
  clearPostMarkers();
}

// Mở / đóng side panel
function openSidePanel() {
  sidePanel.classList.add("open");
  overlay.classList.add("active");
  document.body.classList.add("side-panel-open");
  checkUserSession();
}

function closeSidePanel() {
  sidePanel.classList.remove("open");
  overlay.classList.remove("active");
  document.body.classList.remove("side-panel-open");
}

menuButton.addEventListener("click", (e) => {
  e.stopPropagation();
  openSidePanel();
});

// Only add event listeners if elements exist
if (closeSide) {
  closeSide.addEventListener("click", closeSidePanel);
}
if (overlay) {
  overlay.addEventListener("click", closeSidePanel);
}

// Auth buttons - check if elements exist before adding listeners
if (btnLogin) {
  btnLogin.addEventListener("click", () => {
    window.location.href = "/dangnhap/dangnhap.html";
  });
}

if (btnRegister) {
  btnRegister.addEventListener("click", () => {
    window.location.href = "/dangki/dangki.html";
  });
}

if (btnLogout) {
  btnLogout.addEventListener("click", async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/logout`, {
        method: "POST",
        credentials: "include"
      });

      if (response.ok) {
        showAuthInterface();
        closeSidePanel();
        window.location.reload();
      } else {
        alert("Đăng xuất thất bại. Vui lòng thử lại.");
      }
    } catch (error) {
      console.error("Logout error:", error);
      alert("Lỗi khi đăng xuất. Vui lòng thử lại.");
    }
  });
}

// ==================== MENU ITEMS CLICK HANDLERS ====================
const menuPersonalInfo = document.getElementById("menuPersonalInfo");
const menuManagePosts = document.getElementById("menuManagePosts");
const menuSavedPosts = document.getElementById("menuSavedPosts");
const menuNotifications = document.getElementById("menuNotifications");
const menuContributions = document.getElementById("menuContributions");
const menuHelp = document.getElementById("menuHelp");

// ==================== PROFILE POPUP ====================
const profileOverlay = document.getElementById("profileOverlay");
const profileModal = document.getElementById("profileModal");
const profileForm = document.getElementById("profileForm");
const profileCloseBtn = document.getElementById("profileCloseBtn");
const profileFullName = document.getElementById("profileFullName");
const profileDisplayName = document.getElementById("profileDisplayName");
const profileEmail = document.getElementById("profileEmail");
const profilePhone = document.getElementById("profilePhone");
const profileGender = document.getElementById("profileGender");
const profileBirthday = document.getElementById("profileBirthday");
const profileAddress = document.getElementById("profileAddress");
const profileBio = document.getElementById("profileBio");
const btnChangePhoto = document.getElementById("btnChangePhoto");
const profilePicturePlaceholder = document.getElementById("profilePicturePlaceholder");
const profilePictureImg = document.getElementById("profilePictureImg");

let currentUser = null;
let currentAvatarUrl = null; // Store avatar URL/base64

function openProfilePopup() {
  closeSidePanel();
  loadUserProfile();
  profileOverlay.classList.add("active");
  document.body.style.overflow = "hidden";
}

function closeProfilePopup() {
  profileOverlay.classList.remove("active");
  document.body.style.overflow = "";
}

async function loadUserProfile() {
  try {
    const response = await fetch(`${API_BASE_URL}/profile`, {
      credentials: "include"
    });

    if (response.ok) {
      const data = await response.json();
      if (data.user) {
        currentUser = data.user;
        profileFullName.value = data.user.fullname || "";
        profileDisplayName.value = data.user.displayname || "";
        profileEmail.value = data.user.email || "";
        profilePhone.value = data.user.phone || "";
        
        // Load profile data if exists
        if (data.profile) {
          profileGender.value = data.profile.gender || "";
          profileBirthday.value = data.profile.dateofbirth ? data.profile.dateofbirth.split('T')[0] : "";
          profileAddress.value = data.profile.address || "";
          
          if (data.profile.avatarurl) {
            currentAvatarUrl = data.profile.avatarurl;
            profilePictureImg.src = data.profile.avatarurl;
            profilePictureImg.style.display = "block";
            profilePicturePlaceholder.style.display = "none";
          } else {
            currentAvatarUrl = null;
            profilePictureImg.style.display = "none";
            profilePicturePlaceholder.style.display = "flex";
          }
          
          // Load bio if exists
          profileBio.value = data.profile.bio || "";
        } else {
          profileGender.value = "";
          profileBirthday.value = "";
          profileAddress.value = "";
          currentAvatarUrl = null;
          profilePictureImg.style.display = "none";
          profilePicturePlaceholder.style.display = "flex";
          profileBio.value = "";
        }
      }
    }
  } catch (error) {
    console.error("Error loading user profile:", error);
    alert("Không thể tải thông tin người dùng. Vui lòng thử lại.");
  }
}

async function saveUserProfile(formData) {
  try {
    // Ensure all fields are sent (even if empty) to preserve existing data
    const response = await fetch(`${API_BASE_URL}/profile`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({
        fullname: formData.fullname || "",
        displayname: formData.displayname || "",
        email: formData.email || "",
        phone: formData.phone || null,
        gender: formData.gender || null,
        birthday: formData.birthday || null,
        address: formData.address || null,
        avatarurl: formData.avatarurl || null,
        languagepreference: formData.languagepreference || null,
        bio: formData.bio || null
      })
    });

    if (response.ok) {
      const result = await response.json();
      console.log('Profile update response:', result);
      
      // Update currentAvatarUrl from response if available
      if (result.profile && result.profile.avatarurl) {
        currentAvatarUrl = result.profile.avatarurl;
        console.log('Updated currentAvatarUrl from response profile:', result.profile.avatarurl ? 'has value' : 'null');
      } else if (result.user && result.user.avatarurl) {
        currentAvatarUrl = result.user.avatarurl;
        console.log('Updated currentAvatarUrl from user object');
      }
      
      // Update side panel avatar directly from response instead of calling checkUserSession
      // This ensures we use the latest data immediately
      let avatarUpdated = false;
      if (result.profile && result.profile.avatarurl) {
        const sideAvatarImg = document.getElementById("sideAvatarImg");
        const sideAvatarIcon = document.getElementById("sideAvatarIcon");
        if (sideAvatarImg && sideAvatarIcon) {
          sideAvatarImg.src = result.profile.avatarurl;
          sideAvatarImg.style.display = "block";
          sideAvatarIcon.style.display = "none"; // Hide placeholder
          sideAvatarImg.onerror = () => {
            console.error('Failed to load avatar image');
            sideAvatarImg.style.display = "none";
            sideAvatarIcon.style.display = "flex"; // Show placeholder on error
          };
          avatarUpdated = true;
          console.log('Side panel avatar updated directly from response');
        }
      } else {
        // If no avatar, ensure placeholder is shown and image is hidden
        const sideAvatarImg = document.getElementById("sideAvatarImg");
        const sideAvatarIcon = document.getElementById("sideAvatarIcon");
        if (sideAvatarImg) {
          sideAvatarImg.style.display = "none";
        }
        if (sideAvatarIcon) {
          sideAvatarIcon.style.display = "flex";
        }
      }
      
      // Update currentUser object to reflect the new avatar
      if (avatarUpdated && currentUser) {
        currentUser.avatarurl = result.profile.avatarurl;
      }
      
      // Don't call checkUserSession if avatar was already updated to avoid overwriting
      // The avatar is already displayed, so we don't need to refresh
      if (!avatarUpdated) {
        await checkUserSession();
      }
      
      alert("Cập nhật thông tin thành công!");
      closeProfilePopup();
    } else {
      const error = await response.json();
      alert(error.error || "Cập nhật thông tin thất bại. Vui lòng thử lại.");
    }
  } catch (error) {
    console.error("Error saving user profile:", error);
    alert("Lỗi khi cập nhật thông tin. Vui lòng thử lại.");
  }
}

const profilePictureWrapper = document.getElementById("profilePictureWrapper");
const profileNameEdit = document.getElementById("profileNameEdit");
const displayNameInputWrapper = document.getElementById("displayNameInputWrapper");

profilePictureWrapper.addEventListener("click", () => {
  const isVisible = profileNameEdit.style.display !== "none";
  profileNameEdit.style.display = isVisible ? "none" : "flex";
  displayNameInputWrapper.style.display = isVisible ? "none" : "flex";
});

btnChangePhoto.addEventListener("click", (e) => {
  e.stopPropagation();
  const input = document.createElement("input");
  input.type = "file";
  input.accept = "image/*";
  input.onchange = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        currentAvatarUrl = event.target.result; // Store base64 image
        profilePictureImg.src = event.target.result;
        profilePictureImg.style.display = "block";
        profilePicturePlaceholder.style.display = "none";
      };
      reader.readAsDataURL(file);
    }
  };
  input.click();
});

profileOverlay.addEventListener("click", (e) => {
  if (e.target === profileOverlay) closeProfilePopup();
});

if (profileCloseBtn) {
  profileCloseBtn.addEventListener("click", (e) => {
    e.preventDefault();
    closeProfilePopup();
  });
}

profileForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const formData = {
    fullname: profileFullName.value.trim(),
    displayname: profileDisplayName.value.trim(),
    email: profileEmail.value.trim(), // Include email for update
    phone: profilePhone.value.trim() || null,
    gender: profileGender.value || null,
    birthday: profileBirthday.value || null,
    address: profileAddress.value.trim() || null,
    avatarurl: currentAvatarUrl || null, // Include avatar URL/base64
    bio: profileBio.value.trim() || null
  };
  await saveUserProfile(formData);
});

menuPersonalInfo.addEventListener("click", (e) => {
  e.preventDefault();
  openProfilePopup();
});

// ==================== POSTS LIST OVERLAY ====================
const postsOverlay = document.getElementById("postsOverlay");
const postsModal = document.getElementById("postsModal");
const postsCloseBtn = document.getElementById("postsCloseBtn");
const postsSearchBtn = document.getElementById("postsSearchBtn");
const postsSearchInput = document.getElementById("postsSearchInput");
const postsList = document.getElementById("postsList");
const postTabs = document.querySelectorAll(".post-tab");

let userPostsData = [];
let currentPostFilter = "all";

// Tạo placeholder SVG an toàn
function getPlaceholderImage() {
  // Dùng encodeURIComponent để hỗ trợ Unicode (tiếng Việt)
  const svgContent = '<svg width="200" height="200" xmlns="http://www.w3.org/2000/svg"><rect width="200" height="200" fill="#f0f0f0"/><text x="50%" y="50%" font-family="Arial" font-size="14" fill="#999" text-anchor="middle" dy=".3em">Không có ảnh</text></svg>';
  // Encode SVG bằng encodeURIComponent thay vì btoa để hỗ trợ Unicode
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgContent)}`;
}

async function loadUserPosts() {
  try {
    // Gửi query parameter để API filter các bài đăng đã xóa
    const response = await fetch(`${API_BASE_URL}/posts/user/my-posts?status=Active`, {
      credentials: "include"
    });

    if (response.ok) {
      const data = await response.json();
      let posts = data.posts || [];
      
      // Filter thêm ở frontend để đảm bảo loại bỏ các bài đăng đã xóa
      const beforeFilter = posts.length;
      posts = posts.filter(p => {
        const status = p.status || p.Status || 'Active';
        return status !== 'Deleted' && status !== 'deleted';
      });
      
      if (beforeFilter !== posts.length) {
        console.log(`[LoadPosts] Filtered out ${beforeFilter - posts.length} deleted posts`);
      }
      
      userPostsData = posts;
      
      // Debug: Log để kiểm tra dữ liệu ảnh
      console.log("[LoadPosts] Loaded posts:", userPostsData.length);
      if (userPostsData.length > 0) {
        const firstPost = userPostsData[0];
        console.log("First post data:", {
          postid: firstPost.postid,
          title: firstPost.title,
          status: firstPost.status || firstPost.Status,
          hasImages: !!firstPost.images,
          imagesType: typeof firstPost.images,
          imagesIsArray: Array.isArray(firstPost.images),
          imagesLength: firstPost.images?.length || 0
        });
      }
      
      renderUserPosts();
    } else {
      console.error("Failed to load user posts");
      if (postsList) {
        postsList.innerHTML = '<div class="no-posts">Không thể tải danh sách bài đăng.</div>';
      }
    }
  } catch (error) {
    console.error("Error loading user posts:", error);
    if (postsList) {
      postsList.innerHTML = '<div class="no-posts">Lỗi khi tải danh sách bài đăng.</div>';
    }
  }
}

function renderUserPosts() {
  if (!postsList) return;

  // Filter posts based on current tab
  let filteredPosts = userPostsData;
  if (currentPostFilter === "approved") {
    filteredPosts = userPostsData.filter(p => p.approvalstatus === "Đã duyệt");
  } else if (currentPostFilter === "pending") {
    filteredPosts = userPostsData.filter(p => p.approvalstatus === "Chờ duyệt");
  }

  // Apply date filter if any
  const dateFrom = filterDateFrom.value;
  const dateTo = filterDateTo.value;
  if (dateFrom || dateTo) {
    filteredPosts = filteredPosts.filter(p => {
      if (!p.createdat) return false;
      const postDate = new Date(p.createdat);
      postDate.setHours(0, 0, 0, 0); // Reset time to start of day
      
      if (dateFrom) {
        const fromDate = new Date(dateFrom);
        fromDate.setHours(0, 0, 0, 0);
        if (postDate < fromDate) return false;
      }
      
      if (dateTo) {
        const toDate = new Date(dateTo);
        toDate.setHours(23, 59, 59, 999); // End of day
        if (postDate > toDate) return false;
      }
      
      return true;
    });
  }

  // Apply search filter if any
  const searchTerm = postsSearchInput.value.trim().toLowerCase();
  if (searchTerm) {
    filteredPosts = filteredPosts.filter(p => 
      p.title.toLowerCase().includes(searchTerm) ||
      (p.description && p.description.toLowerCase().includes(searchTerm)) ||
      (p.address && p.address.toLowerCase().includes(searchTerm)) ||
      (p.category && p.category.toLowerCase().includes(searchTerm))
    );
  }

  if (filteredPosts.length === 0) {
    postsList.innerHTML = '<div class="no-posts">Chưa có bài đăng nào.</div>';
    return;
  }

  postsList.innerHTML = filteredPosts.map(post => {
    const statusClass = post.approvalstatus === "Đã duyệt" ? "status-approved" : 
                       post.approvalstatus === "Chờ duyệt" ? "status-pending" : 
                       "status-rejected";
    const statusText = post.approvalstatus || "Chờ duyệt";
    
    // Format ngày tháng: "1 thg 12, 2025"
    const postDate = post.createdat ? (() => {
      const date = new Date(post.createdat);
      const day = date.getDate();
      const month = date.getMonth() + 1;
      const year = date.getFullYear();
      return `${day} thg ${month}, ${year}`;
    })() : "Chưa có ngày";

    // Lấy ảnh từ database (từ phần đăng tin) - FORMAT THỐNG NHẤT
    // Format: post.images = [{imageurl: base64, isprimary: 1, ...}]
    let imageUrl = null;
    let hasImage = false;
    
    // Debug: Kiểm tra cấu trúc dữ liệu
    console.log(`[Frontend] Post ${post.postid} - Checking images:`, {
      hasImagesKey: 'images' in post,
      imagesType: typeof post.images,
      imagesIsArray: Array.isArray(post.images),
      imagesLength: post.images?.length || 0
    });
    
    // Đảm bảo post.images là array (không bao giờ undefined)
    const imagesArray = Array.isArray(post.images) ? post.images : [];
    
    if (imagesArray.length > 0) {
      console.log(`[Frontend] Post ${post.postid} - Processing ${imagesArray.length} images`);
      
      // Tìm ảnh primary (isprimary = 1) hoặc lấy ảnh đầu tiên
      const primaryImage = imagesArray.find(img => 
        img.isprimary === 1 || 
        img.isprimary === true
      ) || imagesArray[0];
      
      // Lấy imageurl - format thống nhất: imageurl (lowercase)
      imageUrl = primaryImage?.imageurl;
      
      if (imageUrl && typeof imageUrl === 'string' && imageUrl.length > 0) {
        hasImage = true;
        console.log(`[Frontend] Post ${post.postid} - Found image:`, {
          isBase64: imageUrl.startsWith('data:image'),
          length: imageUrl.length,
          preview: imageUrl.substring(0, 50) + '...'
        });
      } else {
        console.warn(`[Frontend] Post ${post.postid} - Image object exists but imageurl is invalid:`, {
          hasPrimaryImage: !!primaryImage,
          imageurlType: typeof imageUrl,
          imageurlLength: imageUrl?.length || 0
        });
      }
    } else {
      console.log(`[Frontend] Post ${post.postid} - No images in array`);
    }
    
    // Chỉ dùng placeholder khi THỰC SỰ không có ảnh từ database
    const placeholderImage = '/image/recycle.png';
    const escapedTitle = (post.title || 'Bài đăng').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    
    // Tạo img tag - ưu tiên ảnh từ database (base64)
    let imgSrc = '';
    if (hasImage && imageUrl) {
      // Ảnh từ database - base64 string
      // Chỉ escape dấu ngoặc kép để tránh lỗi HTML attribute
      imgSrc = imageUrl.replace(/"/g, '&quot;');
      console.log(`[Frontend] Post ${post.postid} - Using image from database (base64)`);
    } else {
      // Không có ảnh từ database - dùng placeholder
      imgSrc = placeholderImage;
      console.log(`[Frontend] Post ${post.postid} - Using placeholder (no image in database)`);
    }
    
    const imgTag = `<img src="${imgSrc}" alt="${escapedTitle}" onerror="console.error('Image load error for post ${post.postid}'); this.onerror=null; this.src='${placeholderImage}'" />`;

    return `
      <div class="post-card" data-post-id="${post.postid}">
        <div class="post-image">
          ${imgTag}
        </div>
        <div class="post-content">
          <div class="post-header">
            <h3 class="post-title">${post.title || "Không có tiêu đề"}</h3>
            <span class="post-status ${statusClass}">${statusText}</span>
          </div>
          <div class="post-meta">
            <span class="post-category">${post.category || ""}</span>
            <span class="post-date">${postDate}</span>
          </div>
          ${post.description ? `<p class="post-description">${post.description.substring(0, 100)}${post.description.length > 100 ? "..." : ""}</p>` : ""}
          <div class="post-actions">
            <button class="post-action-btn btn-view" onclick="viewPost(${post.postid})">Xem</button>
            ${post.approvalstatus !== "Đã duyệt" ? `<button class="post-action-btn btn-edit" onclick="editPost(${post.postid})">Chỉnh sửa</button>` : ""}
            <button class="post-action-btn btn-hide" onclick="deletePost(${post.postid}, event)">Xóa</button>
          </div>
        </div>
      </div>
    `;
  }).join("");
}

async function openPostsOverlay() {
  closeSidePanel();
  postsOverlay.classList.add("active");
  document.body.style.overflow = "hidden";
  await loadUserPosts();
}

function closePostsOverlay() {
  postsOverlay.classList.remove("active");
  document.body.style.overflow = "";
}

postsCloseBtn.addEventListener("click", closePostsOverlay);

postsOverlay.addEventListener("click", (e) => {
  if (e.target === postsOverlay) closePostsOverlay();
});

postTabs.forEach((tab) => {
  tab.addEventListener("click", () => {
    postTabs.forEach((t) => t.classList.remove("active"));
    tab.classList.add("active");
    currentPostFilter = tab.getAttribute("data-tab");
    renderUserPosts();
  });
});

const filterDateFrom = document.getElementById("filterDateFrom");
const filterDateTo = document.getElementById("filterDateTo");

function filterPostsByDate() {
  renderUserPosts();
}

filterDateFrom.addEventListener("change", filterPostsByDate);
filterDateTo.addEventListener("change", filterPostsByDate);

postsSearchBtn.addEventListener("click", () => {
  renderUserPosts();
});

// Global functions for post actions
window.viewPost = async function(postId) {
  try {
    // Tìm post trong userPostsData trước
    let post = userPostsData.find(p => p.postid === postId || p.PostID === postId);
    
    // Nếu không tìm thấy, fetch từ API
    if (!post) {
      const response = await fetch(`${API_BASE_URL}/posts/${postId}`, {
        credentials: 'include'
      });
      
      if (!response.ok) {
        throw new Error('Không thể tải chi tiết bài đăng');
      }
      
      const data = await response.json();
      post = data.post;
    }
    
    if (!post) {
      alert('Không tìm thấy bài đăng');
      return;
    }
    
    // Đảm bảo có images array
    if (!post.images || !Array.isArray(post.images)) {
      // Nếu chưa có images, fetch từ API
      try {
        const imagesResponse = await fetch(`${API_BASE_URL}/posts/${postId}/images`, {
          credentials: 'include'
        });
        if (imagesResponse.ok) {
          const imagesData = await imagesResponse.json();
          post.images = imagesData.images || [];
        } else {
          post.images = [];
        }
      } catch (error) {
        console.error('Error fetching images:', error);
        post.images = [];
      }
    }
    
    // Hiển thị modal chi tiết
    showPostDetailModal(post);
  } catch (error) {
    console.error('Error viewing post:', error);
    alert('Không thể tải chi tiết bài đăng. Vui lòng thử lại.');
  }
};

window.editPost = async function(postId) {
  try {
    // Tìm post trong userPostsData
    let post = userPostsData.find(p => p.postid === postId || p.PostID === postId);
    
    // Nếu không tìm thấy, fetch từ API
    if (!post) {
      const response = await fetch(`${API_BASE_URL}/posts/${postId}`, {
        credentials: 'include'
      });
      
      if (!response.ok) {
        throw new Error('Không thể tải bài đăng để chỉnh sửa');
      }
      
      const data = await response.json();
      post = data.post;
    }
    
    if (!post) {
      alert('Không tìm thấy bài đăng');
      return;
    }
    
    // Kiểm tra xem bài đăng có thể chỉnh sửa không (chỉ cho phép chỉnh sửa khi chưa duyệt)
    if (post.approvalstatus === 'Đã duyệt') {
      alert('Bài đăng đã được duyệt, không thể chỉnh sửa. Vui lòng liên hệ admin nếu cần thay đổi.');
      return;
    }
    
    // Đóng modal quản lí nếu đang mở
    closePostsOverlay();
    
    // Mở form đăng tin với dữ liệu hiện tại
    openPostFormForEdit(post);
  } catch (error) {
    console.error('Error loading post for edit:', error);
    alert('Không thể tải bài đăng để chỉnh sửa. Vui lòng thử lại.');
  }
};

window.deletePost = async function(postId, event) {
  console.log(`[Delete] Starting delete for post ID: ${postId}`, typeof postId);
  
  if (!confirm("Bạn có chắc chắn muốn xóa bài đăng này? Hành động này không thể hoàn tác.")) {
    return;
  }

  // Tìm button để hiển thị loading state
  let deleteBtn = null;
  if (event) {
    deleteBtn = event.target || event.currentTarget;
  } else {
    // Fallback: tìm button trong DOM
    const postCard = document.querySelector(`[data-post-id="${postId}"]`);
    if (postCard) {
      deleteBtn = postCard.querySelector('.btn-hide');
    }
  }
  
  const originalText = deleteBtn?.textContent;
  
  if (deleteBtn) {
    deleteBtn.disabled = true;
    deleteBtn.textContent = "Đang xóa...";
    deleteBtn.style.opacity = "0.6";
  }

  // Convert postId sang number để so sánh chính xác
  const postIdNum = parseInt(postId);
  console.log(`[Delete] Post ID converted to number: ${postIdNum}`);
  
  try {
    console.log(`[Delete] Sending DELETE request to: ${API_BASE_URL}/posts/${postIdNum}`);
    const response = await fetch(`${API_BASE_URL}/posts/${postIdNum}`, {
      method: "DELETE",
      credentials: "include"
    });

    console.log(`[Delete] Response status: ${response.status} ${response.statusText}`);
    
    const responseData = await response.json().catch(() => ({}));
    console.log(`[Delete] Response data:`, responseData);

    if (response.ok) {
      // Xóa khỏi danh sách local ngay lập tức
      const beforeCount = userPostsData.length;
      console.log(`[Delete] Before filter - userPostsData length: ${beforeCount}`);
      console.log(`[Delete] Current posts IDs:`, userPostsData.map(p => p.postid || p.PostID));
      
      userPostsData = userPostsData.filter(p => {
        const pId = p.postid || p.PostID;
        const pIdNum = parseInt(pId);
        const shouldKeep = pIdNum !== postIdNum && String(pId) !== String(postId);
        
        if (!shouldKeep) {
          console.log(`[Delete] Filtering out post:`, {
            postId: pId,
            postIdNum: pIdNum,
            targetPostId: postId,
            targetPostIdNum: postIdNum,
            match: pIdNum === postIdNum || String(pId) === String(postId)
          });
        }
        
        return shouldKeep;
      });
      
      const afterCount = userPostsData.length;
      console.log(`[Delete] After filter - userPostsData length: ${afterCount}`);
      console.log(`[Delete] Removed ${beforeCount - afterCount} post(s) from local array`);
      
      if (beforeCount === afterCount) {
        console.warn(`[Delete] ⚠️ No posts were removed from local array! Post ${postIdNum} might not exist in userPostsData`);
        console.log(`[Delete] Available post IDs:`, userPostsData.map(p => ({
          postid: p.postid || p.PostID,
          title: p.title || p.Title
        })));
      }
      
      // Re-render ngay lập tức để UI cập nhật
      console.log(`[Delete] Re-rendering posts list...`);
      renderUserPosts();
      
      // Hiển thị thông báo thành công
      const successMsg = document.createElement('div');
      successMsg.className = 'success-message';
      successMsg.textContent = '✅ Xóa bài đăng thành công!';
      successMsg.style.cssText = 'position: fixed; top: 20px; right: 20px; background: #10b981; color: white; padding: 12px 24px; border-radius: 8px; z-index: 10000; box-shadow: 0 4px 12px rgba(0,0,0,0.15);';
      document.body.appendChild(successMsg);
      
      setTimeout(() => {
        successMsg.remove();
      }, 3000);
      
      // Reload danh sách từ server để đảm bảo đồng bộ
      console.log(`[Delete] Reloading posts from server...`);
      await loadUserPosts();
      console.log(`[Delete] Posts reloaded. New count: ${userPostsData.length}`);
    } else {
      const errorMsg = responseData.error || responseData.message || "Không thể xóa bài đăng. Vui lòng thử lại.";
      console.error(`[Delete] ❌ Delete failed:`, errorMsg);
      alert(errorMsg);
      
      if (deleteBtn) {
        deleteBtn.disabled = false;
        deleteBtn.textContent = originalText;
        deleteBtn.style.opacity = "1";
      }
    }
  } catch (error) {
    console.error("[Delete] ❌ Error deleting post:", error);
    alert("Lỗi khi xóa bài đăng. Vui lòng kiểm tra kết nối và thử lại.");
    
    if (deleteBtn) {
      deleteBtn.disabled = false;
      deleteBtn.textContent = originalText;
      deleteBtn.style.opacity = "1";
    }
  }
};

postsSearchInput.addEventListener("keypress", (e) => {
  if (e.key === "Enter") postsSearchBtn.click();
});

menuManagePosts.addEventListener("click", (e) => {
  e.preventDefault();
  openPostsOverlay();
});

// ==================== SAVED POSTS OVERLAY ====================
const savedPostsOverlay = document.getElementById("savedPostsOverlay");
const savedPostsModal = document.getElementById("savedPostsModal");
const savedPostsCloseBtn = document.getElementById("savedPostsCloseBtn");
const savedPostsList = document.getElementById("savedPostsList");
const savedSearchInput = document.getElementById("savedSearchInput");
const savedSearchButton = document.getElementById("savedSearchButton");
const savedFilterButton = document.getElementById("savedFilterButton");
const savedFilterMenu = document.getElementById("savedFilterMenu");
const savedFilterOptions = document.querySelectorAll(".saved-filter-option");

// Dữ liệu bài viết đã lưu - load từ localStorage
let savedPostsData = [];

// Khai báo biến trước khi sử dụng
let currentFilter = "all";
let filteredPosts = [];

// Load dữ liệu từ localStorage khi trang load
function loadSavedPostsFromStorage() {
  try {
    const saved = localStorage.getItem('greenmap_saved_posts');
    if (saved) {
      savedPostsData = JSON.parse(saved);
      console.log('Đã load', savedPostsData.length, 'bài viết đã lưu từ localStorage');
    } else {
      savedPostsData = [];
    }
  } catch (error) {
    console.error('Lỗi khi load dữ liệu từ localStorage:', error);
    savedPostsData = [];
  }
  // Cập nhật filteredPosts sau khi load xong
  filteredPosts = [...savedPostsData];
}

// Lưu dữ liệu vào localStorage
function saveSavedPostsToStorage() {
  try {
    localStorage.setItem('greenmap_saved_posts', JSON.stringify(savedPostsData));
    console.log('Đã lưu', savedPostsData.length, 'bài viết vào localStorage');
  } catch (error) {
    console.error('Lỗi khi lưu dữ liệu vào localStorage:', error);
    // Nếu localStorage đầy, thử xóa một số item cũ
    if (error.name === 'QuotaExceededError') {
      alert('⚠️ Bộ nhớ đã đầy. Vui lòng xóa một số bài viết đã lưu.');
    }
  }
}

// Khởi tạo: load dữ liệu khi trang load
loadSavedPostsFromStorage();

// Mở saved posts overlay
function openSavedPostsOverlay() {
  closeSidePanel();
  savedPostsOverlay.classList.add("active");
  document.body.style.overflow = "hidden";
  renderSavedPosts();
}

// Đóng saved posts overlay
function closeSavedPostsOverlay() {
  savedPostsOverlay.classList.remove("active");
  document.body.style.overflow = "";
  savedFilterMenu.classList.remove("active");
}

// Render danh sách bài viết đã lưu
function renderSavedPosts() {
  savedPostsList.innerHTML = "";

  if (filteredPosts.length === 0) {
    savedPostsList.innerHTML = '<p style="text-align: center; color: #666; padding: 40px;">Không có bài viết nào</p>';
    return;
  }

  filteredPosts.forEach((post) => {
    const postItem = document.createElement("div");
    postItem.className = "saved-post-item";

    // Lấy icon và text từ top-bar
    const categoryText = post.category === "dovat" ? "đồ vật" : "địa điểm";
    const categoryIcon = post.category === "dovat" 
      ? '<img src="/image/dovat.png" alt="Đồ vật" style="width: 16px; height: 16px; object-fit: contain; vertical-align: middle;" />'
      : '<img src="/image/diadiem.png" alt="Địa điểm" style="width: 16px; height: 16px; object-fit: contain; vertical-align: middle;" />';

    // Lấy ảnh ngẫu nhiên từ bài viết
    let thumbnailHTML = post.thumbnail; // Fallback: emoji
    if (post.postData && post.postData.images && post.postData.images.length > 0) {
      // Chọn ngẫu nhiên một ảnh từ danh sách
      const randomIndex = Math.floor(Math.random() * post.postData.images.length);
      const randomImage = post.postData.images[randomIndex];
      const imageUrl = randomImage.imageurl || randomImage.ImageURL;
      if (imageUrl) {
        thumbnailHTML = `<img src="${imageUrl}" alt="${escapeHtml(post.title)}" class="saved-post-thumbnail-img" />`;
      }
    }

    postItem.innerHTML = `
      <div class="saved-post-thumbnail">${thumbnailHTML}</div>
      <div class="saved-post-content">
        <h3 class="saved-post-title">${post.title}</h3>
        <div class="saved-post-meta">
          <span>đã lưu vào ngày ${post.savedDate}</span>
          <span>•</span>
          <span class="saved-post-category">${categoryText} ${categoryIcon}</span>
        </div>
        <button class="saved-post-delete" data-id="${post.id}">
          xóa bài viết 🗑
        </button>
      </div>
      <a href="#" class="saved-post-view-detail" data-id="${post.id}">xem chi tiết</a>
    `;

    savedPostsList.appendChild(postItem);
  });

  // Thêm event listeners cho các nút xóa và xem chi tiết
  document.querySelectorAll(".saved-post-delete").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.preventDefault();
      const postId = parseInt(btn.getAttribute("data-id"));
      deleteSavedPost(postId);
    });
  });

  document.querySelectorAll(".saved-post-view-detail").forEach((link) => {
    link.addEventListener("click", (e) => {
      e.preventDefault();
      const postId = parseInt(link.getAttribute("data-id"));
      // Tìm bài viết trong savedPostsData
      const savedPost = savedPostsData.find(p => p.id === postId);
      if (savedPost && savedPost.postData) {
        // Đóng overlay và mở modal chi tiết với dữ liệu đã lưu
        closeSavedPostsOverlay();
        showPostDetailModal(savedPost.postData);
      } else {
        // Nếu không có postData, fetch từ API
        viewPostDetail(postId);
      }
    });
  });
}

// Xóa bài viết đã lưu
function deleteSavedPost(postId) {
  if (confirm("Bạn có chắc muốn xóa bài viết này khỏi danh sách đã lưu?")) {
    savedPostsData = savedPostsData.filter((post) => post.id !== postId);
    saveSavedPostsToStorage(); // Lưu vào localStorage sau khi xóa
    applyFilters();
    console.log("Đã xóa bài viết ID:", postId);
  }
}

// Xem chi tiết bài viết
async function viewPostDetail(postId) {
  console.log("Xem chi tiết bài viết ID:", postId);
  try {
    const response = await fetch(`${API_BASE_URL}/posts/${postId}`, {
      credentials: 'include'
    });

    if (!response.ok) {
      throw new Error('Không thể tải chi tiết bài đăng');
    }

    const data = await response.json();
    const post = data.post;

    // Hiển thị modal chi tiết
    showPostDetailModal(post);
  } catch (error) {
    console.error('Error viewing post detail:', error);
    alert('Không thể tải chi tiết bài đăng. Vui lòng thử lại sau.');
  }
}

// Fetch user info by userid
async function fetchUserInfo(userId) {
  try {
    // Đảm bảo userId là số nguyên hợp lệ
    const numericUserId = parseInt(userId);
    if (isNaN(numericUserId) || numericUserId <= 0) {
      console.error('[Frontend] Invalid userId:', userId);
      return null;
    }
    
    const url = `${API_BASE_URL}/users/${numericUserId}`;
    console.log('[Frontend] Fetching user info from:', url);
    
    const response = await fetch(url, {
      credentials: 'include'
    });
    
    if (response.ok) {
      const data = await response.json();
      console.log('[Frontend] User info received:', {
        userId: numericUserId,
        displayname: data.user?.displayname,
        fullname: data.user?.fullname,
        email: data.user?.email
      });
      return data.user || null;
    } else {
      console.error('[Frontend] Failed to fetch user info:', response.status, response.statusText);
    }
  } catch (error) {
    console.error('[Frontend] Error fetching user info:', error);
  }
  return null;
}

// Hiển thị modal chi tiết bài đăng
function showPostDetailModal(post) {
  const overlay = document.getElementById('postDetailOverlay');
  const modal = document.getElementById('postDetailModal');
  const titleElement = document.getElementById('postDetailTitle');
  const authorElement = document.getElementById('postDetailAuthor');
  const bodyElement = document.getElementById('postDetailBody');
  const closeBtn = document.getElementById('postDetailCloseBtn');
  const btnCloseDetail = document.getElementById('btnCloseDetail');
  const btnShareFacebook = document.getElementById('btnShareFacebook');

  // Set title
  titleElement.textContent = escapeHtml(post.title || 'Chi tiết bài đăng');

  // Set author info (bài đăng của + displayname)
  // Đảm bảo lấy userId đúng và parse thành số
  let userId = post.userid || post.userID || post.UserID || null;
  if (userId) {
    userId = parseInt(userId);
    if (isNaN(userId) || userId <= 0) {
      userId = null;
    }
  }
  
  if (authorElement) {
    // Ưu tiên lấy authorname từ post (đã JOIN trong SQL)
    if (post.authorname || post.authorName) {
      const authorName = post.authorname || post.authorName;
      authorElement.textContent = `bài đăng của ${escapeHtml(authorName)}`;
      authorElement.style.display = 'block';
    } else if (post.user || post.author) {
      // User info already in post object
      const userInfo = post.user || post.author;
      const displayName = userInfo.displayname || userInfo.fullname || userInfo.email || `User ${userId || 'N/A'}`;
      authorElement.textContent = `bài đăng của ${escapeHtml(displayName)}`;
      authorElement.style.display = 'block';
    } else if (userId) {
      // Need to fetch user info
      authorElement.textContent = 'Đang tải...';
      authorElement.style.display = 'block';
      
      console.log('[Frontend] Fetching user info for userId:', userId, typeof userId);
      
      fetchUserInfo(userId).then(userInfo => {
        if (userInfo) {
          // Debug log
          console.log('[Frontend] Fetched user info:', {
            userId: userId,
            displayname: userInfo.displayname,
            fullname: userInfo.fullname,
            email: userInfo.email
          });
          
          // Priority: displayname > fullname > email > userid
          const displayName = userInfo.displayname || userInfo.fullname || userInfo.email;
          
          if (displayName) {
            authorElement.textContent = `bài đăng của ${escapeHtml(displayName)}`;
          } else {
            // Only use userid as last resort
            authorElement.textContent = `bài đăng của User ${userId}`;
          }
        } else {
          // Fallback to userid if fetch fails
          console.warn('[Frontend] Failed to fetch user info for userId:', userId);
          authorElement.textContent = `bài đăng của User ${userId}`;
        }
      }).catch(error => {
        console.error('[Frontend] Error fetching user info:', error);
        // Fallback to userid if fetch fails
        authorElement.textContent = `bài đăng của User ${userId}`;
      });
    } else {
      authorElement.style.display = 'none';
    }
  }

  // Build content
  const categoryText = post.category === 'Địa điểm' || post.category === 'Địa điểm'
    ? 'Địa điểm'
    : 'Đồ vật';

  let imagesHTML = '';
  if (post.images && post.images.length > 0) {
    if (post.images.length === 1) {
      imagesHTML = `
        <div class="post-detail-image-single">
          <img src="${post.images[0].imageurl}" alt="${escapeHtml(post.title)}" class="post-detail-image" />
        </div>
      `;
    } else {
      imagesHTML = `
        <div class="post-detail-images-grid">
          ${post.images.map(img => `
            <div class="image-wrapper">
              <img src="${img.imageurl}" alt="${escapeHtml(post.title)}" />
            </div>
          `).join('')}
        </div>
      `;
    }
  }

  // Tạo badge cho category
  const categoryBadgeClass = categoryText === 'Địa điểm' ? 'badge-diadiem' : 'badge-dovat';
  const categoryIcon = categoryText === 'Địa điểm' 
    ? '<img src="/image/diadiem.png" alt="Địa điểm" class="badge-icon" />'
    : '<img src="/image/dovat.png" alt="Đồ vật" class="badge-icon" />';
  
  bodyElement.innerHTML = `
    <!-- Section: Thông tin cơ bản -->
    <div class="post-detail-section">
      <div class="post-detail-section-content">
        <div class="info-row">
          <div class="info-item">
            <span class="info-label">Danh mục</span>
            <span class="info-badge ${categoryBadgeClass}">
              ${categoryIcon}
              <span>${categoryText}</span>
            </span>
          </div>
          <div class="info-item">
            <span class="info-label">Tình trạng</span>
            <span class="info-badge badge-condition">${escapeHtml(post.condition || 'N/A')}</span>
          </div>
        </div>
      </div>
    </div>

    <!-- Section: Địa chỉ -->
    ${post.address ? `
    <div class="post-detail-section">
      <div class="post-detail-section-header">
        <h3 class="section-title">📍 Địa chỉ</h3>
      </div>
      <div class="post-detail-section-content">
        <p class="address-text">${escapeHtml(post.address)}</p>
      </div>
    </div>
    ` : ''}

    <!-- Section: Mô tả -->
    ${post.description ? `
    <div class="post-detail-section">
      <div class="post-detail-section-header">
        <h3 class="section-title">📝 Mô tả</h3>
      </div>
      <div class="post-detail-section-content">
        <p class="description-text">${escapeHtml(post.description)}</p>
      </div>
    </div>
    ` : ''}

    <!-- Section: Hình ảnh -->
    ${imagesHTML ? `
    <div class="post-detail-section">
      <div class="post-detail-section-header">
        <h3 class="section-title">🖼️ Hình ảnh</h3>
      </div>
      <div class="post-detail-section-content">
        ${imagesHTML}
      </div>
    </div>
    ` : ''}

    <!-- Section: Liên hệ -->
    ${post.contactemail || post.contactphone ? `
    <div class="post-detail-section">
      <div class="post-detail-section-header">
        <h3 class="section-title">📞 Thông tin liên hệ</h3>
      </div>
      <div class="post-detail-section-content">
        ${post.contactphone ? `
        <div class="contact-item">
          <span class="contact-icon">📱</span>
          <a href="tel:${escapeHtml(post.contactphone)}" class="contact-link">${escapeHtml(post.contactphone)}</a>
        </div>
        ` : ''}
        ${post.contactemail ? `
        <div class="contact-item">
          <span class="contact-icon">✉️</span>
          <a href="mailto:${escapeHtml(post.contactemail)}" class="contact-link">${escapeHtml(post.contactemail)}</a>
        </div>
        ` : ''}
      </div>
    </div>
    ` : ''}
  `;

  // Set up Facebook share - đồ vật nội dung bài đăng đầy đủ
  const shareUrl = window.location.origin + '/trangchu/index.html?post=' + (post.postid || post.PostID);
  
  // Tạo nội dung đồ vật đầy đủ
  let shareContent = `${post.title || 'Bài đăng'}\n\n`;
  if (post.description) {
    shareContent += `Mô tả: ${post.description}\n\n`;
  }
  if (post.address) {
    shareContent += `Địa chỉ: ${post.address}\n\n`;
  }
  if (post.contactphone) {
    shareContent += `Liên hệ: ${post.contactphone}\n`;
  }
  if (post.contactemail) {
    shareContent += `Email: ${post.contactemail}\n`;
  }
  shareContent += `\nXem chi tiết tại: ${shareUrl}`;
  
  btnShareFacebook.onclick = () => {
    shareToFacebook(shareUrl, shareContent);
  };

  // Set up nút Lưu bài viết
  const btnSavePost = document.getElementById('btnSavePost');
  const postId = post.postid || post.PostID;
  
  // Kiểm tra xem bài viết đã được lưu chưa
  const isAlreadySaved = savedPostsData.some(p => p.id === postId);
  if (isAlreadySaved) {
    btnSavePost.textContent = '✓ Đã lưu';
    btnSavePost.disabled = true;
    btnSavePost.style.opacity = '0.6';
    btnSavePost.style.cursor = 'not-allowed';
  } else {
    btnSavePost.textContent = 'Lưu bài viết';
    btnSavePost.disabled = false;
    btnSavePost.style.opacity = '1';
    btnSavePost.style.cursor = 'pointer';
  }
  
  btnSavePost.onclick = () => {
    if (isAlreadySaved) {
      alert('Bài viết này đã được lưu rồi!');
      return;
    }
    
    // Lưu bài viết vào danh sách
    const today = new Date();
    const savedDate = `${today.getDate()}/${today.getMonth() + 1}/${today.getFullYear()}`;
    
    // Xác định category và thumbnail
    const category = categoryText === 'Địa điểm' ? 'diadiem' : 'dovat';
    const thumbnail = category === 'diadiem' ? '📍' : '📦';
    
    const savedPost = {
      id: postId,
      title: post.title || 'Bài đăng',
      category: category,
      savedDate: savedDate,
      thumbnail: thumbnail,
      postData: post // Lưu toàn bộ dữ liệu bài đăng để có thể xem chi tiết sau
    };
    
    savedPostsData.unshift(savedPost); // Thêm vào đầu danh sách
    saveSavedPostsToStorage(); // Lưu vào localStorage
    applyFilters(); // Cập nhật danh sách đã lọc
    
    // Cập nhật UI nút
    btnSavePost.textContent = '✓ Đã lưu';
    btnSavePost.disabled = true;
    btnSavePost.style.opacity = '0.6';
    btnSavePost.style.cursor = 'not-allowed';
    
    // Nếu side-panel đang mở, refresh danh sách
    if (savedPostsOverlay.classList.contains('active')) {
      renderSavedPosts();
    }
    
    alert('✅ Đã lưu bài viết vào danh sách yêu thích!');
    console.log('Đã lưu bài viết:', savedPost);
  };

  // Set up nút Nhận lấy
  const btnTakeItem = document.getElementById('btnTakeItem');
  btnTakeItem.onclick = () => {
    const confirmed = confirm('Bạn có đồng ý đến lấy và thực hiện đúng nghĩa vụ không?');
    if (confirmed) {
      // Có thể thêm logic xử lý khi người dùng đồng ý
      alert('Cảm ơn bạn! Vui lòng liên hệ với người đăng để xác nhận.');
      // Có thể gửi thông báo hoặc lưu thông tin vào database ở đây
    }
  };

  // Set up close handlers
  closeBtn.onclick = closePostDetailModal;
  btnCloseDetail.onclick = closePostDetailModal;
  overlay.onclick = (e) => {
    if (e.target === overlay) {
      closePostDetailModal();
    }
  };

  // Show modal
  overlay.classList.add('active');
  document.body.style.overflow = 'hidden';
}

// Đóng modal chi tiết
function closePostDetailModal() {
  const overlay = document.getElementById('postDetailOverlay');
  overlay.classList.remove('active');
  document.body.style.overflow = '';
}

// Đồ vật lên Facebook - đồ vật nội dung bài đăng đầy đủ
function shareToFacebook(url, text) {
  // Sử dụng quote parameter để đồ vật nội dung đầy đủ
  const facebookUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}&quote=${encodeURIComponent(text)}`;
  window.open(facebookUrl, 'facebook-share-dialog', 'width=626,height=436');
}

// Áp dụng filter
function applyFilters() {
  let filtered = [...savedPostsData];

  // Filter theo category
  if (currentFilter !== "all") {
    filtered = filtered.filter((post) => post.category === currentFilter);
  }

  // Filter theo search term
  const searchTerm = savedSearchInput.value.trim().toLowerCase();
  if (searchTerm) {
    filtered = filtered.filter((post) =>
      post.title.toLowerCase().includes(searchTerm)
    );
  }

  filteredPosts = filtered;
  renderSavedPosts();
}

// Event listeners
savedPostsCloseBtn.addEventListener("click", closeSavedPostsOverlay);

savedPostsOverlay.addEventListener("click", (e) => {
  if (e.target === savedPostsOverlay) {
    closeSavedPostsOverlay();
  }
});

// Filter button toggle
savedFilterButton.addEventListener("click", (e) => {
  e.stopPropagation();
  savedFilterMenu.classList.toggle("active");
});

// Đóng filter menu khi click bên ngoài
document.addEventListener("click", (e) => {
  if (!savedFilterButton.contains(e.target) && !savedFilterMenu.contains(e.target)) {
    savedFilterMenu.classList.remove("active");
  }
});

// Filter options
savedFilterOptions.forEach((option) => {
  option.addEventListener("click", (e) => {
    e.stopPropagation();
    
    // Remove active class from all options
    savedFilterOptions.forEach((opt) => opt.classList.remove("active"));
    
    // Add active class to clicked option
    option.classList.add("active");
    
    // Update current filter
    currentFilter = option.getAttribute("data-filter");
    
    // Apply filters
    applyFilters();
    
    // Close filter menu
    savedFilterMenu.classList.remove("active");
  });
});

// Search functionality
savedSearchButton.addEventListener("click", () => {
  applyFilters();
});

savedSearchInput.addEventListener("keypress", (e) => {
  if (e.key === "Enter") {
    applyFilters();
  }
});

// Click vào menu item
menuSavedPosts.addEventListener("click", (e) => {
  e.preventDefault();
  openSavedPostsOverlay();
});

// ==================== NOTIFICATIONS ====================
const notificationsOverlay = document.getElementById("notificationsOverlay");
const notificationsClose = document.getElementById("notificationsClose");
const notificationsContent = document.getElementById("notificationsContent");
const notificationsEmpty = document.getElementById("notificationsEmpty");

// Mở panel thông báo
function openNotificationsPanel() {
  if (notificationsOverlay) {
    notificationsOverlay.classList.add("active");
    loadNotifications();
  }
}

// Đóng panel thông báo
function closeNotificationsPanel() {
  if (notificationsOverlay) {
    notificationsOverlay.classList.remove("active");
  }
}

// Load danh sách thông báo
async function loadNotifications() {
  try {
    console.log('[Notifications] Loading notifications...');
    const response = await fetch("/api/Notification", {
      credentials: "include",
    });
    
    console.log('[Notifications] Response status:', response.status);
    
    if (response.ok) {
      const data = await response.json();
      console.log('[Notifications] Received data:', data);
      console.log('[Notifications] Number of notifications:', data.notifications?.length || 0);
      
      // Sort notifications: Urgent first, then by unread, then by date
      const sortedNotifications = (data.notifications || []).sort((a, b) => {
        // Priority order: Urgent > High > Normal > Low
        const priorityOrder = { 'Urgent': 1, 'High': 2, 'Normal': 3, 'Low': 4 };
        const aPriority = priorityOrder[a.priority] || 5;
        const bPriority = priorityOrder[b.priority] || 5;
        
        if (aPriority !== bPriority) {
          return aPriority - bPriority;
        }
        
        // If same priority, unread first
        if (a.unread !== b.unread) {
          return a.unread ? -1 : 1;
        }
        
        // If same unread status, newest first
        return new Date(b.createdAt) - new Date(a.createdAt);
      });
      
      console.log('[Notifications] Sorted notifications:', sortedNotifications);
      renderNotifications(sortedNotifications);
      
      // Update notification badge count - show total notifications (not just unread)
      const totalCount = sortedNotifications.length;
      
      console.log('[Notifications] Updating badge with total count:', totalCount, 'notifications');
      displayNotificationBadge(totalCount);
    } else {
      const errorData = await response.json().catch(() => ({}));
      console.error('[Notifications] API error:', response.status, errorData);
      // Demo data nếu API chưa có
      const demoNotifications = [
        {
          id: 1,
          author: "Nguyễn Văn A",
          postTitle: "Chia sẻ đồ dùng học tập tại Đà Nẵng",
          time: "2 giờ trước",
          unread: true,
          postId: 123
        },
        {
          id: 2,
          author: "Trần Thị B",
          postTitle: "Địa điểm tình nguyện tại trường tiểu học",
          time: "5 giờ trước",
          unread: true,
          postId: 124
        },
        {
          id: 3,
          author: "Lê Văn C",
          postTitle: "Chia sẻ quần áo cũ cho người nghèo",
          time: "1 ngày trước",
          unread: false,
          postId: 125
        }
      ];
      renderNotifications(demoNotifications);
    }
  } catch (error) {
    console.error("Error loading notifications:", error);
    // Demo data khi có lỗi
    renderNotifications([]);
  }
}

// Render danh sách thông báo
function renderNotifications(notifications) {
  console.log('[Notifications] renderNotifications called with:', notifications);
  if (!notificationsContent) {
    console.error('[Notifications] notificationsContent not found!');
    return;
  }

  if (notifications.length === 0) {
    notificationsContent.innerHTML = `
      <div class="notifications-empty">
        <div class="empty-icon">📭</div>
        <div class="empty-text">Chưa có thông báo nào</div>
      </div>
    `;
    return;
  }

  // Ẩn empty state
  if (notificationsEmpty) {
    notificationsEmpty.classList.add("hidden");
  }

  notificationsContent.innerHTML = notifications
    .map(
      (notification) => {
        const priority = notification.priority || 'Normal';
        const isUrgent = priority === 'Urgent';
        const priorityBadge = isUrgent ? '<span class="notification-priority-badge urgent">⚠️ Ưu tiên</span>' : 
                               priority === 'High' ? '<span class="notification-priority-badge high">🔴 Quan trọng</span>' : '';
        
        const title = notification.title || notification.message || 'Thông báo';
        const message = notification.message || '';
        const entityType = notification.relatedEntityType || '';
        const entityId = notification.relatedEntityID || notification.relatedEntityId || '';
        
        // Determine action URL
        let actionURL = notification.actionURL;
        if (!actionURL && entityType && entityId) {
          if (entityType === 'Post') {
            actionURL = `/review/review.html?type=post&id=${entityId}`;
          } else if (entityType === 'Organization') {
            actionURL = `/review/review.html?type=organization&id=${entityId}`;
          } else if (entityType === 'Volunteer') {
            actionURL = `/review/review.html?type=volunteer&id=${entityId}`;
          }
        }
        
        return `
    <div class="notification-item ${notification.unread ? "unread" : ""} ${isUrgent ? "urgent" : ""}" data-id="${notification.id}">
      <div class="notification-header-info">
        <div class="notification-title-row">
          <div class="notification-title">${escapeHtml(title)}</div>
          ${priorityBadge}
        </div>
        <div class="notification-time">
          <span class="notification-time-icon">🕐</span>
          <span>${notification.time || 'Vừa xong'}</span>
        </div>
      </div>
      ${message ? `
      <div class="notification-content-text">
        <div class="notification-message">${escapeHtml(message)}</div>
      </div>
      ` : ''}
      <div class="notification-actions">
        ${actionURL ? `
        <button class="notification-btn notification-btn-view" data-action-url="${actionURL}">
          <span>👁️</span>
          <span>Xem chi tiết</span>
        </button>
        ` : ''}
        <button class="notification-btn notification-btn-delete" data-id="${notification.id}">
          <span>🗑️</span>
        </button>
      </div>
    </div>
  `;
      }
    )
    .join("");

  // Thêm event listeners cho các button
  const viewButtons = notificationsContent.querySelectorAll(
    ".notification-btn-view"
  );
  viewButtons.forEach((btn) => {
    btn.addEventListener("click", (e) => {
      const actionURL = btn.getAttribute("data-action-url");
      if (actionURL) {
        // Mark notification as read
        const notificationId = btn.closest('.notification-item')?.getAttribute('data-id');
        if (notificationId) {
          markNotificationAsRead(notificationId);
        }
        
        // Check if this is a volunteer status URL
        const volunteerMatch = actionURL.match(/volunteer-status\.html\?id=(\d+)/);
        if (volunteerMatch) {
          const volunteerId = volunteerMatch[1];
          closeNotificationsPanel();
          openVolunteerStatusModal(volunteerId);
        } else {
          // Navigate to action URL for other types
          window.location.href = actionURL;
        }
      }
    });
  });

  const deleteButtons = notificationsContent.querySelectorAll(
    ".notification-btn-delete"
  );
  deleteButtons.forEach((btn) => {
    btn.addEventListener("click", (e) => {
      const notificationId = btn.getAttribute("data-id");
      const notificationItem = btn.closest(".notification-item");
      if (notificationId && notificationItem) {
        deleteNotification(notificationId, notificationItem);
      }
    });
  });
}

// Mark notification as read
async function markNotificationAsRead(notificationId) {
  try {
    await fetch(`/api/Notification/${notificationId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'include',
      body: JSON.stringify({ isRead: true })
    });
    
    // Update notification badge count after marking as read
    updateNotificationCount();
  } catch (error) {
    console.error('Error marking notification as read:', error);
  }
}

// ==================== VOLUNTEER STATUS MODAL ====================
// Open volunteer status modal
function openVolunteerStatusModal(volunteerId) {
  const modal = document.getElementById('volunteerStatusOverlay');
  if (modal) {
    modal.style.display = 'flex';
    loadVolunteerStatusData(volunteerId);
  }
}

// Close volunteer status modal
function closeVolunteerStatusModal() {
  const modal = document.getElementById('volunteerStatusOverlay');
  if (modal) {
    modal.style.display = 'none';
  }
}

// Load volunteer status data
async function loadVolunteerStatusData(volunteerId) {
  const loadingIndicator = document.getElementById('volunteerStatusLoading');
  const errorMessage = document.getElementById('volunteerStatusError');
  const content = document.getElementById('volunteerStatusContent');
  
  // Show loading, hide others
  loadingIndicator.style.display = 'block';
  errorMessage.style.display = 'none';
  content.style.display = 'none';
  
  try {
    const response = await fetch(`${API_BASE_URL}/volunteers/my/${volunteerId}`, {
      credentials: 'include'
    });
    
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({ error: 'Không thể tải thông tin đơn đăng ký.' }));
      throw new Error(errorData.error || `Lỗi ${response.status}`);
    }
    
    const data = await response.json();
    const volunteer = data.volunteer;
    const files = data.files || [];
    
    // Hide loading, show content
    loadingIndicator.style.display = 'none';
    content.style.display = 'block';
    
    // Update status badge
    updateVolunteerStatusBadge(volunteer.Status);
    
    // Update details
    document.getElementById('volunteerDetailFullName').textContent = escapeHtml(volunteer.FullName || 'N/A');
    document.getElementById('volunteerDetailDateOfBirth').textContent = formatDate(volunteer.DateOfBirth);
    document.getElementById('volunteerDetailEmail').textContent = escapeHtml(volunteer.Email || 'N/A');
    
    const socialMediaLink = document.getElementById('volunteerDetailSocialMedia');
    if (volunteer.SocialMedia) {
      socialMediaLink.href = volunteer.SocialMedia;
      socialMediaLink.textContent = escapeHtml(volunteer.SocialMedia);
    } else {
      socialMediaLink.textContent = 'N/A';
    }
    
    document.getElementById('volunteerDetailAddress').textContent = escapeHtml(volunteer.PermanentAddress || 'N/A');
    document.getElementById('volunteerDetailClubName').textContent = escapeHtml(volunteer.ClubName || 'N/A');
    document.getElementById('volunteerDetailClubRole').textContent = escapeHtml(volunteer.ClubRole || 'N/A');
    
    // Club logo
    const clubLogoSection = document.getElementById('volunteerDetailClubLogoSection');
    const clubLogo = document.getElementById('volunteerDetailClubLogo');
    if (volunteer.ClubLogoPath) {
      clubLogo.src = '/' + volunteer.ClubLogoPath;
      clubLogoSection.style.display = 'block';
    } else {
      clubLogoSection.style.display = 'none';
    }
    
    document.getElementById('volunteerDetailAffiliatedOrg').textContent = escapeHtml(volunteer.AffiliatedOrganization || 'N/A');
    
    const activityLinksLink = document.getElementById('volunteerDetailActivityLinks');
    if (volunteer.ActivityLinks) {
      activityLinksLink.href = volunteer.ActivityLinks;
      activityLinksLink.textContent = escapeHtml(volunteer.ActivityLinks);
    } else {
      activityLinksLink.textContent = 'N/A';
    }
    
    document.getElementById('volunteerDetailActivityDescription').textContent = escapeHtml(volunteer.ActivityDescription || 'Không có mô tả');
    document.getElementById('volunteerDetailAchievements').textContent = escapeHtml(volunteer.Achievements || 'Không có');
    
    // Files
    const filesSection = document.getElementById('volunteerDetailFilesSection');
    const filesList = document.getElementById('volunteerDetailFilesList');
    if (files.length > 0) {
      filesList.innerHTML = files.map(file => {
        if (file.FileType.startsWith('image/')) {
          return `
            <div class="volunteer-file-item">
              <img src="/${file.FilePath}" alt="${escapeHtml(file.FileName)}" class="volunteer-file-image">
              <span class="volunteer-file-name">${escapeHtml(file.FileName)}</span>
            </div>
          `;
        } else {
          return `
            <div class="volunteer-file-item">
              <a href="/${file.FilePath}" download class="volunteer-file-link">
                📎 ${escapeHtml(file.FileName)} (${formatFileSize(file.FileSize)})
              </a>
            </div>
          `;
        }
      }).join('');
      filesSection.style.display = 'block';
    } else {
      filesSection.style.display = 'none';
    }
    
    document.getElementById('volunteerDetailRegisteredDate').textContent = formatDate(volunteer.RegisteredDate);
    
  } catch (error) {
    console.error('Error loading volunteer status data:', error);
    loadingIndicator.style.display = 'none';
    errorMessage.style.display = 'block';
    errorMessage.textContent = error.message || 'Không thể tải thông tin đơn đăng ký. Vui lòng thử lại sau.';
  }
}

// Update volunteer status badge
function updateVolunteerStatusBadge(status) {
  const statusBadge = document.getElementById('volunteerStatusBadge');
  const statusText = statusBadge.querySelector('.volunteer-status-text');
  const statusIcon = statusBadge.querySelector('.volunteer-status-icon');
  const statusDescription = document.getElementById('volunteerStatusDescription');
  
  statusBadge.className = 'volunteer-status-badge';
  
  switch(status) {
    case 'Pending':
      statusBadge.classList.add('pending');
      statusIcon.textContent = '⏳';
      statusText.textContent = 'Chờ duyệt';
      statusDescription.textContent = 'Đơn đăng ký của bạn đang chờ được xem xét và duyệt bởi ban quản trị.';
      break;
    case 'Approved':
      statusBadge.classList.add('approved');
      statusIcon.textContent = '✅';
      statusText.textContent = 'Đã duyệt';
      statusDescription.textContent = 'Đơn đăng ký của bạn đã được duyệt thành công!';
      break;
    case 'Rejected':
      statusBadge.classList.add('rejected');
      statusIcon.textContent = '❌';
      statusText.textContent = 'Đã từ chối';
      statusDescription.textContent = 'Đơn đăng ký của bạn đã bị từ chối. Vui lòng kiểm tra lại thông tin và gửi đơn mới nếu cần.';
      break;
    default:
      statusBadge.classList.add('unknown');
      statusIcon.textContent = '❓';
      statusText.textContent = status || 'Không xác định';
      statusDescription.textContent = '';
  }
}

// Helper function to format file size
function formatFileSize(bytes) {
  if (!bytes) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
}

// Helper function to format date
function formatDate(dateString) {
  if (!dateString) return 'N/A';
  try {
    const date = new Date(dateString);
    return date.toLocaleDateString('vi-VN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    });
  } catch (e) {
    return dateString;
  }
}

// Xóa thông báo
async function deleteNotification(notificationId, notificationElement) {
  try {
    // Animation xóa
    notificationElement.style.transform = "translateX(100%)";
    notificationElement.style.opacity = "0";
    notificationElement.style.transition = "all 0.3s ease";

    setTimeout(async () => {
      try {
        const response = await fetch(`/api/Notification/${notificationId}`, {
          method: "DELETE",
          credentials: "include",
        });

        if (response.ok) {
          notificationElement.remove();
          
          // Update notification badge count after successful deletion
          updateNotificationCount();
          
          // Kiểm tra nếu không còn thông báo nào
          const remainingNotifications =
            notificationsContent.querySelectorAll(".notification-item");
          if (remainingNotifications.length === 0) {
            loadNotifications(); // Reload để hiển thị empty state
          }
        } else {
          // Nếu xóa thất bại, khôi phục lại
          notificationElement.style.transform = "";
          notificationElement.style.opacity = "";
          alert("Không thể xóa thông báo. Vui lòng thử lại.");
        }
      } catch (error) {
        console.error("Error deleting notification:", error);
        notificationElement.style.transform = "";
        notificationElement.style.opacity = "";
      }
    }, 300);
  } catch (error) {
    console.error("Error in deleteNotification:", error);
  }
}

// Event listeners
if (menuNotifications) {
  menuNotifications.addEventListener("click", (e) => {
    e.preventDefault();
    openNotificationsPanel();
  });
}

if (notificationsClose) {
  notificationsClose.addEventListener("click", (e) => {
    e.preventDefault();
    closeNotificationsPanel();
  });
}

// Đóng khi click bên ngoài
if (notificationsOverlay) {
  notificationsOverlay.addEventListener("click", (e) => {
    if (e.target === notificationsOverlay) {
      closeNotificationsPanel();
    }
  });
}

menuContributions.addEventListener("click", (e) => {
  e.preventDefault();
  alert("Chức năng đang được phát triển: Đóng góp");
});

menuHelp.addEventListener("click", (e) => {
  e.preventDefault();
  alert("Chức năng đang được phát triển: Trợ giúp");
});

// Event listeners cho các nút action (Đồ vật và Địa điểm)
if (btnDoVat) {
  btnDoVat.addEventListener("click", (e) => {
    e.preventDefault();
    
    // Toggle: nếu đang filter "dovat" thì bỏ filter, nếu không thì set filter
    if (currentCategoryFilter === 'dovat') {
      // Bỏ filter - hiển thị tất cả
      currentCategoryFilter = null;
      btnDoVat.classList.remove('active');
      console.log('[Filter] Removed category filter - showing all posts');
    } else {
      // Set filter "dovat"
      currentCategoryFilter = 'dovat';
      btnDoVat.classList.add('active');
      if (btnDiaDiem) {
        btnDiaDiem.classList.remove('active');
      }
      console.log('[Filter] Filtering by category: Đồ vật');
    }
    
    // Áp dụng filter và search
    handleSearch();
  });
}

if (btnDiaDiem) {
  btnDiaDiem.addEventListener("click", (e) => {
    e.preventDefault();
    
    // Toggle: nếu đang filter "diadiem" thì bỏ filter, nếu không thì set filter
    if (currentCategoryFilter === 'diadiem') {
      // Bỏ filter - hiển thị tất cả
      currentCategoryFilter = null;
      btnDiaDiem.classList.remove('active');
      console.log('[Filter] Removed category filter - showing all posts');
    } else {
      // Set filter "diadiem"
      currentCategoryFilter = 'diadiem';
      btnDiaDiem.classList.add('active');
      if (btnDoVat) {
        btnDoVat.classList.remove('active');
      }
      console.log('[Filter] Filtering by category: Địa điểm');
    }
    
    // Áp dụng filter và search
    handleSearch();
  });
}

// ==================== ĐỒNG HÀNH TƯ CÁCH DROPDOWN ====================
if (btnPartnership && partnershipDropdown) {
  btnPartnership.addEventListener("click", (e) => {
    e.stopPropagation();
    btnPartnership.classList.toggle("active");
    partnershipDropdown.classList.toggle("show");
  });

  // Đóng dropdown khi click bên ngoài
  document.addEventListener("click", (e) => {
    if (
      btnPartnership &&
      partnershipDropdown &&
      !btnPartnership.contains(e.target) &&
      !partnershipDropdown.contains(e.target)
    ) {
      btnPartnership.classList.remove("active");
      partnershipDropdown.classList.remove("show");
    }
  });

  // Xử lý click vào các mục trong dropdown
  const dropdownItems = partnershipDropdown.querySelectorAll(".dropdown-item");
  dropdownItems.forEach((item) => {
    item.addEventListener("click", (e) => {
      e.preventDefault();
      const role = item.getAttribute("data-role");
      const roleText = item.querySelector(".dropdown-text").textContent;
      
      console.log(`[Partnership] Đã chọn: ${roleText} (${role})`);
      
      // Đóng dropdown sau khi chọn
      btnPartnership.classList.remove("active");
      partnershipDropdown.classList.remove("show");
      
      // Mở form đăng ký nếu chọn "Tổ chức"
      if (role === "organization") {
        openOrganizationForm();
      }
      // Mở form đăng ký nếu chọn "Tình nguyện viên"
      if (role === "volunteer") {
        openVolunteerForm();
      }
    });
  });
}

// Nút Duyệt bài - chỉ cho Moderator và Admin
if (btnReview) {
  btnReview.addEventListener("click", (e) => {
    e.preventDefault();
    window.location.href = "/review/review.html";
  });
}

// ==================== SEARCH ====================
const searchInput = document.getElementById("searchInput");
const searchButton = document.getElementById("searchButton");
const searchSuggestions = document.getElementById("searchSuggestions");
let selectedSuggestionIndex = -1; // Index của suggestion đang được chọn bằng keyboard

/**
 * Hiển thị search suggestions dropdown
 * @param {string} searchTerm - Từ khóa tìm kiếm
 */
function showSearchSuggestions(searchTerm) {
  console.log('[Suggestions] showSearchSuggestions called with:', searchTerm);
  console.log('[Suggestions] searchSuggestions element:', searchSuggestions);
  console.log('[Suggestions] allPostsData length:', allPostsData?.length || 0);
  
  if (!searchSuggestions) {
    console.error('[Suggestions] searchSuggestions element not found!');
    return;
  }
  
  if (!allPostsData || allPostsData.length === 0) {
    console.log('[Suggestions] No posts data available');
    searchSuggestions.innerHTML = `
      <div class="search-suggestion-empty">
        Đang tải dữ liệu...
      </div>
    `;
    searchSuggestions.classList.add('active');
    return;
  }
  
  const normalizedSearchTerm = normalizeSearchString(searchTerm);
  
  // Lọc posts theo category trước (nếu có)
  let filteredByCategory = allPostsData;
  if (currentCategoryFilter) {
    filteredByCategory = allPostsData.filter(post => {
      const category = post.category || post.Category || '';
      const normalizedCategory = category.toString().trim().toLowerCase();
      
      // Filter theo danh mục: Địa điểm hoặc Đồ vật
      if (currentCategoryFilter === 'diadiem') {
        // Filter "Địa điểm"
        return normalizedCategory === 'địa điểm' || 
               normalizedCategory === 'diadiem' ||
               category === 'Địa điểm';
      } else if (currentCategoryFilter === 'dovat') {
        // Filter "Đồ vật"
        return normalizedCategory === 'đồ vật' || 
               normalizedCategory === 'dovat' ||
               category === 'Đồ vật';
      }
      return true;
    });
  }
  
  // Tìm kiếm trong danh sách posts
  const suggestions = filteredByCategory.filter(post => {
    const title = post.title || post.Title || '';
    const category = post.category || post.Category || '';
    const address = post.address || post.Address || '';
    const description = post.description || post.Description || '';
    
    const normalizedTitle = normalizeSearchString(title);
    const normalizedCategory = normalizeSearchString(category);
    const normalizedAddress = normalizeSearchString(address);
    const normalizedDescription = normalizeSearchString(description);
    
    return normalizedTitle.includes(normalizedSearchTerm) ||
           normalizedCategory.includes(normalizedSearchTerm) ||
           normalizedAddress.includes(normalizedSearchTerm) ||
           normalizedDescription.includes(normalizedSearchTerm);
  }).slice(0, 8); // Giới hạn 8 suggestions
  
  // Render suggestions
  if (suggestions.length === 0) {
    searchSuggestions.innerHTML = `
      <div class="search-suggestion-empty">
        Không tìm thấy kết quả phù hợp
      </div>
    `;
  } else {
    searchSuggestions.innerHTML = suggestions.map((post, index) => {
      const title = post.title || post.Title || 'Không có tiêu đề';
      const category = post.category || post.Category || '';
      const address = post.address || post.Address || '';
      
      // Xác định category
      const normalizedCategory = category.toString().trim().toLowerCase();
      const isDiaDiem = normalizedCategory === 'địa điểm' || 
                        normalizedCategory === 'diadiem';
      const categoryClass = isDiaDiem ? 'diadiem' : 'dovat';
      const categoryText = isDiaDiem ? 'Địa điểm' : 'Đồ vật';
      const categoryIcon = isDiaDiem ? '📍' : '📦';
      
      // Highlight từ khóa trong title
      const highlightedTitle = highlightSearchTerm(title, searchTerm);
      
      return `
        <div class="search-suggestion-item" data-post-id="${post.postid || post.PostID}" data-index="${index}">
          <div class="search-suggestion-icon">${categoryIcon}</div>
          <div class="search-suggestion-content">
            <div class="search-suggestion-title">${highlightedTitle}</div>
            <div class="search-suggestion-meta">
              ${address ? `<span class="search-suggestion-address">${escapeHtml(address)}</span>` : ''}
              <span class="search-suggestion-category ${categoryClass}">
                ${categoryText}
              </span>
            </div>
          </div>
        </div>
      `;
    }).join('');
    
    // Thêm event listeners cho các suggestions
    searchSuggestions.querySelectorAll('.search-suggestion-item').forEach(item => {
      item.addEventListener('click', () => {
        const postId = item.getAttribute('data-post-id');
        const post = suggestions.find(p => (p.postid || p.PostID) == postId);
        if (post) {
          // Set search term và thực hiện search
          searchInput.value = post.title || post.Title || '';
          hideSearchSuggestions();
          handleSearch();
          
          // Fly to marker nếu có
          if (post.latitude && post.longitude) {
            const lat = parseFloat(post.latitude || post.Latitude);
            const lng = parseFloat(post.longitude || post.Longitude);
            if (!isNaN(lat) && !isNaN(lng)) {
              map.flyTo({
                center: [lng, lat],
                zoom: Math.max(map.getZoom(), 15),
                duration: 1000
              });
              
              // Mở popup của marker sau khi fly
              setTimeout(() => {
                const marker = postMarkers.find(m => {
                  try {
                    const el = m.getElement();
                    if (el) {
                      const markerPostId = el.getAttribute('data-post-id');
                      return markerPostId == postId;
                    }
                  } catch (e) {
                    return false;
                  }
                  return false;
                });
                if (marker) {
                  marker.togglePopup();
                } else {
                  console.log(`[Search] Marker not found for post ${postId}, may need to wait for markers to load`);
                }
              }, 1100);
            }
          }
        }
      });
    });
  }
  
  // Trigger animation by adding active class
  // Use requestAnimationFrame to ensure smooth animation
  requestAnimationFrame(() => {
    searchSuggestions.classList.add('active');
  });
  
  selectedSuggestionIndex = -1;
  
  console.log('[Suggestions] Dropdown activated, showing', suggestions.length, 'suggestions');
}

/**
 * Ẩn search suggestions dropdown
 */
function hideSearchSuggestions() {
  if (searchSuggestions) {
    searchSuggestions.classList.remove('active');
    selectedSuggestionIndex = -1;
  }
}

/**
 * Điều hướng suggestions bằng phím mũi tên
 * @param {number} direction - 1: xuống, -1: lên
 */
function navigateSuggestions(direction) {
  const items = searchSuggestions.querySelectorAll('.search-suggestion-item');
  if (items.length === 0) return;
  
  // Remove active class từ item cũ
  if (selectedSuggestionIndex >= 0 && items[selectedSuggestionIndex]) {
    items[selectedSuggestionIndex].classList.remove('active');
  }
  
  // Cập nhật index
  selectedSuggestionIndex += direction;
  if (selectedSuggestionIndex < 0) {
    selectedSuggestionIndex = items.length - 1;
  } else if (selectedSuggestionIndex >= items.length) {
    selectedSuggestionIndex = 0;
  }
  
  // Add active class cho item mới
  if (items[selectedSuggestionIndex]) {
    items[selectedSuggestionIndex].classList.add('active');
    items[selectedSuggestionIndex].scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }
}

/**
 * Highlight từ khóa trong text
 * @param {string} text - Text gốc
 * @param {string} term - Từ khóa cần highlight
 * @returns {string} - HTML với highlighted text
 */
function highlightSearchTerm(text, term) {
  if (!text || !term) return escapeHtml(text);
  
  const normalizedText = normalizeSearchString(text);
  const normalizedTerm = normalizeSearchString(term);
  
  if (!normalizedText.includes(normalizedTerm)) {
    return escapeHtml(text);
  }
  
  // Tìm vị trí của từ khóa trong text gốc (không bỏ dấu)
  const regex = new RegExp(`(${escapeRegex(term)})`, 'gi');
  return escapeHtml(text).replace(regex, '<mark style="background: #fef08a; padding: 2px 0;">$1</mark>');
}

/**
 * Escape regex special characters
 * @param {string} str - String cần escape
 * @returns {string} - Escaped string
 */
function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Hàm xử lý sự kiện tìm kiếm
 */
function handleSearch() {
  const searchTerm = searchInput.value.trim();
  
  console.log('[Search] Tìm kiếm với từ khóa:', searchTerm, 'Category filter:', currentCategoryFilter);
  
  // Lọc posts theo category trước (nếu có)
  let filteredByCategory = allPostsData;
  if (currentCategoryFilter) {
    filteredByCategory = allPostsData.filter(post => {
      const category = post.category || post.Category || '';
      const normalizedCategory = category.toString().trim().toLowerCase();
      
      // Filter theo danh mục: Địa điểm hoặc Đồ vật
      if (currentCategoryFilter === 'diadiem') {
        // Filter "Địa điểm"
        return normalizedCategory === 'địa điểm' || 
               normalizedCategory === 'diadiem' ||
               category === 'Địa điểm';
      } else if (currentCategoryFilter === 'dovat') {
        // Filter "Đồ vật"
        return normalizedCategory === 'đồ vật' || 
               normalizedCategory === 'dovat' ||
               category === 'Đồ vật';
      }
      return true;
    });
    console.log(`[Search] Filtered by category "${currentCategoryFilter}": ${filteredByCategory.length} posts`);
  }
  
  // Nếu không có từ khóa, hiển thị posts đã filter theo category
  if (!searchTerm) {
    console.log('[Search] Không có từ khóa, hiển thị posts theo category filter');
    hideSearchMessage();
    renderFilteredMarkers(filteredByCategory, '', currentCategoryFilter);
    return;
  }
  
  // Tìm kiếm trong danh sách posts đã filter theo category
  const normalizedSearchTerm = normalizeSearchString(searchTerm);
  const filteredPosts = filteredByCategory.filter(post => {
    const title = post.title || post.Title || '';
    const category = post.category || post.Category || '';
    const address = post.address || post.Address || '';
    const description = post.description || post.Description || '';
    
    const normalizedTitle = normalizeSearchString(title);
    const normalizedCategory = normalizeSearchString(category);
    const normalizedAddress = normalizeSearchString(address);
    const normalizedDescription = normalizeSearchString(description);
    
    return normalizedTitle.includes(normalizedSearchTerm) ||
           normalizedCategory.includes(normalizedSearchTerm) ||
           normalizedAddress.includes(normalizedSearchTerm) ||
           normalizedDescription.includes(normalizedSearchTerm);
  });
  
  console.log(`[Search] Found ${filteredPosts.length} posts matching search term`);
  
  // Render lại markers với thông báo
  renderFilteredMarkers(filteredPosts, searchTerm, currentCategoryFilter);
}

// Event listener cho nút tìm kiếm
if (searchButton) {
  searchButton.addEventListener("click", (e) => {
    e.preventDefault();
    handleSearch();
  });
}

  // Event listener cho phím Enter trong ô tìm kiếm
  if (searchInput) {
    // Hiển thị suggestions khi gõ
    searchInput.addEventListener("input", (e) => {
      const term = e.target.value.trim();
      if (term.length > 0) {
        showSearchSuggestions(term);
      } else {
        hideSearchSuggestions();
        // Nếu ô tìm kiếm trống, áp dụng lại filter category (nếu có)
        handleSearch();
      }
    });
    
    // Xử lý phím tắt
    searchInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        // Nếu đang chọn suggestion, chọn suggestion đó
        if (selectedSuggestionIndex >= 0) {
          const items = searchSuggestions.querySelectorAll('.search-suggestion-item');
          if (items[selectedSuggestionIndex]) {
            items[selectedSuggestionIndex].click();
            return;
          }
        }
        // Nếu không, thực hiện search
        hideSearchSuggestions();
        handleSearch();
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        navigateSuggestions(1);
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        navigateSuggestions(-1);
      } else if (e.key === "Escape") {
        hideSearchSuggestions();
      }
    });
    
    // Focus vào input
    searchInput.addEventListener("focus", () => {
      if (searchInput.value.trim().length > 0) {
        showSearchSuggestions(searchInput.value.trim());
      }
    });
  }
  
  // Ẩn suggestions khi click bên ngoài
  document.addEventListener("click", (e) => {
    if (searchSuggestions && searchInput) {
      if (!searchInput.contains(e.target) && !searchSuggestions.contains(e.target)) {
        hideSearchSuggestions();
      }
    }
  });

// ==================== POST FORM OVERLAY (Đăng tin) ====================
const postFormOverlay = document.getElementById("postFormOverlay");
const postFormModal = document.getElementById("postFormModal");
const postFormCloseBtn = document.getElementById("postFormCloseBtn");
const postForm = document.getElementById("postForm");
const btnGetLocation = document.getElementById("btnGetLocation");
const addressInput = document.getElementById("address");
const addressHelpText = document.getElementById("addressHelpText");
const imageInput = document.getElementById("imageInput");
const btnUpload = document.getElementById("btnUpload");
const uploadPlaceholder = document.getElementById("uploadPlaceholder");
const imagePreviewContainer = document.getElementById("imagePreviewContainer");
const categorySelect = document.getElementById("category");
const conditionSelect = document.getElementById("condition");
const conditionLabel = document.getElementById("conditionLabel");
const timeRangeInputs = document.getElementById("timeRangeInputs");
const timeFrom = document.getElementById("timeFrom");
const timeTo = document.getElementById("timeTo");
const btnSaveDraft = document.getElementById("btnSaveDraft");
const btnSubmitPost = document.getElementById("btnSubmitPost");

let selectedImages = [];
let currentLocation = null;
let locationMarker = null; // Marker kéo được để chỉnh vị trí
let mapClickForLocationEnabled = false; // Biến để theo dõi chế độ chọn vị trí trên bản đồ

// Mở popup form Đăng tin
let editingPostId = null; // Lưu ID bài đăng đang chỉnh sửa

async function openPostForm() {
  closeSidePanel();
  removeLocationMarker();

  editingPostId = null; // Reset editing mode
  postForm.reset();
  selectedImages = [];
  currentLocation = null;
  imagePreviewContainer.style.display = "none";
  uploadPlaceholder.style.display = "block";
  addressInput.readOnly = false;
  addressInput.value = "";
  addressInput.placeholder =
    "Nhấn nút 📍 để lấy vị trí tự động, click trên bản đồ để chọn vị trí, hoặc nhập thủ công";
  addressHelpText.textContent = "💡 Mẹo: Bạn có thể click trực tiếp trên bản đồ để chọn vị trí";
  addressHelpText.className = "address-help-text";
  
  // Cập nhật tiêu đề form
  const formTitle = document.querySelector('.post-form-header h2');
  if (formTitle) formTitle.textContent = 'Đăng tin';

  postFormOverlay.classList.add("active");
  document.body.style.overflow = "hidden";
  
  // Bật chế độ cho phép click trên bản đồ để chọn vị trí
  mapClickForLocationEnabled = true;
}

// Mở form để chỉnh sửa bài đăng
async function openPostFormForEdit(post) {
  closeSidePanel();
  removeLocationMarker();

  editingPostId = post.postid || post.PostID;
  
  // Map category từ database sang form value
  const categoryMap = {
    'Địa điểm': 'diadiem',
    'Đồ vật': 'dovat'
  };
  
  // Map condition từ database sang form value
  const conditionMap = {
    'Mới': 'moi',
    'Đang sử dụng': 'dangsu dung',
    'Đã qua sử dụng': 'dasudung',
    'Hỏng': 'hong',
    'Khác': 'khac'
  };
  
  // Điền dữ liệu vào form
  document.getElementById("productName").value = post.title || "";
  document.getElementById("category").value = categoryMap[post.category] || post.category || "";
  document.getElementById("condition").value = conditionMap[post.condition] || post.condition || "";
  addressInput.value = post.address || "";
  document.getElementById("contactEmail").value = post.contactemail || post.contactEmail || "";
  document.getElementById("contactPhone").value = post.contactphone || post.contactPhone || "";
  document.getElementById("description").value = post.description || "";
  
  // Set location
  if (post.latitude && post.longitude) {
    currentLocation = {
      lat: parseFloat(post.latitude),
      lng: parseFloat(post.longitude)
    };
    
    // Cập nhật marker trên bản đồ
    updateLocationMarker(currentLocation.lat, currentLocation.lng);
    
    // Reverse geocode để lấy địa chỉ
    reverseGeocode(currentLocation.lat, currentLocation.lng).then(result => {
      if (result.success && result.address) {
        addressInput.value = result.address;
      }
    });
  }
  
  // Load images nếu có
  selectedImages = [];
  if (post.images && Array.isArray(post.images) && post.images.length > 0) {
    // Convert base64 images to File objects for preview
    // Note: We'll display them directly from base64
    imagePreviewContainer.style.display = "grid";
    uploadPlaceholder.style.display = "block";
    uploadPlaceholder.classList.add("has-images");
    imagePreviewContainer.innerHTML = "";
    
    post.images.forEach((img, index) => {
      if (img.imageurl) {
        const imgWrapper = document.createElement('div');
        imgWrapper.className = 'image-preview-item';
        
        const imgElement = document.createElement('img');
        imgElement.src = img.imageurl;
        imgElement.alt = `Preview ${index + 1}`;
        
        const removeBtn = document.createElement('button');
        removeBtn.type = 'button';
        removeBtn.className = 'remove-image';
        removeBtn.textContent = '×';
        removeBtn.addEventListener('click', () => {
          selectedImages.splice(index, 1);
          displayImagePreviewsForEdit();
        });
        
        imgWrapper.appendChild(imgElement);
        imgWrapper.appendChild(removeBtn);
        imagePreviewContainer.appendChild(imgWrapper);
        
        // Lưu base64 image để gửi lại
        selectedImages.push(img.imageurl);
      }
    });
    
    // Cập nhật placeholder text
    const placeholderText = uploadPlaceholder.querySelector("p");
    if (placeholderText) {
      const remaining = 5 - selectedImages.length;
      if (remaining > 0) {
        placeholderText.textContent = `Đã chọn ${selectedImages.length}/5 ảnh. Chọn thêm ${remaining} ảnh nữa (JPG, PNG)`;
      } else {
        placeholderText.textContent = "Đã chọn đủ 5 ảnh";
      }
    }
  } else {
    imagePreviewContainer.style.display = "none";
    uploadPlaceholder.style.display = "block";
    uploadPlaceholder.classList.remove("has-images");
  }
  
  // Hàm hiển thị lại preview khi edit (hỗ trợ cả File và base64)
  window.displayImagePreviewsForEdit = function() {
    if (selectedImages.length === 0) {
      imagePreviewContainer.style.display = "none";
      uploadPlaceholder.style.display = "block";
      uploadPlaceholder.classList.remove("has-images");
      const placeholderText = uploadPlaceholder.querySelector("p");
      if (placeholderText) {
        placeholderText.textContent = "Chọn tối đa 5 ảnh (JPG, PNG)";
      }
      return;
    }

    imagePreviewContainer.style.display = "grid";
    uploadPlaceholder.style.display = "block";
    uploadPlaceholder.classList.add("has-images");
    imagePreviewContainer.innerHTML = "";

    selectedImages.forEach((item, index) => {
      const previewItem = document.createElement("div");
      previewItem.className = "image-preview-item";

      const img = document.createElement("img");
      // Nếu là base64 string, dùng trực tiếp; nếu là File, dùng FileReader
      if (typeof item === 'string' && item.startsWith('data:image')) {
        img.src = item;
      } else {
        const reader = new FileReader();
        reader.onload = (e) => {
          img.src = e.target.result;
        };
        reader.readAsDataURL(item);
      }

      const removeBtn = document.createElement("button");
      removeBtn.className = "remove-image";
      removeBtn.textContent = "×";
      removeBtn.type = "button";
      removeBtn.addEventListener("click", () => {
        selectedImages.splice(index, 1);
        displayImagePreviewsForEdit();
      });

      previewItem.appendChild(img);
      previewItem.appendChild(removeBtn);
      imagePreviewContainer.appendChild(previewItem);
    });
    
    // Cập nhật placeholder text
    const placeholderText = uploadPlaceholder.querySelector("p");
    if (placeholderText) {
      const remaining = 5 - selectedImages.length;
      if (remaining > 0) {
        placeholderText.textContent = `Đã chọn ${selectedImages.length}/5 ảnh. Chọn thêm ${remaining} ảnh nữa (JPG, PNG)`;
      } else {
        placeholderText.textContent = "Đã chọn đủ 5 ảnh";
      }
    }
  };
  
  addressInput.readOnly = false;
  addressHelpText.textContent = "💡 Bạn có thể chỉnh sửa địa chỉ hoặc chọn vị trí mới trên bản đồ";
  addressHelpText.className = "address-help-text";
  
  // Cập nhật tiêu đề form
  const formTitle = document.querySelector('.post-form-header h2');
  if (formTitle) formTitle.textContent = 'Chỉnh sửa bài đăng';
  
  // Setup validation messages tiếng Việt
  setupCustomValidationMessages();
  
  // 🔒 Kiểm tra xem user đã đăng bài chưa (chỉ khi không phải edit mode)
  if (!isEdit) {
    try {
      const response = await fetch(`${API_BASE_URL}/me`, {
        credentials: 'include'
      });
      
      if (response.ok) {
        const userData = await response.json();
        const profile = userData.profile || {};
        userHasPostedBefore = profile.haspostedbefore === 1 || profile.haspostedbefore === true;
        
        if (!userHasPostedBefore) {
          // ⚠️ Lần đăng đầu tiên - BẮT BUỘC dùng GPS
          requireGPSForFirstPost = true;
          addressInput.placeholder = "🔒 Lần đăng đầu tiên: BẮT BUỘC phải nhấn nút 📍 để lấy vị trí GPS hiện tại";
          addressHelpText.textContent = "⚠️ Lưu ý quan trọng: Lần đăng bài đầu tiên bạn BẮT BUỘC phải sử dụng vị trí GPS hiện tại. Vui lòng nhấn nút 📍 để lấy vị trí.";
          addressHelpText.className = "address-help-text error";
          
          // Vô hiệu hóa click map và nhập thủ công
          mapClickForLocationEnabled = false;
          addressInput.readOnly = true;
        } else {
          // Đã đăng bài rồi - cho phép dùng bất kỳ phương thức nào
          requireGPSForFirstPost = false;
          addressInput.placeholder = "Nhấn nút 📍 để lấy vị trí tự động, click trên bản đồ để chọn vị trí, hoặc nhập thủ công";
          addressHelpText.textContent = "💡 Mẹo: Bạn có thể click trực tiếp trên bản đồ để chọn vị trí";
          addressHelpText.className = "address-help-text";
          mapClickForLocationEnabled = true;
        }
      }
    } catch (error) {
      console.error('Error checking user post history:', error);
      // Mặc định cho phép mọi phương thức nếu có lỗi
      addressInput.placeholder = "Nhấn nút 📍 để lấy vị trí tự động, click trên bản đồ để chọn vị trí, hoặc nhập thủ công";
      addressHelpText.textContent = "💡 Mẹo: Bạn có thể click trực tiếp trên bản đồ để chọn vị trí";
      addressHelpText.className = "address-help-text";
      mapClickForLocationEnabled = true;
    }
  }

  postFormOverlay.classList.add("active");
  document.body.style.overflow = "hidden";
  
  // Bật chế độ cho phép click trên bản đồ để chọn vị trí
  mapClickForLocationEnabled = true;
}

function closePostForm() {
  postFormOverlay.classList.remove("active");
  document.body.style.overflow = "";
  removeLocationMarker();
  // Tắt chế độ chọn vị trí khi đóng form
  mapClickForLocationEnabled = false;
  // Reset editing mode
  editingPostId = null;
}

// Hàm tính khoảng cách giữa 2 điểm (Haversine)
function calculateDistance(lat1, lng1, lat2, lng2) {
  const R = 6371000;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

// Reverse geocoding: tọa độ -> địa chỉ (Mapbox)
async function reverseGeocode(lat, lng) {
  try {
    if (isNaN(lat) || isNaN(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
      throw new Error("Tọa độ không hợp lệ");
    }

    const baseUrl = `https://api.mapbox.com/geocoding/v5/mapbox.places/${lng},${lat}.json`;
    const commonParams = `access_token=${mapboxgl.accessToken}&language=vi&proximity=${lng},${lat}`;

    // Ưu tiên address + poi (không dùng street để tránh 422)
    let response = await fetch(`${baseUrl}?${commonParams}&types=address,poi`);
    if (!response.ok) {
      // Nếu có lỗi (422, 4xx...) -> thử lại không dùng types
      response = await fetch(`${baseUrl}?${commonParams}`);
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(
          `HTTP error! status: ${response.status}, message: ${
            errorData.message || "Unknown error"
          }`
        );
      }
    }

    const data = await response.json();
    if (!data.features || data.features.length === 0) {
      return {
        success: false,
        address: `${lat.toFixed(6)}, ${lng.toFixed(6)}`,
        location: { lat, lng }
      };
    }

    const candidates = [];

    for (const feature of data.features) {
      const types = feature.place_type || [];
      const isAddress = types.includes("address");
      const isPoi = types.includes("poi");
      const isNeighborhood = types.includes("neighborhood");
      const isDistrict = types.includes("district");

      const featureLng = feature.center
        ? feature.center[0]
        : feature.geometry.coordinates[0];
      const featureLat = feature.center
        ? feature.center[1]
        : feature.geometry.coordinates[1];

      const distance = calculateDistance(lat, lng, featureLat, featureLng);

      if (distance > 500 && !isAddress) continue;

      let typeScore = 0;
      if (isAddress) typeScore = 1000;
      else if (isPoi) typeScore = 400;
      else if (isNeighborhood) typeScore = 200;
      else if (isDistrict) typeScore = 100;
      else typeScore = 50;

      let finalScore = typeScore;
      if (distance <= 50) finalScore += 500;
      else if (distance <= 100) finalScore += 300;
      else if (distance <= 200) finalScore += 100;
      else finalScore -= distance / 10;

      candidates.push({
        address: feature.place_name,
        distance,
        finalScore
      });
    }

    candidates.sort((a, b) => b.finalScore - a.finalScore);

    console.log(
      "Reverse geocoding candidates:",
      candidates.slice(0, 5).map((c) => ({
        address: c.address,
        distance: Math.round(c.distance) + "m",
        score: Math.round(c.finalScore)
      }))
    );

    if (candidates.length > 0) {
      const best = candidates[0];
      return {
        success: true,
        address: best.address,
        location: { lat, lng },
        distance: best.distance
      };
    }

    return {
      success: false,
      address: `${lat.toFixed(6)}, ${lng.toFixed(6)}`,
      location: { lat, lng }
    };
  } catch (error) {
    console.error("Reverse geocoding error:", error);
    console.error("Coordinates:", { lat, lng });
    return {
      success: false,
      address: `${lat.toFixed(6)}, ${lng.toFixed(6)}`,
      location: { lat, lng },
      error: error.message
    };
  }
}

// Marker kéo được
function updateLocationMarker(lat, lng) {
  console.log("updateLocationMarker called with:", { lat, lng });
  
  // Đảm bảo map đã load xong
  if (!map.loaded()) {
    console.log("Map not loaded yet, waiting...");
    map.once('load', () => {
      console.log("Map loaded, creating marker...");
      updateLocationMarker(lat, lng);
    });
    return;
  }

  // Xóa marker cũ nếu có
  if (locationMarker) {
    console.log("Removing old marker");
    locationMarker.remove();
    locationMarker = null;
  }

  // Tạo element cho marker với style rõ ràng
  const el = document.createElement("div");
  el.className = "location-marker";
  el.style.width = "50px";
  el.style.height = "50px";
  el.style.borderRadius = "50%";
  el.style.backgroundColor = "#015814";
  el.style.border = "4px solid #ffffff";
  el.style.cursor = "grab";
  el.style.boxShadow = "0 4px 16px rgba(0,0,0,0.5)";
  el.style.zIndex = "10001"; // Cao hơn overlay (1000) và modal (1001)
  el.style.position = "relative";
  el.innerHTML = "📍";
  el.style.display = "flex";
  el.style.alignItems = "center";
  el.style.justifyContent = "center";
  el.style.fontSize = "28px";
  el.style.lineHeight = "1";
  el.style.visibility = "visible";
  el.style.opacity = "1";
  el.title = "Kéo để di chuyển vị trí";

  // Tạo marker với khả năng kéo
  try {
    locationMarker = new mapboxgl.Marker({
      element: el,
      draggable: true,
      anchor: 'center'
    })
      .setLngLat([lng, lat])
      .addTo(map);

    console.log("Marker created successfully at:", { lat, lng });
    console.log("Marker element:", el);
    console.log("Marker object:", locationMarker);
    
    // Kiểm tra marker có trong DOM không
    const markerInDOM = document.body.contains(el) || map.getContainer().contains(el);
    console.log("Marker in DOM:", markerInDOM);
    
    // Kiểm tra parent của marker
    const markerEl = locationMarker.getElement();
    if (markerEl) {
      console.log("Marker parent:", markerEl.parentElement);
      console.log("Marker computed style:", window.getComputedStyle(markerEl));
    }

    // Đảm bảo marker hiển thị bằng cách đợi một chút rồi flyTo
    setTimeout(() => {
      // Di chuyển bản đồ đến vị trí marker
      map.flyTo({
        center: [lng, lat],
        zoom: Math.max(map.getZoom(), 16),
        duration: 1000
      });
      
      // Sau khi flyTo xong, đảm bảo marker vẫn hiển thị
      setTimeout(() => {
        if (locationMarker) {
          const markerEl = locationMarker.getElement();
          if (markerEl) {
            // Đảm bảo marker element có z-index cao
            markerEl.style.zIndex = "10001";
            markerEl.style.display = "flex";
            markerEl.style.visibility = "visible";
            markerEl.style.opacity = "1";
            markerEl.style.position = "absolute";
            
            // Kiểm tra parent container
            const parent = markerEl.parentElement;
            if (parent) {
              parent.style.zIndex = "10001";
              console.log("Marker parent:", parent);
            }
            
            // Log để debug
            const rect = markerEl.getBoundingClientRect();
            console.log("Marker position:", {
              top: rect.top,
              left: rect.left,
              width: rect.width,
              height: rect.height,
              visible: rect.width > 0 && rect.height > 0
            });
            console.log("Marker should be visible now");
          }
        }
      }, 1100);
    }, 100);
  } catch (error) {
    console.error("Error creating marker:", error);
  }

  locationMarker.on("dragend", async () => {
    const lngLat = locationMarker.getLngLat();
    const newLat = lngLat.lat;
    const newLng = lngLat.lng;

    currentLocation = { lat: newLat, lng: newLng };

    addressInput.readOnly = true;
    addressInput.value = "";
    addressInput.placeholder = "Đang cập nhật địa chỉ...";
    addressHelpText.textContent = "Đang cập nhật địa chỉ...";
    addressHelpText.className = "address-help-text";

    const result = await reverseGeocode(newLat, newLng);

    addressInput.value = result.address;
    addressInput.readOnly = false;
    addressInput.placeholder = "";

    if (result.success) {
      addressHelpText.textContent =
        "Đã cập nhật địa chỉ. Bạn có thể chỉnh sửa nếu cần.";
      addressHelpText.className = "address-help-text success";
    } else {
      addressHelpText.textContent =
        "Không tìm thấy địa chỉ. Vui lòng chỉnh sửa hoặc nhập thủ công.";
      addressHelpText.className = "address-help-text error";
    }
  });
}

function removeLocationMarker() {
  if (locationMarker) {
    locationMarker.remove();
    locationMarker = null;
  }
}

// Lấy vị trí hiện tại từ GPS với kiểm tra độ chính xác
function getCurrentLocation() {
  if (!navigator.geolocation) {
    addressHelpText.textContent =
      "Trình duyệt không hỗ trợ GPS. Vui lòng nhập địa chỉ thủ công.";
    addressHelpText.className = "address-help-text error";
    addressInput.readOnly = false;
    addressInput.placeholder = "Nhập địa chỉ thủ công";
    return;
  }

  addressInput.readOnly = true;
  addressInput.value = "";
  addressInput.placeholder = "Đang lấy vị trí...";
  addressHelpText.textContent =
    "Đang lấy vị trí từ GPS (độ chính xác cao)...";
  addressHelpText.className = "address-help-text";

  navigator.geolocation.getCurrentPosition(
    async (position) => {
      const lat = position.coords.latitude;
      const lng = position.coords.longitude;
      const accuracy = position.coords.accuracy;

      console.log("GPS position:", { lat, lng, accuracy });

      let accuracyMessage = "";
      if (accuracy <= 10) {
        accuracyMessage = "Độ chính xác rất cao (≤10m).";
      } else if (accuracy <= 50) {
        accuracyMessage = "Độ chính xác cao (≤50m).";
      } else if (accuracy <= 100) {
        accuracyMessage = "Độ chính xác trung bình (≤100m).";
      } else {
        accuracyMessage = ` Vị trí chỉ mang tính tham khảo, hãy sửa địa chỉ chính xác.`;
      }

      const result = await reverseGeocode(lat, lng);
      currentLocation = result.location;

      // Cho phép sửa địa chỉ sau khi lấy xong
      addressInput.readOnly = false;
      addressInput.placeholder = "";
      addressInput.value = result.address;

      updateLocationMarker(lat, lng);

      if (result.success) {
        addressHelpText.textContent = `Đã lấy vị trí từ GPS. ${accuracyMessage}`;
        addressHelpText.className =
          accuracy > 300
            ? "address-help-text error"
            : "address-help-text success";
      } else {
        addressHelpText.textContent = `Không tìm thấy địa chỉ. ${accuracyMessage}`;
        addressHelpText.className = "address-help-text error";
      }
    },
    (error) => {
      console.error("GPS error:", error);
      let errorMessage = "";

      switch (error.code) {
        case error.PERMISSION_DENIED:
          errorMessage =
            "Bạn đã từ chối quyền truy cập vị trí. Vui lòng nhập địa chỉ thủ công.";
          break;
        case error.POSITION_UNAVAILABLE:
          errorMessage = "Vị trí không khả dụng. Vui lòng nhập địa chỉ thủ công.";
          break;
        case error.TIMEOUT:
          errorMessage =
            "Hết thời gian chờ. Vui lòng thử lại hoặc nhập địa chỉ thủ công.";
          break;
        default:
          errorMessage = "Không thể lấy vị trí. Vui lòng nhập địa chỉ thủ công.";
          break;
      }

      addressInput.readOnly = false;
      addressInput.value = "";
      addressInput.placeholder = "Nhập địa chỉ thủ công";
      addressHelpText.textContent = errorMessage;
      addressHelpText.className = "address-help-text error";
    },
    {
      enableHighAccuracy: true,
      timeout: 20000,
      maximumAge: 0
    }
  );
}

btnGetLocation.addEventListener("click", () => {
  getCurrentLocation();
});

// Upload ảnh
btnUpload.addEventListener("click", () => {
  imageInput.click();
});

imageInput.addEventListener("change", (e) => {
  const files = Array.from(e.target.files);

  if (selectedImages.length + files.length > 5) {
    alert("Chỉ có thể chọn tối đa 5 ảnh. Vui lòng chọn lại.");
    imageInput.value = "";
    return;
  }

  const validFiles = files.filter((file) => {
    const type = file.type.toLowerCase();
    return (
      type === "image/jpeg" || type === "image/jpg" || type === "image/png"
    );
  });

  if (validFiles.length !== files.length) {
    alert("Chỉ chấp nhận file JPG và PNG.");
  }

  validFiles.forEach((file) => {
    if (selectedImages.length < 5) {
      selectedImages.push(file);
    }
  });

  displayImagePreviews();
  console.log("Selected images:", selectedImages);
  imageInput.value = "";
});

function displayImagePreviews() {
  const placeholderText = uploadPlaceholder.querySelector("p");
  const uploadIcon = uploadPlaceholder.querySelector(".upload-icon");
  
  if (selectedImages.length === 0) {
    imagePreviewContainer.style.display = "none";
    uploadPlaceholder.style.display = "block";
    uploadPlaceholder.classList.remove("has-images");
    if (placeholderText) {
      placeholderText.textContent = "Chọn tối đa 5 ảnh (JPG, PNG)";
    }
    return;
  }

  imagePreviewContainer.style.display = "grid";
  // Giữ placeholder hiển thị để có thể upload thêm ảnh
  uploadPlaceholder.style.display = "block";
  uploadPlaceholder.classList.add("has-images");
  
  // Cập nhật text khi đã có ảnh
  if (placeholderText) {
    const remaining = 5 - selectedImages.length;
    if (remaining > 0) {
      placeholderText.textContent = `Đã chọn ${selectedImages.length}/5 ảnh. Chọn thêm ${remaining} ảnh nữa (JPG, PNG)`;
    } else {
      placeholderText.textContent = "Đã chọn đủ 5 ảnh";
    }
  }
  
  imagePreviewContainer.innerHTML = "";

  selectedImages.forEach((file) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const previewItem = document.createElement("div");
      previewItem.className = "image-preview-item";

      const img = document.createElement("img");
      img.src = e.target.result;
      img.alt = file.name;

      const removeBtn = document.createElement("button");
      removeBtn.className = "remove-image";
      removeBtn.textContent = "×";
      removeBtn.type = "button";
      removeBtn.addEventListener("click", () => {
        const fileIndex = selectedImages.findIndex((f) => f === file);
        if (fileIndex !== -1) {
          selectedImages.splice(fileIndex, 1);
          displayImagePreviews();
        }
      });

      previewItem.appendChild(img);
      previewItem.appendChild(removeBtn);
      imagePreviewContainer.appendChild(previewItem);
    };
    reader.readAsDataURL(file);
  });
}

btnSaveDraft.addEventListener("click", () => {
  const formData = collectFormData();
  console.log("Lưu nháp:", formData);
  alert("Đã lưu nháp (chức năng đang phát triển)");
});

function collectFormData() {
  return {
    productName: document.getElementById("productName").value.trim(),
    category: document.getElementById("category").value,
    condition: document.getElementById("condition").value,
    address: addressInput.value.trim(),
    contactEmail: document.getElementById("contactEmail").value.trim(),
    contactPhone: document.getElementById("contactPhone").value.trim(),
    description: document.getElementById("description").value.trim(),
    images: selectedImages,
    location: currentLocation
  };
}

// Set custom validation messages cho các ô bắt buộc (tiếng Việt)
// Sử dụng flag để tránh thêm event listener nhiều lần
let validationMessagesSetup = false;

function setupCustomValidationMessages() {
  // Chỉ setup một lần
  if (validationMessagesSetup) {
    return;
  }
  
  const validationMessages = {
    'productName': 'Vui lòng nhập tên sản phẩm',
    'category': 'Vui lòng chọn danh mục',
    'condition': 'Vui lòng chọn tình trạng',
    'address': 'Vui lòng nhập địa chỉ',
    'contactEmail': 'Vui lòng nhập email liên hệ',
    'contactPhone': 'Vui lòng nhập số điện thoại',
    'description': 'Vui lòng nhập mô tả'
  };

  Object.keys(validationMessages).forEach(fieldId => {
    const field = document.getElementById(fieldId);
    if (field) {
      // Set custom validation message khi field invalid
      field.addEventListener('invalid', function(e) {
        // KHÔNG preventDefault() - để trình duyệt hiển thị message
        this.setCustomValidity(validationMessages[fieldId]);
      });
      
      // Clear validation message khi user nhập
      field.addEventListener('input', function() {
        this.setCustomValidity('');
      });
      
      // Clear validation message khi field thay đổi (cho select)
      field.addEventListener('change', function() {
        this.setCustomValidity('');
      });
    }
  });
  
  validationMessagesSetup = true;
}

// Đảm bảo postForm tồn tại trước khi thêm event listener
if (postForm) {
  postForm.addEventListener("submit", async (e) => {
    // Đảm bảo validation messages được set trước khi check
    setupCustomValidationMessages();
    
    // Kiểm tra validation trước khi preventDefault
    if (!postForm.checkValidity()) {
      // Gọi reportValidity() để hiển thị validation message
      postForm.reportValidity();
      e.preventDefault();
      return;
    }
    
    e.preventDefault();

    const formData = collectFormData();

    // Validation bổ sung (sau khi required đã pass)
    if (
      !formData.productName ||
      !formData.category ||
      !formData.condition ||
      !formData.address ||
      !formData.contactEmail ||
      !formData.contactPhone ||
      !formData.description
    ) {
      alert("Vui lòng điền đầy đủ các trường bắt buộc.");
      return;
    }

    // Kiểm tra tọa độ (latitude/longitude)
    if (!formData.location || !formData.location.lat || !formData.location.lng) {
      alert("Vui lòng lấy vị trí từ GPS hoặc chọn vị trí trên bản đồ bằng cách nhấn nút 📍.");
      return;
    }

    // 🔒 Kiểm tra GPS bắt buộc cho lần đăng đầu tiên
    if (requireGPSForFirstPost && !usedGPSForLocation) {
      alert("❌ BẮT BUỘC: Lần đăng bài đầu tiên bạn phải sử dụng vị trí GPS hiện tại!\n\nVui lòng:\n1. Cho phép truy cập vị trí trong trình duyệt\n2. Nhấn nút 📍 \"Lấy vị trí hiện tại\"\n3. Đợi hệ thống lấy vị trí GPS\n\nSau khi lấy GPS thành công, bạn mới có thể đăng bài.");
      return;
    }

    // Disable submit button
    const submitBtn = document.getElementById("btnSubmitPost");
    const originalText = submitBtn.textContent;
    submitBtn.disabled = true;
    submitBtn.textContent = "Đang đăng tin...";

    try {
      // Map category từ form sang API
      const categoryMap = {
        'diadiem': 'Địa điểm',
        'dovat': 'Đồ vật'
      };
      const apiCategory = categoryMap[formData.category] || formData.category;

      // Map condition từ form sang API
      const conditionMap = {
        'moi': 'Mới',
        'dangsu dung': 'Đang sử dụng',
        'dasudung': 'Đã qua sử dụng',
        'hong': 'Hỏng',
        'khac': 'Khác'
      };
      const apiCondition = conditionMap[formData.condition] || formData.condition;

      // Xử lý images: nếu là File object thì compress, nếu là base64 string thì dùng trực tiếp
      const compressImage = (file) => {
        return new Promise((resolve, reject) => {
          // Nếu đã là base64 string (từ edit), dùng trực tiếp
          if (typeof file === 'string' && file.startsWith('data:image')) {
            resolve(file);
            return;
          }
          
          const reader = new FileReader();
          reader.onload = (e) => {
            const img = new Image();
            img.onload = () => {
              // Tạo canvas để resize và compress
              const canvas = document.createElement('canvas');
              const ctx = canvas.getContext('2d');
              
              // Tính toán kích thước mới (max width: 1920px, max height: 1920px)
              let width = img.width;
              let height = img.height;
              const maxDimension = 1920;
              const quality = 0.8; // JPEG quality (0.8 = 80%)
              
              if (width > maxDimension || height > maxDimension) {
                if (width > height) {
                  height = (height / width) * maxDimension;
                  width = maxDimension;
                } else {
                  width = (width / height) * maxDimension;
                  height = maxDimension;
                }
              }
              
              canvas.width = width;
              canvas.height = height;
              
              // Vẽ ảnh đã resize lên canvas
              ctx.drawImage(img, 0, 0, width, height);
              
              // Convert sang base64 với quality
              const base64 = canvas.toDataURL('image/jpeg', quality);
              resolve(base64);
            };
            img.onerror = reject;
            img.src = e.target.result;
          };
          reader.onerror = reject;
          reader.readAsDataURL(file);
        });
      };
      
      const imagePromises = selectedImages.map(file => compressImage(file));
      const imageBase64Array = await Promise.all(imagePromises);
      
      // Log kích thước để debug
      const totalSize = imageBase64Array.reduce((sum, base64) => sum + base64.length, 0);
      console.log(`[Upload] Total images size: ${(totalSize / 1024 / 1024).toFixed(2)} MB`);

      // Prepare data for API
      const postData = {
        title: formData.productName,
        category: apiCategory,
        condition: apiCondition,
        address: formData.address,
        latitude: formData.location.lat,
        longitude: formData.location.lng,
        contactEmail: formData.contactEmail,
        contactPhone: formData.contactPhone,
        description: formData.description,
        images: imageBase64Array,
        usedGPS: usedGPSForLocation, // Flag để backend biết user đã dùng GPS thực sự
        isFirstPost: !userHasPostedBefore // Flag để backend biết đây có phải lần đầu không
      };

      console.log("Gửi bài đăng:", editingPostId ? "EDIT" : "CREATE", postData);
      console.log("  - Used GPS:", usedGPSForLocation);
      console.log("  - Is first post:", !userHasPostedBefore);

      // Determine if this is an edit or create
      const isEdit = editingPostId !== null;
      const url = isEdit ? `${API_BASE_URL}/posts/${editingPostId}` : `${API_BASE_URL}/posts`;
      const method = isEdit ? 'PUT' : 'POST';

      // Send to API
      const response = await fetch(url, {
        method: method,
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify(postData)
      });

      const data = await response.json();

      if (response.ok) {
        if (isEdit) {
          alert("✅ Bài đăng đã được cập nhật thành công và đang chờ duyệt lại!");
        } else {
          alert("✅ Bài đăng đã được tạo thành công và đang chờ duyệt!\n\nBạn sẽ nhận được thông báo khi bài đăng được duyệt.");
        }
        closePostForm();
        
        // Refresh user posts list if overlay is open
        if (postsOverlay && postsOverlay.classList.contains("active")) {
          await loadUserPosts();
        }
      } else {
        const errorMsg = data.error || data.message || (isEdit ? 'Không thể cập nhật bài đăng. Vui lòng thử lại sau.' : 'Không thể đăng tin. Vui lòng thử lại sau.');
        alert(`❌ Lỗi: ${errorMsg}`);
        console.error('Post error:', data);
      }
    } catch (error) {
      console.error('Network error:', error);
      alert('❌ Lỗi kết nối đến server. Vui lòng kiểm tra lại kết nối và thử lại.');
    } finally {
      // Restore submit button
      submitBtn.disabled = false;
      submitBtn.textContent = originalText;
    }
  });
}

postFormCloseBtn.addEventListener("click", closePostForm);

postFormOverlay.addEventListener("click", (e) => {
  if (e.target === postFormOverlay) closePostForm();
});

// ==================== ADD POINT (+) ====================
// addPointButton đã được khai báo ở đầu file
let addingMode = false;

addPointButton.addEventListener("click", () => {
  openPostForm();
});

map.on("click", async (e) => {
  // Ưu tiên: Nếu form đang mở và đang ở chế độ chọn vị trí
  if (mapClickForLocationEnabled && postFormOverlay.classList.contains("active")) {
    const lngLat = e.lngLat;
    const lat = lngLat.lat;
    const lng = lngLat.lng;
    
    // Cập nhật vị trí
    currentLocation = { lat, lng };
    
    // Cập nhật marker
    updateLocationMarker(lat, lng);
    
    // Cập nhật địa chỉ
    addressInput.readOnly = true;
    addressInput.value = "";
    addressInput.placeholder = "Đang cập nhật địa chỉ...";
    addressHelpText.textContent = "Đang cập nhật địa chỉ từ vị trí đã chọn...";
    addressHelpText.className = "address-help-text";
    
    const result = await reverseGeocode(lat, lng);
    addressInput.value = result.address;
    addressInput.readOnly = false;
    addressInput.placeholder = "";
    
    if (result.success) {
      addressHelpText.textContent = "✅ Đã chọn vị trí trên bản đồ. Bạn có thể chỉnh sửa địa chỉ nếu cần.";
      addressHelpText.className = "address-help-text success";
    } else {
      addressHelpText.textContent = "⚠️ Đã chọn vị trí nhưng không tìm thấy địa chỉ. Vui lòng nhập địa chỉ thủ công.";
      addressHelpText.className = "address-help-text error";
    }
    return;
  }
  
  if (addingMode) {
    const lngLat = e.lngLat;

    new mapboxgl.Marker({ color: "#22c55e" })
      .setLngLat(lngLat)
      .setPopup(
        new mapboxgl.Popup().setHTML(`
        <b>Điểm địa điểm mới</b><br/>
        Kinh độ: ${lngLat.lng.toFixed(5)}<br/>
        Vĩ độ: ${lngLat.lat.toFixed(5)}
      `)
      )
      .addTo(map);
    return;
  }

  if (sidePanel.classList.contains("open")) {
    closeSidePanel();
  }
});

// ==================== POST MARKERS ON MAP ====================
let postMarkers = []; // Lưu tất cả markers của bài đăng
let isUserLoggedIn = false; // Trạng thái đăng nhập
let allPostsData = []; // Lưu danh sách bài đăng gốc từ API để tìm kiếm
let currentCategoryFilter = null; // Lưu category filter hiện tại: 'diadiem', 'dovat', hoặc null (tất cả)

// ==================== SEARCH FUNCTIONALITY ====================
/**
 * Hàm bỏ dấu tiếng Việt
 * @param {string} str - Chuỗi cần bỏ dấu
 * @returns {string} - Chuỗi đã bỏ dấu
 */
function removeVietnameseAccents(str) {
  if (!str) return '';
  
  // Map các ký tự có dấu sang không dấu
  const accentsMap = {
    'à': 'a', 'á': 'a', 'ạ': 'a', 'ả': 'a', 'ã': 'a',
    'â': 'a', 'ầ': 'a', 'ấ': 'a', 'ậ': 'a', 'ẩ': 'a', 'ẫ': 'a',
    'ă': 'a', 'ằ': 'a', 'ắ': 'a', 'ặ': 'a', 'ẳ': 'a', 'ẵ': 'a',
    'è': 'e', 'é': 'e', 'ẹ': 'e', 'ẻ': 'e', 'ẽ': 'e',
    'ê': 'e', 'ề': 'e', 'ế': 'e', 'ệ': 'e', 'ể': 'e', 'ễ': 'e',
    'ì': 'i', 'í': 'i', 'ị': 'i', 'ỉ': 'i', 'ĩ': 'i',
    'ò': 'o', 'ó': 'o', 'ọ': 'o', 'ỏ': 'o', 'õ': 'o',
    'ô': 'o', 'ồ': 'o', 'ố': 'o', 'ộ': 'o', 'ổ': 'o', 'ỗ': 'o',
    'ơ': 'o', 'ờ': 'o', 'ớ': 'o', 'ợ': 'o', 'ở': 'o', 'ỡ': 'o',
    'ù': 'u', 'ú': 'u', 'ụ': 'u', 'ủ': 'u', 'ũ': 'u',
    'ư': 'u', 'ừ': 'u', 'ứ': 'u', 'ự': 'u', 'ử': 'u', 'ữ': 'u',
    'ỳ': 'y', 'ý': 'y', 'ỵ': 'y', 'ỷ': 'y', 'ỹ': 'y',
    'đ': 'd',
    'À': 'A', 'Á': 'A', 'Ạ': 'A', 'Ả': 'A', 'Ã': 'A',
    'Â': 'A', 'Ầ': 'A', 'Ấ': 'A', 'Ậ': 'A', 'Ẩ': 'A', 'Ẫ': 'A',
    'Ă': 'A', 'Ằ': 'A', 'Ắ': 'A', 'Ặ': 'A', 'Ẳ': 'A', 'Ẵ': 'A',
    'È': 'E', 'É': 'E', 'Ẹ': 'E', 'Ẻ': 'E', 'Ẽ': 'E',
    'Ê': 'E', 'Ề': 'E', 'Ế': 'E', 'Ệ': 'E', 'Ể': 'E', 'Ễ': 'E',
    'Ì': 'I', 'Í': 'I', 'Ị': 'I', 'Ỉ': 'I', 'Ĩ': 'I',
    'Ò': 'O', 'Ó': 'O', 'Ọ': 'O', 'Ỏ': 'O', 'Õ': 'O',
    'Ô': 'O', 'Ồ': 'O', 'Ố': 'O', 'Ộ': 'O', 'Ổ': 'O', 'Ỗ': 'O',
    'Ơ': 'O', 'Ờ': 'O', 'Ớ': 'O', 'Ợ': 'O', 'Ở': 'O', 'Ỡ': 'O',
    'Ù': 'U', 'Ú': 'U', 'Ụ': 'U', 'Ủ': 'U', 'Ũ': 'U',
    'Ư': 'U', 'Ừ': 'U', 'Ứ': 'U', 'Ự': 'U', 'Ử': 'U', 'Ữ': 'U',
    'Ỳ': 'Y', 'Ý': 'Y', 'Ỵ': 'Y', 'Ỷ': 'Y', 'Ỹ': 'Y',
    'Đ': 'D'
  };
  
  return str
    .split('')
    .map(char => accentsMap[char] || char)
    .join('')
    .toLowerCase();
}

/**
 * Hàm chuẩn hóa chuỗi để tìm kiếm (bỏ dấu, lowercase)
 * @param {string} str - Chuỗi cần chuẩn hóa
 * @returns {string} - Chuỗi đã chuẩn hóa
 */
function normalizeSearchString(str) {
  if (!str) return '';
  return removeVietnameseAccents(str.trim());
}

/**
 * Hàm tìm kiếm trong bài đăng
 * @param {string} searchTerm - Từ khóa tìm kiếm
 * @returns {Array} - Danh sách bài đăng phù hợp
 */
function searchPosts(searchTerm) {
  if (!searchTerm || searchTerm.trim() === '') {
    return allPostsData; // Trả về tất cả nếu không có từ khóa
  }
  
  const normalizedSearchTerm = normalizeSearchString(searchTerm);
  
  return allPostsData.filter(post => {
    // Lấy các trường cần tìm kiếm
    const title = post.title || post.Title || '';
    const category = post.category || post.Category || '';
    const address = post.address || post.Address || '';
    const description = post.description || post.Description || '';
    
    // Chuẩn hóa các trường
    const normalizedTitle = normalizeSearchString(title);
    const normalizedCategory = normalizeSearchString(category);
    const normalizedAddress = normalizeSearchString(address);
    const normalizedDescription = normalizeSearchString(description);
    
    // Tìm kiếm trong tất cả các trường
    return normalizedTitle.includes(normalizedSearchTerm) ||
           normalizedCategory.includes(normalizedSearchTerm) ||
           normalizedAddress.includes(normalizedSearchTerm) ||
           normalizedDescription.includes(normalizedSearchTerm);
  });
}

/**
 * Hàm render lại markers sau khi tìm kiếm hoặc filter
 * @param {Array} filteredPosts - Danh sách bài đăng đã lọc
 * @param {string} searchTerm - Từ khóa tìm kiếm (để hiển thị thông báo)
 * @param {string} categoryFilter - Category filter hiện tại
 */
function renderFilteredMarkers(filteredPosts, searchTerm = '', categoryFilter = null) {
  // Xóa tất cả markers cũ
  clearPostMarkers();
  
  if (filteredPosts.length === 0) {
    if (searchTerm) {
      console.log('[Search] Không tìm thấy kết quả phù hợp');
      showSearchMessage('Không tìm thấy kết quả phù hợp', 'warning');
    } else if (categoryFilter) {
      const categoryName = categoryFilter === 'diadiem' ? 'Địa điểm' : 'Đồ vật';
      showSearchMessage(`Không có bài đăng nào trong danh mục "${categoryName}"`, 'info');
    }
    return;
  }
  
  // Ẩn thông báo nếu có kết quả
  hideSearchMessage();
  
  // Thêm markers mới cho các bài đăng phù hợp
  let addedCount = 0;
  filteredPosts.forEach(post => {
    try {
      addPostMarker(post);
      addedCount++;
    } catch (error) {
      console.error('[Search] Error adding marker:', error, post);
    }
  });
  
  console.log(`[Search] Hiển thị ${addedCount} markers`);
  
  // Hiển thị thông báo
  let message = '';
  if (categoryFilter && searchTerm) {
    const categoryName = categoryFilter === 'diadiem' ? 'Địa điểm' : 'Đồ vật';
    message = `Tìm thấy ${addedCount} kết quả "${searchTerm}" trong danh mục "${categoryName}"`;
  } else if (categoryFilter) {
    const categoryName = categoryFilter === 'diadiem' ? 'Địa điểm' : 'Đồ vật';
    message = `Đang hiển thị ${addedCount} bài đăng trong danh mục "${categoryName}"`;
  } else if (searchTerm) {
    message = `Tìm thấy ${addedCount} kết quả phù hợp`;
  }
  
  if (message) {
    showSearchMessage(message, 'success');
  }
}

/**
 * Hiển thị thông báo kết quả tìm kiếm
 * @param {string} message - Nội dung thông báo
 * @param {string} type - Loại thông báo: 'success', 'warning', 'info'
 */
function showSearchMessage(message, type = 'info') {
  // Xóa thông báo cũ nếu có
  hideSearchMessage();
  
  // Tạo element thông báo
  const messageEl = document.createElement('div');
  messageEl.id = 'searchResultMessage';
  messageEl.className = `search-result-message search-result-message-${type}`;
  messageEl.textContent = message;
  
  // Thêm vào top-bar (parent của search-box)
  const topBar = document.querySelector('.top-bar');
  if (topBar) {
    topBar.appendChild(messageEl);
    
    // Tự động ẩn sau 5 giây (trừ khi là warning - không tự ẩn)
    if (type !== 'warning') {
      setTimeout(() => {
        hideSearchMessage();
      }, 5000);
    }
  }
}

/**
 * Ẩn thông báo kết quả tìm kiếm
 */
function hideSearchMessage() {
  const messageEl = document.getElementById('searchResultMessage');
  if (messageEl) {
    messageEl.remove();
  }
}

// Load và hiển thị bài đăng đã duyệt trên bản đồ
// CHỈ load khi user đã đăng nhập
async function loadApprovedPosts() {
  // Đảm bảo map đã load xong trước khi load posts
  if (!map.loaded()) {
    console.log('[Map] ⏳ Map chưa load xong, đợi map load rồi mới load posts...');
    map.once('load', () => {
      console.log('[Map] ✅ Map đã load xong, tiếp tục load posts...');
      loadApprovedPosts();
    });
    return;
  }
  
  // Kiểm tra đăng nhập trước khi load
  if (!isUserLoggedIn) {
    console.log('[Map] User chưa đăng nhập, không load posts');
    clearPostMarkers(); // Xóa markers nếu có
    allPostsData = []; // Xóa dữ liệu
    return;
  }

  try {
    const response = await fetch(`${API_BASE_URL}/posts`, {
      credentials: 'include'
    });

    if (!response.ok) {
      throw new Error('Không thể tải danh sách bài đăng');
    }

    const data = await response.json();
    const posts = data.posts || [];

    console.log(`[Map] Loaded ${posts.length} approved posts`);
    
    // Thống kê posts theo category
    const categoryStats = {};
    posts.forEach(post => {
      const cat = post.category || post.Category || 'unknown';
      categoryStats[cat] = (categoryStats[cat] || 0) + 1;
    });
    console.log(`[Map] Posts by category:`, categoryStats);
    
    if (posts.length > 0) {
      console.log(`[Map] First post structure:`, {
        keys: Object.keys(posts[0]),
        category: posts[0].category || posts[0].Category,
        latitude: posts[0].latitude || posts[0].Latitude,
        longitude: posts[0].longitude || posts[0].Longitude,
        sample: posts[0]
      });
    }
    
    // Lưu danh sách posts gốc để tìm kiếm
    allPostsData = posts;
    
    // Áp dụng filter và search hiện tại (nếu có)
    const searchTerm = searchInput?.value?.trim() || '';
    if (currentCategoryFilter || searchTerm) {
      console.log('[Map] Applying current filters after loading posts');
      handleSearch();
      return; // handleSearch sẽ render markers
    }
    
    // Nếu không có filter, hiển thị tất cả
    // Xóa markers cũ
    clearPostMarkers();
    
    // Reset button states khi load lại tất cả
    if (btnDoVat) btnDoVat.classList.remove('active');
    if (btnDiaDiem) btnDiaDiem.classList.remove('active');
    currentCategoryFilter = null;
    
    // Thêm markers mới
    let addedCount = 0;
    let skippedCount = 0;
    const skippedReasons = {};
    
    posts.forEach(post => {
      try {
        const postId = post.postid || post.PostID;
        const latitude = post.latitude || post.Latitude;
        const longitude = post.longitude || post.Longitude;
        const category = post.category || post.Category;
        const approvalStatus = post.approvalstatus || post.ApprovalStatus;
        const status = post.status || post.Status;
        
        // Debug log chi tiết cho mỗi post
        console.log(`[Map] Checking post ${postId}:`, {
          title: post.title || post.Title,
          category,
          approvalStatus,
          status,
          latitude,
          longitude,
          hasCoordinates: !!(latitude && longitude),
          allKeys: Object.keys(post)
        });
        
        // Kiểm tra điều kiện trước khi thêm marker
        if (!latitude || !longitude) {
          skippedCount++;
          const reason = 'Missing coordinates';
          skippedReasons[reason] = (skippedReasons[reason] || 0) + 1;
          console.warn(`[Map] ⚠️ Skipping post ${postId} (title: "${post.title || post.Title}", category: "${category}"): ${reason}`, {
            latitude,
            longitude,
            latitudeType: typeof latitude,
            longitudeType: typeof longitude
          });
          return;
        }
        
        // Kiểm tra tọa độ hợp lệ
        const latNum = parseFloat(latitude);
        const lngNum = parseFloat(longitude);
        if (isNaN(latNum) || isNaN(lngNum) || latNum < -90 || latNum > 90 || lngNum < -180 || lngNum > 180) {
          skippedCount++;
          const reason = 'Invalid coordinates';
          skippedReasons[reason] = (skippedReasons[reason] || 0) + 1;
          console.warn(`[Map] ⚠️ Skipping post ${postId}: ${reason}`, {
            latitude: latNum,
            longitude: lngNum
          });
          return;
        }
        
        addPostMarker(post);
        addedCount++;
        console.log(`[Map] ✅ Successfully added marker for post ${postId}`);
      } catch (error) {
        skippedCount++;
        const reason = error.message || 'Unknown error';
        skippedReasons[reason] = (skippedReasons[reason] || 0) + 1;
        console.error(`[Map] ❌ Error adding marker for post ${post.postid || post.PostID}:`, error, post);
      }
    });
    
    console.log(`[Map] ====== SUMMARY ======`);
    console.log(`[Map] Total posts loaded: ${posts.length}`);
    console.log(`[Map] ✅ Successfully added: ${addedCount} markers`);
    if (skippedCount > 0) {
      console.warn(`[Map] ⚠️ Skipped: ${skippedCount} posts`);
      console.warn(`[Map] Reasons:`, skippedReasons);
    }
    console.log(`[Map] =====================`);
    
    // Thêm hàm debug để kiểm tra bài viết cụ thể
    window.debugPostOnMap = async function(postId) {
      console.log(`[Debug] Checking post ${postId}...`);
      
      // Tìm trong allPostsData
      const post = allPostsData.find(p => (p.postid || p.PostID) == postId);
      if (post) {
        console.log(`[Debug] Found post in loaded data:`, {
          postId: post.postid || post.PostID,
          title: post.title || post.Title,
          category: post.category || post.Category,
          approvalStatus: post.approvalstatus || post.ApprovalStatus,
          status: post.status || post.Status,
          latitude: post.latitude || post.Latitude,
          longitude: post.longitude || post.Longitude,
          hasCoordinates: !!(post.latitude || post.Latitude) && !!(post.longitude || post.Longitude)
        });
        
        // Kiểm tra marker
        const marker = postMarkers.find(m => {
          const el = m.getElement();
          return el && el.getAttribute('data-post-id') == postId;
        });
        if (marker) {
          console.log(`[Debug] ✅ Marker exists for post ${postId}`);
        } else {
          console.warn(`[Debug] ❌ No marker found for post ${postId}`);
        }
      } else {
        console.warn(`[Debug] ❌ Post ${postId} not found in loaded data`);
        console.log(`[Debug] Available post IDs:`, allPostsData.map(p => p.postid || p.PostID));
      }
    };
  } catch (error) {
    console.error('[Map] ❌ Error loading approved posts:', error);
  }
}

// Thêm marker cho một bài đăng
function addPostMarker(post) {
  // Xử lý cả uppercase và lowercase field names
  const postId = post.postid || post.PostID;
  const latitude = post.latitude || post.Latitude;
  const longitude = post.longitude || post.Longitude;
  const category = post.category || post.Category;
  
  // Debug log
  console.log(`[Map] Processing post:`, {
    postId,
    latitude,
    longitude,
    category,
    hasLatitude: !!latitude,
    hasLongitude: !!longitude
  });
  
  // Kiểm tra có tọa độ không
  if (!latitude || !longitude) {
    console.warn(`[Map] ❌ Post ${postId || 'unknown'} missing coordinates:`, {
      latitude,
      longitude,
      latitudeType: typeof latitude,
      longitudeType: typeof longitude,
      postKeys: Object.keys(post),
      fullPost: post
    });
    return;
  }
  
  // Kiểm tra tọa độ hợp lệ (phải là số và trong khoảng hợp lệ)
  const latNum = parseFloat(latitude);
  const lngNum = parseFloat(longitude);
  if (isNaN(latNum) || isNaN(lngNum)) {
    console.warn(`[Map] ❌ Post ${postId || 'unknown'} has invalid coordinate types:`, {
      latitude,
      longitude,
      latNum,
      lngNum
    });
    return;
  }
  
  if (latNum < -90 || latNum > 90 || lngNum < -180 || lngNum > 180) {
    console.warn(`[Map] ❌ Post ${postId || 'unknown'} has coordinates out of range:`, {
      latitude: latNum,
      longitude: lngNum
    });
    return;
  }

  // Xác định icon dựa trên danh mục
  // Normalize category để so sánh (trim và lowercase để xử lý các trường hợp)
  const normalizedCategory = category ? category.toString().trim().toLowerCase() : '';
  let iconUrl = '/image/dovat.png'; // Mặc định: Đồ vật
  
  // Kiểm tra các giá trị category từ database
  // Database có: 'Đồ vật', 'Địa điểm'
  if (normalizedCategory === 'địa điểm' || 
      normalizedCategory === 'diadiem' ||
      category === 'Địa điểm') {
    iconUrl = '/image/diadiem.png';
  } else if (normalizedCategory === 'đồ vật' || 
             normalizedCategory === 'dovat' ||
             category === 'Đồ vật') {
    iconUrl = '/image/dovat.png';
  }
  
  console.log(`[Map] Adding marker for post ${postId} - Category: "${category}" (normalized: "${normalizedCategory}") at (${latNum}, ${lngNum}) with icon: ${iconUrl}`);

  // Đảm bảo map đã load xong và sẵn sàng
  if (!map.loaded() || !map.getContainer()) {
    console.warn(`[Map] ⚠️ Map not ready yet for post ${postId}, waiting...`);
    map.once('load', () => {
      console.log(`[Map] ✅ Map loaded, creating marker for post ${postId}`);
      addPostMarker(post);
    });
    return;
  }

  // Tạo custom marker element với icon
  // KHÔNG dùng class CSS để tránh conflict - chỉ dùng inline styles
  const el = document.createElement('div');
  el.setAttribute('data-post-id', postId);
  
  // Set TẤT CẢ styles bằng inline để tránh conflict với CSS
  // QUAN TRỌNG: KHÔNG set position, transform, left, top, right, bottom, margin, transition
  el.style.cssText = `
    width: 40px;
    height: 40px;
    background-image: url(${iconUrl});
    background-size: contain;
    background-repeat: no-repeat;
    background-position: center;
    cursor: pointer;
    border-radius: 50%;
    border: 2px solid white;
    box-shadow: 0 2px 4px rgba(0,0,0,0.3);
    display: block;
  `;
  // KHÔNG có position, transform, transition trong cssText
  
  // Tạo marker đúng chuẩn Mapbox
  // Mapbox sẽ tự động wrap element này vào container (.mapboxgl-marker) và quản lý vị trí
  const marker = new mapboxgl.Marker({
    element: el,
    anchor: 'center'
  })
    .setLngLat([lngNum, latNum])
    .setPopup(
      new mapboxgl.Popup({ 
        offset: 25,
        anchor: 'bottom'
      })
        .setHTML(createPostPopupHTML(post))
    )
    .addTo(map);

  // Lưu marker vào array
  postMarkers.push(marker);
  console.log(`[Map] ✅ Marker added successfully for post ${postId} at (${latNum}, ${lngNum}) with icon ${iconUrl}`);
}

// Tạo HTML cho popup
function createPostPopupHTML(post) {
  // Xử lý cả uppercase và lowercase field names
  const postId = post.postid || post.PostID;
  const title = post.title || post.Title || 'Bài đăng';
  const category = post.category || post.Category;
  const condition = post.condition || post.Condition || post.ItemCondition || '';
  const address = post.address || post.Address || '';
  const description = post.description || post.Description || '';
  
  const imageUrl = post.images && post.images.length > 0 
    ? (post.images[0].imageurl || post.images[0].ImageURL)
    : '/image/recycle.png';
  
  const categoryBadge = category === 'Địa điểm' || category === 'Địa điểm'
    ? '<span style="background: #ec4899; color: white; padding: 2px 8px; border-radius: 4px; font-size: 12px;">Địa điểm</span>'
    : '<span style="background: #3b82f6; color: white; padding: 2px 8px; border-radius: 4px; font-size: 12px;">Đồ vật</span>';

  return `
    <div style="max-width: 250px;">
      <div style="margin-bottom: 8px;">
        <strong style="font-size: 14px;">${escapeHtml(title)}</strong>
      </div>
      <div style="margin-bottom: 8px;">
        ${categoryBadge}
        <span style="margin-left: 8px; font-size: 12px; color: #666;">${escapeHtml(condition)}</span>
      </div>
      ${post.images && post.images.length > 0 ? `
        <div style="margin-bottom: 8px;">
          <img src="${imageUrl}" alt="${escapeHtml(title)}" style="width: 100%; max-height: 150px; object-fit: cover; border-radius: 4px;" />
        </div>
      ` : ''}
      <div style="font-size: 12px; color: #666; margin-bottom: 4px;">
        📍 ${escapeHtml(address)}
      </div>
      ${description ? `
        <div style="font-size: 12px; color: #666; margin-top: 8px; max-height: 60px; overflow: hidden;">
          ${escapeHtml(description.substring(0, 100))}${description.length > 100 ? '...' : ''}
        </div>
      ` : ''}
      <div style="margin-top: 8px; text-align: right;">
        <button onclick="viewPostDetail(${postId})" style="background: #22c55e; color: white; border: none; padding: 4px 12px; border-radius: 4px; cursor: pointer; font-size: 12px;">
          Xem chi tiết
        </button>
      </div>
    </div>
  `;
}

// Xóa tất cả markers
function clearPostMarkers() {
  postMarkers.forEach(marker => {
    marker.remove(); // Mapbox tự động xóa marker khỏi map
  });
  postMarkers = [];
}

// Helper function để escape HTML
function escapeHtml(text) {
  if (!text) return '';
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

// Load bài đăng khi map load xong
// CHỈ load nếu user đã đăng nhập
map.once('load', () => {
  console.log('[Map] Map loaded, checking user session before loading posts...');
  // Không tự động load, sẽ load sau khi checkUserSession() xác nhận đã đăng nhập
  if (isUserLoggedIn) {
    loadApprovedPosts();
  } else {
    console.log('[Map] User chưa đăng nhập, không load posts');
    clearPostMarkers();
  }
});

// Đảm bảo load posts khi map đã load xong
// Sử dụng once('load') để đảm bảo map hoàn toàn sẵn sàng
map.once('load', () => {
  console.log('[Map] ✅ Map đã load xong hoàn toàn, bắt đầu load posts...');
  // Đợi thêm một chút để đảm bảo map hoàn toàn sẵn sàng cho markers
  setTimeout(() => {
    if (isUserLoggedIn) {
      loadApprovedPosts();
    } else {
      console.log('[Map] User chưa đăng nhập, không load posts');
      clearPostMarkers();
    }
  }, 100);
});

// Nếu map đã load sẵn (trường hợp hiếm), cũng đợi một chút để đảm bảo
if (map.loaded()) {
  console.log('[Map] Map already loaded, scheduling posts load...');
  setTimeout(() => {
    if (isUserLoggedIn) {
      loadApprovedPosts();
    } else {
      console.log('[Map] User chưa đăng nhập, không load posts');
      clearPostMarkers();
    }
  }, 200);
}

// Reload markers khi có bài đăng mới được duyệt (có thể gọi từ nơi khác)
window.reloadPostMarkers = loadApprovedPosts;

// ==================== CATEGORY CHANGE HANDLER ====================
function setupCategoryChangeHandler() {
  const categorySelect = document.getElementById("category");
  const conditionSelect = document.getElementById("condition");
  const conditionLabel = document.getElementById("conditionLabel");
  const timeRangeInputs = document.getElementById("timeRangeInputs");
  const timeFrom = document.getElementById("timeFrom");
  const timeTo = document.getElementById("timeTo");

  if (!categorySelect || !conditionSelect || !conditionLabel) return;

  categorySelect.addEventListener("change", (e) => {
    const selectedCategory = e.target.value;
    
    if (selectedCategory === "diadiem") {
      // Đổi label thành "Thời gian"
      conditionLabel.innerHTML = 'Thời gian <span class="required">*</span>';
      
      // Thay đổi options cho Thời gian
      conditionSelect.innerHTML = `
        <option value="">Chọn thời gian</option>
        <option value="cangay">Cả ngày</option>
        <option value="tukhoang">Từ khoảng giờ đến khoảng giờ</option>
      `;
      
      // Ẩn time range inputs mặc định
      if (timeRangeInputs) {
        timeRangeInputs.style.display = "none";
      }
      
      // Reset condition select
      conditionSelect.value = "";
      
    } else if (selectedCategory === "dovat") {
      // Giữ nguyên label "Tình trạng"
      conditionLabel.innerHTML = 'Tình trạng <span class="required">*</span>';
      
      // Giữ nguyên options cho Tình trạng
      conditionSelect.innerHTML = `
        <option value="">Chọn tình trạng</option>
        <option value="moi">Mới</option>
        <option value="dangsu dung">Đang sử dụng</option>
        <option value="dasudung">Đã qua sử dụng</option>
        <option value="hong">Hỏng</option>
        <option value="khac">Khác</option>
      `;
      
      // Ẩn time range inputs
      if (timeRangeInputs) {
        timeRangeInputs.style.display = "none";
      }
      
      // Reset condition select
      conditionSelect.value = "";
    }
  });

  // Xử lý khi chọn "Từ khoảng giờ đến khoảng giờ"
  if (conditionSelect) {
    conditionSelect.addEventListener("change", (e) => {
      if (categorySelect.value === "diadiem" && e.target.value === "tukhoang") {
        if (timeRangeInputs) {
          timeRangeInputs.style.display = "block";
        }
        // Set required cho time inputs
        if (timeFrom) timeFrom.required = true;
        if (timeTo) timeTo.required = true;
      } else {
        if (timeRangeInputs) {
          timeRangeInputs.style.display = "none";
        }
        if (timeFrom) timeFrom.required = false;
        if (timeTo) timeTo.required = false;
      }
    });
  }
}

// ==================== INIT ====================
checkUserSession();

// ==================== ORGANIZATION FORM (Đăng ký Tổ chức) ====================
const organizationFormOverlay = document.getElementById("organizationFormOverlay");
const organizationFormModal = document.getElementById("organizationFormModal");
const organizationFormCloseBtn = document.getElementById("organizationFormCloseBtn");
const organizationForm = document.getElementById("organizationForm");
const btnCancelOrganization = document.getElementById("btnCancelOrganization");
const achievementFileInput = document.getElementById("achievementFileInput");
const btnUploadAchievement = document.getElementById("btnUploadAchievement");
const achievementFilePreviewContainer = document.getElementById("achievementFilePreviewContainer");
const achievementUploadPlaceholder = document.getElementById("achievementUploadPlaceholder");

let selectedFiles = []; // Array to store selected files
const MAX_FILES = 5;
const MAX_FILE_SIZE = 20 * 1024 * 1024; // 20MB in bytes

// Open organization form
function openOrganizationForm() {
  if (organizationFormOverlay) {
    organizationFormOverlay.classList.add("active");
    document.body.style.overflow = "hidden";
  }
}

// Close organization form
function closeOrganizationForm() {
  if (organizationFormOverlay) {
    organizationFormOverlay.classList.remove("active");
    document.body.style.overflow = "";
    // Reset form
    if (organizationForm) {
      organizationForm.reset();
    }
    // Clear file previews
    selectedFiles = [];
    updateFilePreview();
  }
}

// Event listeners for organization form
if (organizationFormCloseBtn) {
  organizationFormCloseBtn.addEventListener("click", closeOrganizationForm);
}

if (btnCancelOrganization) {
  btnCancelOrganization.addEventListener("click", closeOrganizationForm);
}

if (organizationFormOverlay) {
  organizationFormOverlay.addEventListener("click", (e) => {
    if (e.target === organizationFormOverlay) {
      closeOrganizationForm();
    }
  });
}

// File upload handling
if (btnUploadAchievement) {
  btnUploadAchievement.addEventListener("click", () => {
    if (achievementFileInput) {
      achievementFileInput.click();
    }
  });
}

if (achievementFileInput) {
  achievementFileInput.addEventListener("change", (e) => {
    const files = Array.from(e.target.files);
    handleFileSelection(files);
  });
}

// Handle file selection with validation
function handleFileSelection(files) {
  const remainingSlots = MAX_FILES - selectedFiles.length;
  
  if (remainingSlots <= 0) {
    alert(`Bạn chỉ có thể đính kèm tối đa ${MAX_FILES} file.`);
    return;
  }
  
  const filesToAdd = files.slice(0, remainingSlots);
  const invalidFiles = [];
  
  filesToAdd.forEach((file) => {
    // Check file size
    if (file.size > MAX_FILE_SIZE) {
      invalidFiles.push(`${file.name} (vượt quá 20MB)`);
      return;
    }
    
    // Check file type
    const validTypes = [
      'image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp',
      'application/msword', // .doc
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document', // .docx
      'application/vnd.ms-excel', // .xls
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' // .xlsx
    ];
    
    if (!validTypes.includes(file.type)) {
      invalidFiles.push(`${file.name} (định dạng không được hỗ trợ)`);
      return;
    }
    
    selectedFiles.push(file);
  });
  
  if (invalidFiles.length > 0) {
    alert(`Các file sau không hợp lệ:\n${invalidFiles.join('\n')}`);
  }
  
  if (files.length > remainingSlots) {
    alert(`Chỉ ${remainingSlots} file đầu tiên được thêm vào.`);
  }
  
  updateFilePreview();
  
  // Reset input to allow selecting the same file again
  if (achievementFileInput) {
    achievementFileInput.value = '';
  }
}

// Update file preview
function updateFilePreview() {
  if (!achievementFilePreviewContainer || !achievementUploadPlaceholder) return;
  
  if (selectedFiles.length === 0) {
    achievementFilePreviewContainer.style.display = "none";
    achievementUploadPlaceholder.style.display = "block";
    return;
  }
  
  achievementFilePreviewContainer.style.display = "grid";
  achievementUploadPlaceholder.style.display = "none";
  achievementFilePreviewContainer.innerHTML = "";
  
  selectedFiles.forEach((file, index) => {
    const fileItem = document.createElement("div");
    fileItem.className = "file-preview-item";
    
    const isImage = file.type.startsWith('image/');
    
    if (isImage) {
      const img = document.createElement("img");
      img.src = URL.createObjectURL(file);
      img.alt = file.name;
      fileItem.appendChild(img);
    } else {
      const fileIcon = document.createElement("div");
      fileIcon.className = "file-icon";
      if (file.type.includes('word')) {
        fileIcon.textContent = '📄';
      } else if (file.type.includes('excel') || file.type.includes('spreadsheet')) {
        fileIcon.textContent = '📊';
      } else {
        fileIcon.textContent = '📎';
      }
      fileItem.appendChild(fileIcon);
    }
    
    const fileName = document.createElement("div");
    fileName.className = "file-name";
    fileName.textContent = file.name;
    fileItem.appendChild(fileName);
    
    const fileSize = document.createElement("div");
    fileSize.className = "file-size";
    fileSize.textContent = formatFileSize(file.size);
    fileItem.appendChild(fileSize);
    
    const removeBtn = document.createElement("button");
    removeBtn.className = "file-remove";
    removeBtn.textContent = "×";
    removeBtn.addEventListener("click", () => {
      selectedFiles.splice(index, 1);
      updateFilePreview();
    });
    fileItem.appendChild(removeBtn);
    
    achievementFilePreviewContainer.appendChild(fileItem);
  });
}

// Format file size
function formatFileSize(bytes) {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
}

// Handle form submission
if (organizationForm) {
  organizationForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    
    const submitBtn = document.getElementById("btnSubmitOrganization");
    if (!submitBtn) return;
    
    // Disable submit button
    submitBtn.disabled = true;
    submitBtn.textContent = "Đang gửi...";
    
    try {
      // Collect form data
      const formData = new FormData();
      
      // Organization info
      formData.append("orgName", document.getElementById("orgName").value.trim());
      formData.append("orgFoundedDate", document.getElementById("orgFoundedDate").value);
      formData.append("orgWebsite", document.getElementById("orgWebsite").value.trim() || "");
      formData.append("orgField", document.getElementById("orgField").value.trim());
      formData.append("orgAddress", document.getElementById("orgAddress").value.trim());
      formData.append("orgIntroduction", document.getElementById("orgIntroduction").value.trim());
      formData.append("orgAchievements", document.getElementById("orgAchievements").value.trim());
      
      // Representative info
      formData.append("representativeName", document.getElementById("representativeName").value.trim());
      formData.append("representativePhone", document.getElementById("representativePhone").value.trim());
      formData.append("representativeEmail", document.getElementById("representativeEmail").value.trim());
      
      // Append files
      selectedFiles.forEach((file) => {
        formData.append("achievementFiles", file);
      });
      
      // Send to API endpoint
      const response = await fetch(`${API_BASE_URL}/organizations`, {
        method: 'POST',
        body: formData,
        credentials: 'include' // Include session cookies
      });
      
      const data = await response.json();
      
      if (response.ok) {
        alert(data.message || "Đăng ký thành công! Chúng tôi sẽ liên hệ với bạn sớm nhất có thể.");
        closeOrganizationForm();
        // Reset form and files
        organizationForm.reset();
        selectedFiles = [];
        updateFilePreview();
      } else {
        alert(data.error || "Có lỗi xảy ra. Vui lòng thử lại sau.");
      }
      
    } catch (error) {
      console.error("Error submitting organization form:", error);
      alert("Có lỗi xảy ra khi kết nối đến server. Vui lòng thử lại sau.");
    } finally {
      // Re-enable submit button
      submitBtn.disabled = false;
      submitBtn.textContent = "Gửi đăng ký";
    }
  });
}

// ==================== VOLUNTEER FORM (Đăng ký Tình nguyện viên) ====================
const volunteerFormOverlay = document.getElementById("volunteerFormOverlay");
const volunteerFormModal = document.getElementById("volunteerFormModal");
const volunteerFormCloseBtn = document.getElementById("volunteerFormCloseBtn");
const volunteerForm = document.getElementById("volunteerForm");
const btnCancelVolunteer = document.getElementById("btnCancelVolunteer");
const clubLogoInput = document.getElementById("clubLogoInput");
const btnUploadClubLogo = document.getElementById("btnUploadClubLogo");
const clubLogoPreviewContainer = document.getElementById("clubLogoPreviewContainer");
const clubLogoUploadPlaceholder = document.getElementById("clubLogoUploadPlaceholder");
const achievementFileInputVolunteer = document.getElementById("achievementFileInputVolunteer");
const btnUploadAchievementVolunteer = document.getElementById("btnUploadAchievementVolunteer");
const achievementFilePreviewContainerVolunteer = document.getElementById("achievementFilePreviewContainerVolunteer");
const achievementUploadPlaceholderVolunteer = document.getElementById("achievementUploadPlaceholderVolunteer");

let selectedClubLogo = null; // Single file for logo
let selectedAchievementFilesVolunteer = []; // Array to store achievement files
const MAX_ACHIEVEMENT_FILES = 5;
const MAX_FILE_SIZE_VOLUNTEER = 20 * 1024 * 1024; // 20MB

// Open volunteer form
function openVolunteerForm() {
  if (volunteerFormOverlay) {
    volunteerFormOverlay.classList.add("active");
    document.body.style.overflow = "hidden";
  }
}

// Close volunteer form
function closeVolunteerForm() {
  if (volunteerFormOverlay) {
    volunteerFormOverlay.classList.remove("active");
    document.body.style.overflow = "";
    // Reset form
    if (volunteerForm) {
      volunteerForm.reset();
    }
    // Clear file previews
    selectedClubLogo = null;
    selectedAchievementFilesVolunteer = [];
    updateClubLogoPreview();
    updateAchievementFilesPreviewVolunteer();
  }
}

// Event listeners for volunteer form
if (volunteerFormCloseBtn) {
  volunteerFormCloseBtn.addEventListener("click", closeVolunteerForm);
}

if (btnCancelVolunteer) {
  btnCancelVolunteer.addEventListener("click", closeVolunteerForm);
}

if (volunteerFormOverlay) {
  volunteerFormOverlay.addEventListener("click", (e) => {
    if (e.target === volunteerFormOverlay) {
      closeVolunteerForm();
    }
  });
}

// Club logo upload handling
if (btnUploadClubLogo) {
  btnUploadClubLogo.addEventListener("click", () => {
    if (clubLogoInput) {
      clubLogoInput.click();
    }
  });
}

if (clubLogoInput) {
  clubLogoInput.addEventListener("change", (e) => {
    const file = e.target.files[0];
    if (file) {
      // Check if it's an image
      if (!file.type.startsWith('image/')) {
        alert("Vui lòng chọn file ảnh.");
        clubLogoInput.value = '';
        return;
      }
      
      // Check file size
      if (file.size > MAX_FILE_SIZE_VOLUNTEER) {
        alert(`File vượt quá 20MB.`);
        clubLogoInput.value = '';
        return;
      }
      
      selectedClubLogo = file;
      updateClubLogoPreview();
    }
  });
}

// Update club logo preview
function updateClubLogoPreview() {
  if (!clubLogoPreviewContainer || !clubLogoUploadPlaceholder) return;
  
  if (!selectedClubLogo) {
    clubLogoPreviewContainer.style.display = "none";
    clubLogoUploadPlaceholder.style.display = "block";
    return;
  }
  
  clubLogoPreviewContainer.style.display = "block";
  clubLogoUploadPlaceholder.style.display = "none";
  clubLogoPreviewContainer.innerHTML = "";
  
  const fileItem = document.createElement("div");
  fileItem.className = "file-preview-item";
  
  const img = document.createElement("img");
  img.src = URL.createObjectURL(selectedClubLogo);
  img.alt = selectedClubLogo.name;
  fileItem.appendChild(img);
  
  const fileName = document.createElement("div");
  fileName.className = "file-name";
  fileName.textContent = selectedClubLogo.name;
  fileItem.appendChild(fileName);
  
  const fileSize = document.createElement("div");
  fileSize.className = "file-size";
  fileSize.textContent = formatFileSize(selectedClubLogo.size);
  fileItem.appendChild(fileSize);
  
  const removeBtn = document.createElement("button");
  removeBtn.className = "file-remove";
  removeBtn.textContent = "×";
  removeBtn.addEventListener("click", () => {
    selectedClubLogo = null;
    if (clubLogoInput) clubLogoInput.value = '';
    updateClubLogoPreview();
  });
  fileItem.appendChild(removeBtn);
  
  clubLogoPreviewContainer.appendChild(fileItem);
}

// Achievement files upload handling
if (btnUploadAchievementVolunteer) {
  btnUploadAchievementVolunteer.addEventListener("click", () => {
    if (achievementFileInputVolunteer) {
      achievementFileInputVolunteer.click();
    }
  });
}

if (achievementFileInputVolunteer) {
  achievementFileInputVolunteer.addEventListener("change", (e) => {
    const files = Array.from(e.target.files);
    handleAchievementFileSelectionVolunteer(files);
  });
}

// Handle achievement file selection with validation
function handleAchievementFileSelectionVolunteer(files) {
  const remainingSlots = MAX_ACHIEVEMENT_FILES - selectedAchievementFilesVolunteer.length;
  
  if (remainingSlots <= 0) {
    alert(`Bạn chỉ có thể đính kèm tối đa ${MAX_ACHIEVEMENT_FILES} file.`);
    return;
  }
  
  const filesToAdd = files.slice(0, remainingSlots);
  const invalidFiles = [];
  
  filesToAdd.forEach((file) => {
    // Check file size
    if (file.size > MAX_FILE_SIZE_VOLUNTEER) {
      invalidFiles.push(`${file.name} (vượt quá 20MB)`);
      return;
    }
    
    // Check file type
    const validTypes = [
      'image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp',
      'application/msword', // .doc
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document', // .docx
      'application/vnd.ms-excel', // .xls
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' // .xlsx
    ];
    
    if (!validTypes.includes(file.type)) {
      invalidFiles.push(`${file.name} (định dạng không được hỗ trợ)`);
      return;
    }
    
    selectedAchievementFilesVolunteer.push(file);
  });
  
  if (invalidFiles.length > 0) {
    alert(`Các file sau không hợp lệ:\n${invalidFiles.join('\n')}`);
  }
  
  if (files.length > remainingSlots) {
    alert(`Chỉ ${remainingSlots} file đầu tiên được thêm vào.`);
  }
  
  updateAchievementFilesPreviewVolunteer();
  
  // Reset input to allow selecting the same file again
  if (achievementFileInputVolunteer) {
    achievementFileInputVolunteer.value = '';
  }
}

// Update achievement files preview
function updateAchievementFilesPreviewVolunteer() {
  if (!achievementFilePreviewContainerVolunteer || !achievementUploadPlaceholderVolunteer) return;
  
  if (selectedAchievementFilesVolunteer.length === 0) {
    achievementFilePreviewContainerVolunteer.style.display = "none";
    achievementUploadPlaceholderVolunteer.style.display = "block";
    return;
  }
  
  achievementFilePreviewContainerVolunteer.style.display = "grid";
  achievementUploadPlaceholderVolunteer.style.display = "none";
  achievementFilePreviewContainerVolunteer.innerHTML = "";
  
  selectedAchievementFilesVolunteer.forEach((file, index) => {
    const fileItem = document.createElement("div");
    fileItem.className = "file-preview-item";
    
    const isImage = file.type.startsWith('image/');
    
    if (isImage) {
      const img = document.createElement("img");
      img.src = URL.createObjectURL(file);
      img.alt = file.name;
      fileItem.appendChild(img);
    } else {
      const fileIcon = document.createElement("div");
      fileIcon.className = "file-icon";
      if (file.type.includes('word')) {
        fileIcon.textContent = '📄';
      } else if (file.type.includes('excel') || file.type.includes('spreadsheet')) {
        fileIcon.textContent = '📊';
      } else {
        fileIcon.textContent = '📎';
      }
      fileItem.appendChild(fileIcon);
    }
    
    const fileName = document.createElement("div");
    fileName.className = "file-name";
    fileName.textContent = file.name;
    fileItem.appendChild(fileName);
    
    const fileSize = document.createElement("div");
    fileSize.className = "file-size";
    fileSize.textContent = formatFileSize(file.size);
    fileItem.appendChild(fileSize);
    
    const removeBtn = document.createElement("button");
    removeBtn.className = "file-remove";
    removeBtn.textContent = "×";
    removeBtn.addEventListener("click", () => {
      selectedAchievementFilesVolunteer.splice(index, 1);
      updateAchievementFilesPreviewVolunteer();
    });
    fileItem.appendChild(removeBtn);
    
    achievementFilePreviewContainerVolunteer.appendChild(fileItem);
  });
}

// Handle volunteer form submission
if (volunteerForm) {
  volunteerForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    
    const submitBtn = document.getElementById("btnSubmitVolunteer");
    if (!submitBtn) return;
    
    // Validate club logo
    if (!selectedClubLogo) {
      alert("Vui lòng chọn logo/hình ảnh nhận diện CLB/Đội/Nhóm.");
      return;
    }
    
    // Disable submit button
    submitBtn.disabled = true;
    submitBtn.textContent = "Đang gửi...";
    
    try {
      // Collect form data
      const formData = new FormData();
      
      // Personal info
      formData.append("fullName", document.getElementById("volunteerFullName").value.trim());
      formData.append("dateOfBirth", document.getElementById("volunteerDateOfBirth").value);
      formData.append("email", document.getElementById("volunteerEmail").value.trim());
      formData.append("socialMedia", document.getElementById("volunteerSocialMedia").value.trim());
      formData.append("address", document.getElementById("volunteerAddress").value.trim());
      
      // Club info
      formData.append("clubName", document.getElementById("volunteerClubName").value.trim());
      formData.append("clubRole", document.getElementById("volunteerClubRole").value);
      formData.append("affiliatedOrg", document.getElementById("volunteerAffiliatedOrg").value);
      
      // Activity info
      formData.append("activityLinks", document.getElementById("volunteerActivityLinks").value.trim());
      formData.append("achievements", document.getElementById("volunteerAchievements").value.trim());
      
      // Append logo file
      if (selectedClubLogo) {
        formData.append("clubLogo", selectedClubLogo);
      }
      
      // Append achievement files
      selectedAchievementFilesVolunteer.forEach((file) => {
        formData.append("achievementFiles", file);
      });
      
      // Send to API endpoint
      const response = await fetch(`${API_BASE_URL}/volunteers/register`, {
        method: 'POST',
        body: formData,
        credentials: 'include' // Include session cookies
      });
      
      const data = await response.json();
      
      if (response.ok) {
        alert(data.message || "Đăng ký thành công! Chúng tôi sẽ liên hệ với bạn sớm nhất có thể.");
        closeVolunteerForm();
        // Reset form and files
        volunteerForm.reset();
        selectedClubLogo = null;
        selectedAchievementFilesVolunteer = [];
        updateClubLogoPreview();
        updateAchievementFilesPreviewVolunteer();
      } else {
        alert(data.error || "Có lỗi xảy ra. Vui lòng thử lại sau.");
      }
      
    } catch (error) {
      console.error("Error submitting volunteer form:", error);
      alert("Có lỗi xảy ra khi kết nối đến server. Vui lòng thử lại sau.");
    } finally {
      // Re-enable submit button
      submitBtn.disabled = false;
      submitBtn.textContent = "Gửi đăng ký";
    }
  });
}

// Setup category change handler
if (document.readyState === 'loading') {
  // Volunteer Status Modal Event Listeners
  const volunteerStatusCloseBtn = document.getElementById('volunteerStatusCloseBtn');
  const btnCloseVolunteerStatus = document.getElementById('btnCloseVolunteerStatus');
  const volunteerStatusOverlay = document.getElementById('volunteerStatusOverlay');
  
  if (volunteerStatusCloseBtn) {
    volunteerStatusCloseBtn.addEventListener('click', closeVolunteerStatusModal);
  }
  
  if (btnCloseVolunteerStatus) {
    btnCloseVolunteerStatus.addEventListener('click', closeVolunteerStatusModal);
  }
  
  if (volunteerStatusOverlay) {
    volunteerStatusOverlay.addEventListener('click', (e) => {
      if (e.target === volunteerStatusOverlay) {
        closeVolunteerStatusModal();
      }
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    setupCategoryChangeHandler();
  });
} else {
  setupCategoryChangeHandler();
}

const urlParams = new URLSearchParams(window.location.search);
if (urlParams.get("login") === "success") {
  window.history.replaceState({}, document.title, window.location.pathname);
  checkUserSession();
}
