const express = require('express');
const router = express.Router();
const { getPool } = require('../config/database');
const ItemPost = require('../models/ItemPost');
const PostImage = require('../models/PostImage');
const PostApprovalRequest = require('../models/PostApprovalRequest');
const UserProfile = require('../models/UserProfile');
const requireAuth = require('../middleware/requireAuth');
const checkModerator = require('../middleware/checkModerator');
const { createModeratorNotification, createUserNotification } = require('../utils/notificationHelper');

// Tạo bài đăng mới
router.post('/', requireAuth, async (req, res) => {
  try {
    const {
      title,
      category,
      condition,
      address,
      latitude,
      longitude,
      contactEmail,
      contactPhone,
      description,
      images,
      isFirstPost, // Flag từ frontend để báo đây là lần đăng đầu
      usedGPS // Flag để báo user đã dùng GPS thực sự
    } = req.body;

    // Validation
    const errors = [];
    if (!title || !title.trim()) {
      errors.push('Vui lòng nhập tiêu đề!');
    }
    if (!category || !['Đồ vật', 'Địa điểm'].includes(category)) {
      errors.push('Danh mục không hợp lệ!');
    }
    if (!condition || !['Mới', 'Đang sử dụng', 'Đã qua sử dụng', 'Hỏng', 'Khác'].includes(condition)) {
      errors.push('Tình trạng không hợp lệ!');
    }
    if (!address || !address.trim()) {
      errors.push('Vui lòng nhập địa chỉ!');
    }
    if (!latitude || !longitude) {
      errors.push('Vui lòng cung cấp tọa độ địa điểm!');
    }

    // ⚠️ RÀNG BUỘC GPS: Kiểm tra xem user đã đăng bài chưa
    let userProfile = await UserProfile.findByUserId(req.user.userid);
    
    // Nếu user chưa có profile, tạo mới
    if (!userProfile) {
      userProfile = await UserProfile.createOrUpdate(req.user.userid, {});
      userProfile = await UserProfile.findByUserId(req.user.userid);
    }
    
    // Nếu đây là lần đăng đầu tiên, BẮT BUỘC phải dùng GPS hiện tại
    if (!userProfile.haspostedbefore || userProfile.haspostedbefore === 0) {
      if (!usedGPS) {
        return res.status(403).json({
          error: 'Lần đăng bài đầu tiên bắt buộc phải sử dụng vị trí GPS hiện tại của bạn. Vui lòng cho phép truy cập vị trí và nhấn nút "Lấy vị trí hiện tại 📍".',
          requireGPS: true,
          isFirstPost: true
        });
      }
      
      console.log(`🔒 First-time post: User ${req.user.userid} must use GPS location`);
    }

    if (errors.length > 0) {
      return res.status(400).json({
        error: errors[0],
        errors: errors
      });
    }

    // Create post
    const post = await ItemPost.create({
      userid: req.user.userid,
      title: title.trim(),
      category,
      condition,
      address: address.trim(),
      latitude: parseFloat(latitude),
      longitude: parseFloat(longitude),
      contactemail: contactEmail || null,
      contactphone: contactPhone || null,
      description: description || null
    });

    // Create images if provided
    if (images && Array.isArray(images) && images.length > 0) {
      console.log(`Creating ${images.length} images for post ${post.postid}`);
      try {
        const createdImages = await PostImage.createMultiple(
          images.map(img => ({
            postid: post.postid,
            imageurl: img
          }))
        );
        console.log(`Successfully created ${createdImages.length} images for post ${post.postid}`);
      } catch (error) {
        console.error(`Error creating images for post ${post.postid}:`, error);
        throw error;
      }
    } else {
      console.log(`No images provided for post ${post.postid}`);
    }

    // Ensure approval request is created (trigger should handle this, but ensure it exists)
    let approvalRequest = await PostApprovalRequest.findByPostId(post.postid);
    if (!approvalRequest) {
      approvalRequest = await PostApprovalRequest.create({
        postid: post.postid,
        requestedby: req.user.userid
      });
    }

    // 🎯 Lưu vị trí mặc định vào UserProfile nếu là lần đăng đầu tiên
    if (!userProfile.haspostedbefore || userProfile.haspostedbefore === 0) {
      await UserProfile.createOrUpdate(req.user.userid, {
        defaultlatitude: parseFloat(latitude),
        defaultlongitude: parseFloat(longitude),
        address: address.trim(), // Cập nhật luôn địa chỉ
        haspostedbefore: 1,
        firstpostdate: new Date()
      });
      console.log(`✅ Saved default location for user ${req.user.userid}: (${latitude}, ${longitude})`);
    }

    // Get post with images
    const postImages = await PostImage.findByPostId(post.postid);
    const postData = post.toJSON();
    postData.images = postImages.map(img => img.toJSON());

    // Create priority notification for moderators
    await createModeratorNotification({
      entityType: 'Post',
      entityID: post.postid,
      title: 'Bài đăng mới cần duyệt',
      message: `Có bài đăng mới: "${title}" (${category}). Vui lòng xem xét và duyệt.`,
      priority: 'Urgent',
      actionURL: `/moderator/post/${post.postid}`
    });

    return res.status(201).json({
      message: 'Bài đăng đã được tạo thành công và đang chờ duyệt!',
      post: postData,
      savedDefaultLocation: !userProfile.haspostedbefore || userProfile.haspostedbefore === 0
    });
  } catch (error) {
    console.error('Create post error:', error);
    console.error('Error stack:', error.stack);
    console.error('Error details:', {
      message: error.message,
      code: error.code,
      sqlState: error.sqlState,
      sqlMessage: error.sqlMessage
    });
    return res.status(500).json({
      error: 'Không thể tạo bài đăng. Vui lòng thử lại sau.',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// Lấy danh sách bài đăng đã duyệt (cho bản đồ và danh sách)
router.get('/', async (req, res) => {
  try {
    const { category, lat, lng, radius, limit } = req.query;

    const options = {};
    if (category) options.category = category;
    if (lat && lng && radius) {
      options.lat = parseFloat(lat);
      options.lng = parseFloat(lng);
      options.radius = parseFloat(radius);
    }
    if (limit) options.limit = parseInt(limit);

    const posts = await ItemPost.findApproved(options);

    // Get images for each post and convert to JSON format
    const postsWithImages = [];
    for (let post of posts) {
      // findApproved trả về plain objects từ SQL với AuthorName
      // Normalize keys về lowercase
      const postData = {
        postid: post.PostID || post.postid,
        userid: post.UserID || post.userid,
        title: post.Title || post.title,
        category: post.Category || post.category,
        condition: post.ItemCondition || post.Condition || post.condition,
        address: post.Address || post.address,
        latitude: post.Latitude || post.latitude,
        longitude: post.Longitude || post.longitude,
        contactemail: post.ContactEmail || post.contactemail,
        contactphone: post.ContactPhone || post.contactphone,
        description: post.Description || post.description,
        approvalstatus: post.ApprovalStatus || post.approvalstatus,
        reviewerid: post.ReviewerID || post.reviewerid,
        reviewedat: post.ReviewedAt || post.reviewedat,
        rejectionreason: post.RejectionReason || post.rejectionreason,
        status: post.Status || post.status,
        createdat: post.CreatedAt || post.createdat,
        updatedat: post.UpdatedAt || post.updatedat,
        authorname: post.AuthorName || post.authorname,
        authoremail: post.AuthorEmail || post.authoremail
      };
      
      const images = await PostImage.findByPostId(postData.postid);
      postData.images = images.map(img => img.toJSON());
      
      postsWithImages.push(postData);
    }

    return res.json({
      posts: postsWithImages
    });
  } catch (error) {
    console.error('Get posts error:', error);
    return res.status(500).json({
      error: 'Không thể lấy danh sách bài đăng. Vui lòng thử lại sau.',
    });
  }
});

// Lấy danh sách bài đăng của user
router.get('/user/my-posts', requireAuth, async (req, res) => {
  try {
    const { approvalStatus, status } = req.query;
    
    const options = {};
    if (approvalStatus) options.approvalStatus = approvalStatus;
    if (status) options.status = status;

    const posts = await ItemPost.findByUserId(req.user.userid, options);
    console.log(`[API] Found ${posts.length} posts for user ${req.user.userid}`);

    // Get images for each post - ĐẢM BẢO FORMAT THỐNG NHẤT
    const postsWithImages = [];
    for (let post of posts) {
      // post là ItemPost instance, lấy postid trực tiếp
      const postId = post.postid;
      
      if (!postId) {
        console.error('[API] Cannot find PostID for post:', post);
        continue;
      }
      
      // Tạo postData từ toJSON() trước
      const postData = post.toJSON();
      
      // Lấy ảnh từ database
      try {
        const images = await PostImage.findByPostId(postId);
        console.log(`[API] Post ${postId} - Found ${images.length} images`);
        
        // Format thống nhất: images là array of objects với imageurl (base64)
        postData.images = images.map(img => {
          const imgData = img.toJSON();
          // Đảm bảo format: {imageid, postid, imageurl, imageorder, isprimary, createdat}
          return {
            imageid: imgData.imageid,
            postid: imgData.postid,
            imageurl: imgData.imageurl, // Base64 string
            imageorder: imgData.imageorder || 0,
            isprimary: imgData.isprimary || 0,
            createdat: imgData.createdat
          };
        });
        
        console.log(`[API] Post ${postId} - Images formatted:`, {
          count: postData.images.length,
          firstImageHasUrl: !!postData.images[0]?.imageurl,
          firstImageUrlLength: postData.images[0]?.imageurl?.length || 0
        });
      } catch (error) {
        console.error(`[API] Error getting images for post ${postId}:`, error);
        postData.images = []; // Đảm bảo luôn có images array, không bao giờ undefined
      }
      
      // Đảm bảo images luôn là array
      if (!Array.isArray(postData.images)) {
        console.warn(`[API] Post ${postId} - images is not array, fixing...`);
        postData.images = [];
      }
      
      postsWithImages.push(postData);
    }

    // Log để debug
    console.log(`[API] Returning ${postsWithImages.length} posts with images`);
    if (postsWithImages.length > 0) {
      const firstPost = postsWithImages[0];
      console.log(`[API] First post structure:`, {
        postid: firstPost.postid,
        title: firstPost.title,
        hasImagesKey: 'images' in firstPost,
        imagesType: typeof firstPost.images,
        imagesIsArray: Array.isArray(firstPost.images),
        imagesLength: firstPost.images?.length || 0,
        firstImageHasUrl: firstPost.images?.[0]?.imageurl ? true : false
      });
    }
    
    return res.json({
      posts: postsWithImages
    });
  } catch (error) {
    console.error('[API] Get user posts error:', error);
    return res.status(500).json({
      error: 'Không thể lấy danh sách bài đăng. Vui lòng thử lại sau.',
    });
  }
});

// Moderator: Lấy thống kê (số bài pending, approved, rejected)
// PHẢI ĐẶT TRƯỚC route /:id để tránh conflict
router.get('/review/stats', checkModerator, async (req, res) => {
  try {
    const pool = await getPool();
    
    // Đếm số bài theo từng trạng thái
    const [pendingRows] = await pool.query(
      "SELECT COUNT(*) as count FROM ItemPosts WHERE ApprovalStatus = 'Chờ duyệt'"
    );
    const [approvedRows] = await pool.query(
      "SELECT COUNT(*) as count FROM ItemPosts WHERE ApprovalStatus = 'Đã duyệt'"
    );
    const [rejectedRows] = await pool.query(
      "SELECT COUNT(*) as count FROM ItemPosts WHERE ApprovalStatus = 'Từ chối'"
    );

    return res.json({
      pending: pendingRows[0]?.count || 0,
      approved: approvedRows[0]?.count || 0,
      rejected: rejectedRows[0]?.count || 0
    });
  } catch (error) {
    console.error('Get review stats error:', error);
    return res.status(500).json({
      error: 'Không thể lấy thống kê. Vui lòng thử lại sau.',
    });
  }
});

// Moderator: Lấy danh sách bài chờ duyệt
// PHẢI ĐẶT TRƯỚC route /:id để tránh conflict
router.get('/review/pending', checkModerator, async (req, res) => {
  try {
    const posts = await ItemPost.findPendingForReview(req.user.userid);

    // Get images for each post
    for (let post of posts) {
      const images = await PostImage.findByPostId(post.postid);
      post.images = images.map(img => img.toJSON());
    }

    return res.json({
      posts: posts
    });
  } catch (error) {
    console.error('Get pending posts error:', error);
    return res.status(500).json({
      error: 'Không thể lấy danh sách bài chờ duyệt. Vui lòng thử lại sau.',
    });
  }
});

// Lấy bài đăng theo ID
// PHẢI ĐẶT SAU các route cụ thể như /review/*, /user/*
router.get('/:id', async (req, res) => {
  try {
    const post = await ItemPost.findById(req.params.id);
    
    if (!post) {
      return res.status(404).json({
        error: 'Bài đăng không tồn tại.',
      });
    }

    const images = await PostImage.findByPostId(post.postid);
    const postData = post.toJSON();
    postData.images = images.map(img => img.toJSON());

    return res.json({
      post: postData
    });
  } catch (error) {
    console.error('Get post by ID error:', error);
    return res.status(500).json({
      error: 'Không thể lấy thông tin bài đăng. Vui lòng thử lại sau.',
    });
  }
});

// Moderator: Duyệt bài đăng
router.put('/:id/approve', checkModerator, async (req, res) => {
  try {
    const { notes } = req.body;
    const post = await ItemPost.findById(req.params.id);

    if (!post) {
      return res.status(404).json({
        error: 'Bài đăng không tồn tại.',
      });
    }

    if (post.approvalstatus !== 'Chờ duyệt') {
      return res.status(400).json({
        error: 'Bài đăng này không ở trạng thái chờ duyệt.',
      });
    }

    // Approve the post
    const approvedPost = await post.approve(req.user.userid, notes);

    // Get images
    const images = await PostImage.findByPostId(approvedPost.postid);
    const postData = approvedPost.toJSON();
    postData.images = images.map(img => img.toJSON());

    // Create notification for user
    await createUserNotification({
      userID: post.userid,
      title: 'Bài đăng đã được duyệt',
      message: `Bài đăng "${post.title}" của bạn đã được duyệt và hiển thị trên bản đồ.`,
      entityType: 'Post',
      entityID: post.postid
    });

    return res.json({
      message: 'Bài đăng đã được duyệt thành công!',
      post: postData
    });
  } catch (error) {
    console.error('Approve post error:', error);
    return res.status(500).json({
      error: 'Không thể duyệt bài đăng. Vui lòng thử lại sau.',
    });
  }
});

// Moderator: Từ chối bài đăng
router.put('/:id/reject', checkModerator, async (req, res) => {
  try {
    const { rejectionReason } = req.body;
    const post = await ItemPost.findById(req.params.id);

    if (!post) {
      return res.status(404).json({
        error: 'Bài đăng không tồn tại.',
      });
    }

    if (post.approvalstatus !== 'Chờ duyệt') {
      return res.status(400).json({
        error: 'Bài đăng này không ở trạng thái chờ duyệt.',
      });
    }

    if (!rejectionReason || !rejectionReason.trim()) {
      return res.status(400).json({
        error: 'Vui lòng nhập lý do từ chối.',
      });
    }

    // Reject the post
    const rejectedPost = await post.reject(req.user.userid, rejectionReason.trim());

    // Get images
    const images = await PostImage.findByPostId(rejectedPost.postid);
    const postData = rejectedPost.toJSON();
    postData.images = images.map(img => img.toJSON());

    // Create notification for user
    await createUserNotification({
      userID: post.userid,
      title: 'Bài đăng đã bị từ chối',
      message: `Bài đăng "${post.title}" của bạn đã bị từ chối. Lý do: ${rejectionReason.trim()}`,
      entityType: 'Post',
      entityID: post.postid
    });

    return res.json({
      message: 'Bài đăng đã bị từ chối.',
      post: postData
    });
  } catch (error) {
    console.error('Reject post error:', error);
    return res.status(500).json({
      error: 'Không thể từ chối bài đăng. Vui lòng thử lại sau.',
    });
  }
});

// Cập nhật bài đăng (chỉ người đăng)
router.put('/:id', requireAuth, async (req, res) => {
  try {
    const post = await ItemPost.findById(req.params.id);

    if (!post) {
      return res.status(404).json({
        error: 'Bài đăng không tồn tại.',
      });
    }

    if (post.userid !== req.user.userid) {
      return res.status(403).json({
        error: 'Bạn không có quyền chỉnh sửa bài đăng này.',
      });
    }

    // Only allow editing if not approved yet
    if (post.approvalstatus === 'Đã duyệt') {
      return res.status(400).json({
        error: 'Không thể chỉnh sửa bài đăng đã được duyệt.',
      });
    }

    const {
      title,
      category,
      condition,
      address,
      latitude,
      longitude,
      contactEmail,
      contactPhone,
      description,
      images
    } = req.body;

    const updateData = {};
    if (title !== undefined) updateData.title = title;
    if (category !== undefined) updateData.category = category;
    if (condition !== undefined) updateData.condition = condition;
    if (address !== undefined) updateData.address = address;
    if (latitude !== undefined) updateData.latitude = latitude;
    if (longitude !== undefined) updateData.longitude = longitude;
    if (contactEmail !== undefined) updateData.contactemail = contactEmail;
    if (contactPhone !== undefined) updateData.contactphone = contactPhone;
    if (description !== undefined) updateData.description = description;

    await post.update(updateData);

    // Update images if provided
    if (images && Array.isArray(images)) {
      await PostImage.deleteByPostId(post.postid);
      if (images.length > 0) {
        await PostImage.createMultiple(
          images.map(img => ({
            postid: post.postid,
            imageurl: img
          }))
        );
      }
    }

    // Get updated post with images
    const updatedPost = await ItemPost.findById(post.postid);
    const postImages = await PostImage.findByPostId(updatedPost.postid);
    const postData = updatedPost.toJSON();
    postData.images = postImages.map(img => img.toJSON());

    return res.json({
      message: 'Bài đăng đã được cập nhật thành công!',
      post: postData
    });
  } catch (error) {
    console.error('Update post error:', error);
    return res.status(500).json({
      error: 'Không thể cập nhật bài đăng. Vui lòng thử lại sau.',
    });
  }
});

// Xóa bài đăng (chỉ người đăng)
router.delete('/:id', requireAuth, async (req, res) => {
  try {
    const post = await ItemPost.findById(req.params.id);

    if (!post) {
      return res.status(404).json({
        error: 'Bài đăng không tồn tại.',
      });
    }

    if (post.userid !== req.user.userid) {
      return res.status(403).json({
        error: 'Bạn không có quyền xóa bài đăng này.',
      });
    }

    // Soft delete
    await post.update({ status: 'Deleted' });

    return res.json({
      message: 'Bài đăng đã được xóa thành công!'
    });
  } catch (error) {
    console.error('Delete post error:', error);
    return res.status(500).json({
      error: 'Không thể xóa bài đăng. Vui lòng thử lại sau.',
    });
  }
});

module.exports = router;

