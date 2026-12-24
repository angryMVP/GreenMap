/**
 * Script để cập nhật Category ENUM từ 'Chia sẻ', 'Tình nguyện' sang 'Đồ vật', 'Địa điểm'
 * Chạy script này: node scripts/update_category_enum.js
 */

const { getPool } = require('../config/database');

async function updateCategoryEnum() {
  let pool;
  let connection;
  
  try {
    console.log('🔄 Bắt đầu cập nhật Category ENUM...');
    
    pool = await getPool();
    connection = await pool.getConnection();
    
    // Bắt đầu transaction
    await connection.beginTransaction();
    
    console.log('📊 Kiểm tra dữ liệu hiện tại...');
    
    // Kiểm tra xem bảng ItemPosts có tồn tại không
    const [tables] = await connection.query(`
      SELECT TABLE_NAME 
      FROM information_schema.TABLES 
      WHERE TABLE_SCHEMA = DATABASE() 
      AND TABLE_NAME = 'ItemPosts'
    `);
    
    if (tables.length === 0) {
      console.log('⚠️  Bảng ItemPosts chưa tồn tại. Không cần cập nhật.');
      return;
    }
    
    // Kiểm tra dữ liệu hiện tại
    const [currentData] = await connection.query(`
      SELECT Category, COUNT(*) as count 
      FROM ItemPosts 
      GROUP BY Category
    `);
    
    console.log('📈 Dữ liệu hiện tại:');
    currentData.forEach(row => {
      console.log(`   - ${row.Category}: ${row.count} bài đăng`);
    });
    
    // Bước 1: Cập nhật dữ liệu trong bảng ItemPosts
    console.log('\n🔄 Bước 1: Cập nhật dữ liệu...');
    
    const [update1] = await connection.query(`
      UPDATE ItemPosts 
      SET Category = 'Đồ vật' 
      WHERE Category = 'Chia sẻ'
    `);
    console.log(`   ✅ Đã cập nhật ${update1.affectedRows} bài đăng: 'Chia sẻ' → 'Đồ vật'`);
    
    const [update2] = await connection.query(`
      UPDATE ItemPosts 
      SET Category = 'Địa điểm' 
      WHERE Category = 'Tình nguyện'
    `);
    console.log(`   ✅ Đã cập nhật ${update2.affectedRows} bài đăng: 'Tình nguyện' → 'Địa điểm'`);
    
    // Bước 2: Kiểm tra xem có giá trị nào khác không
    const [otherCategories] = await connection.query(`
      SELECT DISTINCT Category 
      FROM ItemPosts 
      WHERE Category NOT IN ('Đồ vật', 'Địa điểm')
    `);
    
    if (otherCategories.length > 0) {
      console.log('\n⚠️  Cảnh báo: Có các giá trị Category khác:');
      otherCategories.forEach(row => {
        console.log(`   - ${row.Category}`);
      });
    }
    
    // Bước 3: Thay đổi ENUM definition
    console.log('\n🔄 Bước 2: Thay đổi ENUM definition...');
    
    // MySQL không hỗ trợ ALTER ENUM trực tiếp, cần tạo cột mới
    // Kiểm tra xem cột Category_new đã tồn tại chưa
    const [columns] = await connection.query(`
      SELECT COLUMN_NAME 
      FROM information_schema.COLUMNS 
      WHERE TABLE_SCHEMA = DATABASE() 
      AND TABLE_NAME = 'ItemPosts' 
      AND COLUMN_NAME = 'Category_new'
    `);
    
    if (columns.length === 0) {
      // Tạo cột mới
      await connection.query(`
        ALTER TABLE ItemPosts 
        ADD COLUMN Category_new ENUM('Đồ vật', 'Địa điểm') NOT NULL DEFAULT 'Đồ vật' AFTER Category
      `);
      console.log('   ✅ Đã tạo cột Category_new');
      
      // Copy dữ liệu
      await connection.query(`
        UPDATE ItemPosts 
        SET Category_new = CASE 
          WHEN Category = 'Đồ vật' THEN 'Đồ vật'
          WHEN Category = 'Địa điểm' THEN 'Địa điểm'
          ELSE 'Đồ vật'
        END
      `);
      console.log('   ✅ Đã copy dữ liệu sang Category_new');
      
      // Xóa cột cũ và đổi tên cột mới
      await connection.query(`
        ALTER TABLE ItemPosts DROP COLUMN Category
      `);
      console.log('   ✅ Đã xóa cột Category cũ');
      
      await connection.query(`
        ALTER TABLE ItemPosts CHANGE COLUMN Category_new Category ENUM('Đồ vật', 'Địa điểm') NOT NULL
      `);
      console.log('   ✅ Đã đổi tên Category_new thành Category');
    } else {
      console.log('   ⚠️  Cột Category_new đã tồn tại, bỏ qua bước này');
    }
    
    // Commit transaction
    await connection.commit();
    
    // Kiểm tra kết quả
    console.log('\n📊 Kiểm tra kết quả...');
    const [finalData] = await connection.query(`
      SELECT Category, COUNT(*) as count 
      FROM ItemPosts 
      GROUP BY Category
    `);
    
    console.log('📈 Dữ liệu sau khi cập nhật:');
    finalData.forEach(row => {
      console.log(`   - ${row.Category}: ${row.count} bài đăng`);
    });
    
    // Kiểm tra ENUM definition
    const [enumDef] = await connection.query(`
      SELECT COLUMN_TYPE 
      FROM information_schema.COLUMNS 
      WHERE TABLE_SCHEMA = DATABASE() 
      AND TABLE_NAME = 'ItemPosts' 
      AND COLUMN_NAME = 'Category'
    `);
    
    if (enumDef.length > 0) {
      console.log(`\n✅ ENUM definition: ${enumDef[0].COLUMN_TYPE}`);
    }
    
    console.log('\n✅ Cập nhật database thành công!');
    
  } catch (error) {
    if (connection) {
      await connection.rollback();
      console.error('❌ Đã rollback transaction do lỗi');
    }
    console.error('❌ Lỗi cập nhật database:', error);
    throw error;
  } finally {
    if (connection) {
      connection.release();
    }
    if (pool) {
      await pool.end();
    }
  }
}

// Chạy script
if (require.main === module) {
  updateCategoryEnum()
    .then(() => {
      console.log('\n✅ Hoàn thành!');
      process.exit(0);
    })
    .catch((error) => {
      console.error('\n❌ Lỗi:', error);
      process.exit(1);
    });
}

module.exports = { updateCategoryEnum };

