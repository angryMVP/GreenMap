const crypto = require('crypto');

function generateCaptchaCode(length = 5) {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let code = '';
  for (let i = 0; i < length; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}

function setNewCaptcha(session) {
  const code = generateCaptchaCode();
  session.captcha_code = code;
  return code;
}

function validateCaptcha(session, submittedCode) {
  const expectedCode = session.captcha_code;
  if (!expectedCode) {
    return false;
  }
  return submittedCode.trim().toUpperCase() === expectedCode.toUpperCase();
}

module.exports = {
  generateCaptchaCode,
  setNewCaptcha,
  validateCaptcha,
};

