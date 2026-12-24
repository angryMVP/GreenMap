/**
 * Script để cập nhật cột Condition từ ENUM sang VARCHAR
 * Để hỗ trợ cả "Tình trạng" (Đồ vật) và "Thời gian" (Địa điểm)
 * Chạy script này: node scripts/update_condition_column.js
 */

const { getPool } = require('../config/database');

async function updateConditionColumn() {
  let pool;
  let connection;
  
  try {
    console.log('🔄 Bắt đầu cập nhật cột Condition...');
    
    pool = await getPool();
    connection = await pool.getConnection();
    
    // Bắt đầu transaction
    await connection.beginTransaction();
    
    console.log('📊 Kiểm tra cấu trúc hiện tại...');
    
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
    
    // Kiểm tra cấu trúc cột Condition
    const [columns] = await connection.query(`
      SELECT 
        COLUMN_NAME,
        COLUMN_TYPE,
        IS_NULLABLE,
        COLUMN_DEFAULT
      FROM information_schema.COLUMNS
      WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'ItemPosts'
      AND (COLUMN_NAME = 'Condition' OR COLUMN_NAME = 'ItemCondition' OR COLUMN_NAME = 'Condition_new')
    `);
    
    // Kiểm tra xem có Condition_new không (từ lần chạy trước)
    const conditionNewColumn = columns.find(col => col.COLUMN_NAME === 'Condition_new');
    if (conditionNewColumn) {
      console.log('⚠️  Tìm thấy cột Condition_new (từ lần chạy trước). Đang đổi tên...');
      await connection.query(`
        ALTER TABLE ItemPosts 
        CHANGE COLUMN Condition_new \`Condition\` VARCHAR(255) NOT NULL
      `);
      console.log('✅ Đã đổi tên Condition_new thành Condition');
      await connection.commit();
      return;
    }
    
    if (columns.length === 0) {
      console.log('⚠️  Không tìm thấy cột Condition, ItemCondition hoặc Condition_new.');
      console.log('📋 Kiểm tra tất cả các cột trong bảng ItemPosts...');
      const [allColumns] = await connection.query(`
        SELECT COLUMN_NAME, COLUMN_TYPE
        FROM information_schema.COLUMNS
        WHERE TABLE_SCHEMA = DATABASE()
        AND TABLE_NAME = 'ItemPosts'
        ORDER BY ORDINAL_POSITION
      `);
      allColumns.forEach(col => {
        console.log(`   - ${col.COLUMN_NAME}: ${col.COLUMN_TYPE}`);
      });
      return;
    }
    
    const columnName = columns[0].COLUMN_NAME;
    const columnType = columns[0].COLUMN_TYPE;
    
    console.log(`📋 Tìm thấy cột: ${columnName}, kiểu: ${columnType}`);
    
    // Kiểm tra xem đã là VARCHAR chưa
    if (columnType.includes('varchar') || columnType.includes('text')) {
      console.log('✅ Cột Condition đã là VARCHAR/TEXT, không cần cập nhật.');
      await connection.commit();
      return;
    }
    
    // Kiểm tra dữ liệu hiện tại
    const [currentData] = await connection.query(`
      SELECT \`${columnName}\`, COUNT(*) as count 
      FROM ItemPosts 
      GROUP BY \`${columnName}\`
    `);
    
    console.log('📈 Dữ liệu hiện tại:');
    currentData.forEach(row => {
      console.log(`   - ${row[columnName]}: ${row.count} bài đăng`);
    });
    
    // Bước 1: Tạo cột mới
    console.log('\n🔄 Bước 1: Tạo cột Condition_new...');
    
    // Kiểm tra xem cột Condition_new đã tồn tại chưa
    const [newColumnCheck] = await connection.query(`
      SELECT COLUMN_NAME 
      FROM information_schema.COLUMNS 
      WHERE TABLE_SCHEMA = DATABASE() 
      AND TABLE_NAME = 'ItemPosts' 
      AND COLUMN_NAME = 'Condition_new'
    `);
    
    if (newColumnCheck.length === 0) {
      await connection.query(`
        ALTER TABLE ItemPosts 
        ADD COLUMN Condition_new VARCHAR(255) NULL AFTER Category
      `);
      console.log('   ✅ Đã tạo cột Condition_new');
    } else {
      console.log('   ⚠️  Cột Condition_new đã tồn tại, bỏ qua bước này');
    }
    
    // Bước 2: Copy dữ liệu
    console.log('\n🔄 Bước 2: Copy dữ liệu từ cột cũ sang cột mới...');
    
    const [updateResult] = await connection.query(`
      UPDATE ItemPosts 
      SET Condition_new = \`${columnName}\`
    `);
    console.log(`   ✅ Đã copy ${updateResult.affectedRows} dòng dữ liệu`);
    
    // Bước 3: Xóa cột cũ
    console.log('\n🔄 Bước 3: Xóa cột Condition cũ...');
    await connection.query(`
      ALTER TABLE ItemPosts DROP COLUMN \`${columnName}\`
    `);
    console.log('   ✅ Đã xóa cột Condition cũ');
    
    // Bước 4: Đổi tên cột mới
    console.log('\n🔄 Bước 4: Đổi tên Condition_new thành Condition...');
    await connection.query(`
      ALTER TABLE ItemPosts 
      CHANGE COLUMN Condition_new \`Condition\` VARCHAR(255) NOT NULL
    `);
    console.log('   ✅ Đã đổi tên cột');
    
    // Commit transaction
    await connection.commit();
    
    // Kiểm tra kết quả
    console.log('\n📊 Kiểm tra kết quả...');
    const [finalColumns] = await connection.query(`
      SELECT 
        COLUMN_NAME,
        COLUMN_TYPE,
        IS_NULLABLE
      FROM information_schema.COLUMNS
      WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'ItemPosts'
      AND COLUMN_NAME = 'Condition'
    `);
    
    if (finalColumns.length > 0) {
      console.log(`✅ Cột Condition mới: ${finalColumns[0].COLUMN_TYPE}`);
    }
    
    // Kiểm tra dữ liệu
    const [finalData] = await connection.query(`
      SELECT \`Condition\`, COUNT(*) as count 
      FROM ItemPosts 
      GROUP BY \`Condition\`
    `);
    
    console.log('📈 Dữ liệu sau khi cập nhật:');
    finalData.forEach(row => {
      console.log(`   - ${row.Condition}: ${row.count} bài đăng`);
    });
    
    console.log('\n✅ Cập nhật cột Condition thành công!');
    console.log('📝 Bây giờ cột Condition có thể lưu:');
    console.log('   - Tình trạng: Mới, Đang sử dụng, Đã qua sử dụng, Hỏng, Khác');
    console.log('   - Thời gian: Cả ngày, Từ HH:MM đến HH:MM');
    
  } catch (error) {
    if (connection) {
      await connection.rollback();
      console.error('❌ Đã rollback transaction do lỗi');
    }
    console.error('❌ Lỗi cập nhật cột Condition:', error);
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
  updateConditionColumn()
    .then(() => {
      console.log('\n✅ Hoàn thành!');
      process.exit(0);
    })
    .catch((error) => {
      console.error('\n❌ Lỗi:', error);
      process.exit(1);
    });
}

module.exports = { updateConditionColumn };

