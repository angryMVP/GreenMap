// Script test flow xử lý ảnh
const { getPool } = require('./config/database');
const PostImage = require('./models/PostImage');
const ItemPost = require('./models/ItemPost');

async function testImageFlow() {
  try {
    const pool = await getPool();
    
    console.log('=== TEST IMAGE FLOW ===\n');
    
    // 1. Kiểm tra bài đăng có ảnh
    const [posts] = await pool.query('SELECT PostID, Title FROM ItemPosts ORDER BY CreatedAt DESC LIMIT 1');
    
    if (posts.length === 0) {
      console.log('❌ Không có bài đăng nào');
      return;
    }
    
    const postId = posts[0].PostID;
    console.log(`1. Tìm bài đăng: PostID = ${postId}, Title = ${posts[0].Title}`);
    
    // 2. Lấy ảnh từ database
    const images = await PostImage.findByPostId(postId);
    console.log(`2. Lấy ảnh từ database: ${images.length} ảnh`);
    
    if (images.length === 0) {
      console.log('❌ Không có ảnh trong database');
      return;
    }
    
    // 3. Test toJSON()
    images.forEach((img, index) => {
      const imgData = img.toJSON();
      console.log(`\n3.${index + 1} Image toJSON():`, {
        imageid: imgData.imageid,
        postid: imgData.postid,
        hasImageurl: !!imgData.imageurl,
        imageurlType: typeof imgData.imageurl,
        imageurlLength: imgData.imageurl?.length || 0,
        imageurlStartsWith: imgData.imageurl?.substring(0, 30) || 'N/A',
        isprimary: imgData.isprimary
      });
    });
    
    // 4. Test ItemPost.toJSON() với images
    const post = await ItemPost.findById(postId);
    const postData = post.toJSON();
    postData.images = images.map(img => img.toJSON());
    
    console.log('\n4. Post data với images:', {
      postid: postData.postid,
      title: postData.title,
      hasImages: !!postData.images,
      imagesType: typeof postData.images,
      imagesIsArray: Array.isArray(postData.images),
      imagesLength: postData.images?.length || 0
    });
    
    // 5. Test JSON.stringify (có thể bị vấn đề với base64 dài)
    try {
      const jsonString = JSON.stringify(postData);
      console.log('\n5. JSON.stringify thành công:', {
        jsonLength: jsonString.length,
        firstImageIncluded: jsonString.includes('data:image')
      });
    } catch (error) {
      console.error('\n5. ❌ JSON.stringify lỗi:', error.message);
    }
    
    console.log('\n✅ Test hoàn thành!');
    process.exit(0);
  } catch (error) {
    console.error('❌ Lỗi:', error);
    process.exit(1);
  }
}

testImageFlow();

