// Script Node.js để sửa cột ImageURL từ VARCHAR(500) sang LONGTEXT
const { getPool } = require('./config/database');

async function fixImageURLColumn() {
  try {
    const pool = await getPool();
    
    console.log('🔧 Đang cập nhật cột ImageURL từ VARCHAR(500) sang LONGTEXT...');
    
    await pool.query(`
      ALTER TABLE PostImages 
      MODIFY COLUMN ImageURL LONGTEXT NOT NULL
    `);
    
    console.log('✅ Đã cập nhật cột ImageURL thành LONGTEXT!');
    
    // Kiểm tra lại
    const [columns] = await pool.query(`
      SELECT COLUMN_NAME, DATA_TYPE, CHARACTER_MAXIMUM_LENGTH
      FROM information_schema.COLUMNS
      WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'PostImages'
      AND COLUMN_NAME = 'ImageURL'
    `);
    
    if (columns.length > 0) {
      console.log('📋 Thông tin cột ImageURL sau khi cập nhật:');
      console.log(`   - Kiểu dữ liệu: ${columns[0].DATA_TYPE}`);
      console.log(`   - Độ dài tối đa: ${columns[0].CHARACTER_MAXIMUM_LENGTH || 'Không giới hạn'}`);
    }
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Lỗi khi cập nhật cột ImageURL:', error);
    process.exit(1);
  }
}

fixImageURLColumn();

