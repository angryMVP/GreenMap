/**
 * Frontend Crypto Utility - Mã hóa dữ liệu trước khi gửi lên server
 * Sử dụng Web Crypto API (built-in browser)
 */

// Secret key - PHẢI KHỚP với backend
const ENCRYPTION_KEY = 'wiqs-jqea-sjty-uxct-greenmap-2025-secret-key-32bytes!';

/**
 * Chuyển string thành ArrayBuffer
 */
function str2ab(str) {
  const encoder = new TextEncoder();
  return encoder.encode(str);
}

/**
 * Chuyển ArrayBuffer thành hex string
 */
function ab2hex(buffer) {
  return Array.from(new Uint8Array(buffer))
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');
}

/**
 * Chuyển hex string thành ArrayBuffer
 */
function hex2ab(hex) {
  const bytes = [];
  for (let i = 0; i < hex.length; i += 2) {
    bytes.push(parseInt(hex.substr(i, 2), 16));
  }
  return new Uint8Array(bytes);
}

/**
 * Tạo key từ password/passphrase sử dụng PBKDF2
 */
async function deriveKey(password, salt = 'salt') {
  const encoder = new TextEncoder();
  const keyMaterial = await window.crypto.subtle.importKey(
    'raw',
    encoder.encode(password),
    'PBKDF2',
    false,
    ['deriveKey']
  );
  
  return window.crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: encoder.encode(salt),
      iterations: 16384, // Khớp với backend
      hash: 'SHA-256'
    },
    keyMaterial,
    { name: 'AES-CBC', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

/**
 * Mã hóa văn bản sử dụng AES-256-CBC
 * @param {string} text - Văn bản cần mã hóa
 * @returns {Promise<string>} - Văn bản đã mã hóa (format: iv:encryptedData)
 */
async function encryptText(text) {
  if (!text) return '';
  
  try {
    // Tạo IV ngẫu nhiên (16 bytes)
    const iv = window.crypto.getRandomValues(new Uint8Array(16));
    
    // Derive key từ ENCRYPTION_KEY
    const key = await deriveKey(ENCRYPTION_KEY);
    
    // Mã hóa
    const encrypted = await window.crypto.subtle.encrypt(
      {
        name: 'AES-CBC',
        iv: iv
      },
      key,
      str2ab(text)
    );
    
    // Trả về format: iv:encryptedData (cả 2 đều là hex)
    const ivHex = ab2hex(iv);
    const encryptedHex = ab2hex(encrypted);
    
    return ivHex + ':' + encryptedHex;
  } catch (error) {
    console.error('❌ Encryption error:', error);
    throw new Error('Không thể mã hóa dữ liệu');
  }
}

/**
 * Hash văn bản sử dụng SHA-256
 * @param {string} text - Văn bản cần hash
 * @returns {Promise<string>} - Hash hex string
 */
async function hashText(text) {
  const buffer = await window.crypto.subtle.digest('SHA-256', str2ab(text));
  return ab2hex(buffer);
}

// Export cho global scope
window.CryptoUtil = {
  encrypt: encryptText,
  hash: hashText
};

console.log('🔐 Crypto utility loaded');

