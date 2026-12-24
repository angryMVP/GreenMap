// Script để kiểm tra ảnh trong database
const { getPool } = require('./config/database');

async function checkPostImages() {
  try {
    const pool = await getPool();
    
    // Lấy tất cả bài đăng
    const [posts] = await pool.query('SELECT PostID, Title, UserID FROM ItemPosts ORDER BY CreatedAt DESC LIMIT 5');
    
    console.log(`Found ${posts.length} posts`);
    
    for (const post of posts) {
      console.log(`\n=== Post ID: ${post.PostID}, Title: ${post.Title} ===`);
      
      // Lấy ảnh của bài đăng này
      const [images] = await pool.query(
        'SELECT ImageID, PostID, ImageURL, ImageOrder, IsPrimary FROM PostImages WHERE PostID = ?',
        [post.PostID]
      );
      
      console.log(`  Images found: ${images.length}`);
      
      if (images.length > 0) {
        images.forEach((img, index) => {
          console.log(`  Image ${index + 1}:`, {
            ImageID: img.ImageID,
            ImageOrder: img.ImageOrder,
            IsPrimary: img.IsPrimary,
            ImageURLLength: img.ImageURL?.length || 0,
            ImageURLPreview: img.ImageURL?.substring(0, 100) || 'N/A',
            isBase64: img.ImageURL?.startsWith('data:image') || false
          });
        });
      } else {
        console.log(`  ⚠️  No images found for this post!`);
      }
    }
    
    process.exit(0);
  } catch (error) {
    console.error('Error:', error);
    process.exit(1);
  }
}

checkPostImages();

