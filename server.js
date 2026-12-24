require('dotenv').config();
const express = require('express');
const session = require('express-session');
const cors = require('cors');
const path = require('path');
const { getPool, closePool } = require('./config/database');
const { setNewCaptcha } = require('./utils/captcha');

// Import API profile routes
const thongBaoRoutes = require('./routes/profile/Notification');
const dongGopRoutes = require('./routes/profile/contributions');
const troGiupRoutes = require('./routes/profile/support');


// Configure Passport (must be before routes)
const passport = require('./config/passport');

// Import routes
const authRoutes = require('./routes/auth');
const postsRoutes = require('./routes/posts');
const organizationsRoutes = require('./routes/organizations');

const app = express();
const PORT = process.env.PORT || 8000;

// Middleware
app.use(cors({
  origin: ['http://localhost:8000', 'http://127.0.0.1:8000', 'file://'],
  credentials: true
}));
// Increase body size limit to handle base64 images (50MB for multiple images)
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Session configuration (must be before routes)
app.use(
  session({
    secret: process.env.SESSION_SECRET || 'your-secret-key-change-in-production-12345',
    resave: false,
    saveUninitialized: false,
    name: 'greenmap.sid', // Đặt tên cookie rõ ràng
    cookie: {
      secure: process.env.NODE_ENV === 'production', // false trong dev (http), true trong production (https)
      httpOnly: true,
      maxAge: 24 * 60 * 60 * 1000, // 24 hours
      sameSite: process.env.NODE_ENV === 'production' ? 'lax' : 'lax', // 'lax' cho same-origin requests
      path: '/' // Cookie có sẵn cho tất cả paths
    },
  })
);

// Request logging middleware (for debugging) - after body parsing and session
app.use((req, res, next) => {
  if (req.path.startsWith('/api')) {
    console.log(`\n📥 ${req.method} ${req.path}`);
    console.log('   Session ID:', req.sessionID);
    console.log('   Has session:', !!req.session);
    if (req.session) {
      console.log('   Session user_id:', req.session.user_id || 'none');
      console.log('   Session keys:', Object.keys(req.session));
    }
    // Log cookies from request
    console.log('   Cookies:', req.headers.cookie || 'none');
    if (req.method === 'POST' || req.method === 'PUT') {
      console.log('   Body:', JSON.stringify(req.body, null, 2));
    }
  }
  next();
});

// Initialize Passport (must be after session, before routes)
app.use(passport.initialize());
app.use(passport.session());

// Initialize captcha for new sessions
app.use((req, res, next) => {
  if (!req.session.captcha_code) {
    setNewCaptcha(req.session);
  }
  next();
});

// API Routes (must be before static files to avoid conflicts)
app.use('/api', authRoutes);
app.use('/api/posts', postsRoutes);
app.use('/api/organizations', organizationsRoutes);
const volunteersRoutes = require('./routes/volunteers');
console.log('[Server] Volunteers router loaded:', typeof volunteersRoutes);
app.use('/api/volunteers', volunteersRoutes);
app.use('/api/Notification', thongBaoRoutes);
app.use('/api/contributions', dongGopRoutes);
app.use('/api/support', troGiupRoutes);

// Route for root - serve trangchu/index.html (must be before static files)
app.get('/', (req, res) => {
  try {
    const indexPath = path.join(__dirname, 'trangchu', 'index.html');
    res.sendFile(indexPath, (err) => {
      if (err) {
        console.error('Error serving index.html:', err);
        res.status(500).send('Internal Server Error');
      }
    });
  } catch (err) {
    console.error('Error serving index.html:', err);
    res.status(500).send('Internal Server Error');
  }
});

// Route for post detail page with Open Graph tags (for Facebook sharing)
// This route renders server-side HTML with OG tags so Facebook crawler can read them
app.get('/item/:id', async (req, res) => {
  try {
    const ItemPost = require('./models/ItemPost');
    const PostImage = require('./models/PostImage');
    const fs = require('fs');
    
    const postId = req.params.id;
    
    // Get post data from database
    const post = await ItemPost.findById(postId);
    
    if (!post) {
      return res.status(404).send('Bài đăng không tồn tại.');
    }
    
    // Only show approved posts
    if (post.approvalstatus !== 'Đã duyệt') {
      return res.status(404).send('Bài đăng không tồn tại hoặc chưa được duyệt.');
    }
    
    // Get images
    const images = await PostImage.findByPostId(post.postid);
    
    // Prepare data for template
    const baseUrl = `${req.protocol}://${req.get('host')}`;
    const postUrl = `${baseUrl}/item/${post.postid}`;
    
      // Get first image or default image
      let imageUrl = `${baseUrl}/image/recycle.png`; // Default image
      if (images && images.length > 0) {
        const firstImage = images[0];
        // If image is base64, use the image endpoint we created
        if (firstImage.imageurl && firstImage.imageurl.startsWith('data:image')) {
          // Use the image serving endpoint
          imageUrl = `${baseUrl}/api/posts/${post.postid}/image/${firstImage.imageid}`;
        } else if (firstImage.imageurl) {
          // If it's already a URL
          imageUrl = firstImage.imageurl.startsWith('http') 
            ? firstImage.imageurl 
            : `${baseUrl}${firstImage.imageurl}`;
        }
      }
    
    // Create description (limit to 200 chars for OG)
    let description = post.description || '';
    if (description.length > 200) {
      description = description.substring(0, 197) + '...';
    }
    if (!description) {
      description = `${post.category} - ${post.condition} tại ${post.address}`;
    }
    
    // Add category and condition to description
    const categoryText = post.category === 'Địa điểm' 
      ? 'Địa điểm' 
      : 'Đồ vật';
    description = `${categoryText} - ${post.condition || 'N/A'}. ${description}`;
    
    // Read template
    const templatePath = path.join(__dirname, 'views', 'post-detail.html');
    let template = fs.readFileSync(templatePath, 'utf8');
    
    // Replace placeholders
    template = template.replace(/\{\{title\}\}/g, escapeHtml(post.title || 'Bài đăng'));
    template = template.replace(/\{\{description\}\}/g, escapeHtml(description));
    template = template.replace(/\{\{image\}\}/g, escapeHtml(imageUrl));
    template = template.replace(/\{\{url\}\}/g, escapeHtml(postUrl));
    template = template.replace(/\{\{postId\}\}/g, post.postid);
    
    res.send(template);
  } catch (error) {
    console.error('Error rendering post detail page:', error);
    res.status(500).send('Lỗi khi tải trang chi tiết.');
  }
});

// Helper function to escape HTML
function escapeHtml(text) {
  if (!text) return '';
  const map = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#039;'
  };
  return text.replace(/[&<>"']/g, m => map[m]);
}

// Route to serve post images (for OG tags)
// This endpoint serves images from base64 data stored in database
app.get('/api/posts/:id/image/:imageId', async (req, res) => {
  try {
    const PostImage = require('./models/PostImage');
    const image = await PostImage.findById(req.params.imageId);
    
    if (!image || image.postid != req.params.id) {
      return res.status(404).send('Image not found');
    }
    
    // If image is base64, convert and serve
    if (image.imageurl && image.imageurl.startsWith('data:image')) {
      const base64Data = image.imageurl.split(',')[1];
      const imageBuffer = Buffer.from(base64Data, 'base64');
      const contentType = image.imageurl.match(/data:image\/(\w+);/)[1];
      
      res.setHeader('Content-Type', `image/${contentType}`);
      res.setHeader('Cache-Control', 'public, max-age=31536000'); // Cache 1 year
      res.send(imageBuffer);
    } else {
      // If it's a URL, redirectn
      res.redirect(image.imageurl);
    }
  } catch (error) {
    console.error('Error serving post image:', error);
    res.status(500).send('Error loading image');
  }
});

// Serve static files (HTML, CSS, JS, images) - after API routes and root route
app.use(express.static(path.join(__dirname)));

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'OK', message: 'Server is running' });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('❌ Unhandled Error:', err);
  console.error('   Stack:', err.stack);
  console.error('   Path:', req.path);
  console.error('   Method:', req.method);
  
  // Don't send response if headers already sent
  if (res.headersSent) {
    return next(err);
  }
  
  res.status(500).json({
    error: 'Đã xảy ra lỗi. Vui lòng thử lại sau.',
    ...(process.env.NODE_ENV === 'development' && { details: err.message })
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    error: 'Endpoint không tồn tại.',
  });
});

// Start server
async function startServer() {
  // Start server even if database connection fails
  // Database will be connected on first request
  app.listen(PORT, async () => {
    console.log(`🚀 Server is running on http://localhost:${PORT}`);
    console.log(`📄 Frontend pages:`);
    console.log(`   GET  / - Trang chủ (index.html)`);
    console.log(`   GET  /dangnhap/dangnhap.html - Trang đăng nhập`);
    console.log(`   GET  /dangki/dangki.html - Trang đăng ký`);
    console.log(`📝 API endpoints:`);
    console.log(`   POST /api/register - Đăng ký`);
    console.log(`   POST /api/login - Đăng nhập`);
    console.log(`   POST /api/logout - Đăng xuất`);
    console.log(`   GET  /api/captcha - Lấy mã captcha mới`);
    console.log(`   GET  /api/me - Kiểm tra session`);
    console.log(`   PUT  /api/profile - Cập nhật thông tin cá nhân`);
    console.log(`   GET  /api/auth/google - Đăng nhập Google`);
    console.log(`   GET  /api/auth/google/callback - Google OAuth callback`);
    console.log(`📦 Posts API endpoints:`);
    console.log(`   POST /api/posts - Tạo bài đăng mới`);
    console.log(`   GET  /api/posts - Lấy danh sách bài đăng đã duyệt`);
    console.log(`   GET  /api/posts/:id - Lấy chi tiết bài đăng`);
    console.log(`   GET  /api/posts/user/my-posts - Lấy bài đăng của user`);
    console.log(`   GET  /api/posts/review/pending - Lấy bài chờ duyệt (Moderator)`);
    console.log(`   PUT  /api/posts/:id/approve - Duyệt bài (Moderator)`);
    console.log(`   PUT  /api/posts/:id/reject - Từ chối bài (Moderator)`);
    console.log(`   PUT  /api/posts/:id - Cập nhật bài đăng`);
    console.log(`   DELETE /api/posts/:id - Xóa bài đăng`);
    console.log(`   GET  /api/posts/:id/image/:imageId - Serve ảnh bài đăng`);
    console.log(`📄 Post detail page (for Facebook sharing):`);
    console.log(`   GET  /item/:id - Trang chi tiết với OG tags`);
    
    // Try to connect to database (non-blocking)
    try {
      await getPool();
      console.log('✅ Database connected successfully');
    } catch (error) {
      console.warn('⚠️  Database connection failed. Server will continue, but database features may not work.');
      console.warn('   Database will be connected on first request.');
    }
  });
}

// Graceful shutdown
process.on('SIGINT', async () => {
  console.log('\n🛑 Shutting down gracefully...');
  await closePool();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  console.log('\n🛑 Shutting down gracefully...');
  await closePool();
  process.exit(0);
});

startServer();

