/**
 * Crypto Utility - Mã hóa/giải mã dữ liệu nhạy cảm trên đường truyền
 * Sử dụng AES-256-CBC để bảo vệ dữ liệu
 */

const crypto = require('crypto');

// Secret key và IV - NÊN lưu trong biến môi trường
const ENCRYPTION_KEY = process.env.ENCRYPTION_KEY || 'wiqs-jqea-sjty-uxct-greenmap-2025-secret-key-32bytes!'; // 32 bytes
const IV_LENGTH = 16; // AES block size

/**
 * Mã hóa văn bản sử dụng AES-256-CBC
 * @param {string} text - Văn bản cần mã hóa
 * @returns {string} - Văn bản đã mã hóa (format: iv:encryptedData)
 */
function encrypt(text) {
  if (!text) return '';
  
  try {
    // Tạo IV ngẫu nhiên
    const iv = crypto.randomBytes(IV_LENGTH);
    
    // Đảm bảo key có đúng 32 bytes - dùng PBKDF2 để khớp với frontend
    const key = crypto.pbkdf2Sync(ENCRYPTION_KEY, 'salt', 16384, 32, 'sha256');
    
    // Tạo cipher
    const cipher = crypto.createCipheriv('aes-256-cbc', key, iv);
    
    // Mã hóa
    let encrypted = cipher.update(text, 'utf8', 'hex');
    encrypted += cipher.final('hex');
    
    // Trả về format: iv:encryptedData
    return iv.toString('hex') + ':' + encrypted;
  } catch (error) {
    console.error('Encryption error:', error);
    throw new Error('Không thể mã hóa dữ liệu');
  }
}

/**
 * Giải mã văn bản đã mã hóa bằng AES-256-CBC
 * @param {string} encryptedText - Văn bản đã mã hóa (format: iv:encryptedData)
 * @returns {string} - Văn bản gốc
 */
function decrypt(encryptedText) {
  if (!encryptedText) return '';
  
  try {
    // Tách IV và encrypted data
    const parts = encryptedText.split(':');
    if (parts.length !== 2) {
      throw new Error('Invalid encrypted text format');
    }
    
    const iv = Buffer.from(parts[0], 'hex');
    const encryptedData = parts[1];
    
    // Đảm bảo key có đúng 32 bytes - dùng PBKDF2 để khớp với frontend
    const key = crypto.pbkdf2Sync(ENCRYPTION_KEY, 'salt', 16384, 32, 'sha256');
    
    // Tạo decipher
    const decipher = crypto.createDecipheriv('aes-256-cbc', key, iv);
    
    // Giải mã
    let decrypted = decipher.update(encryptedData, 'hex', 'utf8');
    decrypted += decipher.final('utf8');
    
    return decrypted;
  } catch (error) {
    console.error('Decryption error:', error);
    throw new Error('Không thể giải mã dữ liệu');
  }
}

/**
 * Hash một chuỗi sử dụng SHA-256
 * @param {string} text - Văn bản cần hash
 * @returns {string} - Hash hex string
 */
function hash(text) {
  return crypto.createHash('sha256').update(text).digest('hex');
}

/**
 * Tạo random token
 * @param {number} length - Độ dài token (bytes)
 * @returns {string} - Random token (hex)
 */
function generateToken(length = 32) {
  return crypto.randomBytes(length).toString('hex');
}

module.exports = {
  encrypt,
  decrypt,
  hash,
  generateToken
};

