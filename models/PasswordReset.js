const { getPool } = require('../config/database');
const bcrypt = require('bcrypt');

class PasswordReset {
  constructor(data) {
    this.resetid = data.ResetID || data.resetid;
    this.userid = data.UserID || data.userid;
    this.email = data.Email || data.email;
    this.otpcode = data.OTPCode || data.otpcode;
    this.otphash = data.OTPHash || data.otphash;
    this.expiresat = data.ExpiresAt || data.expiresat;
    this.used = data.Used || data.used || false;
    this.createdat = data.CreatedAt || data.createdat;
    this.usedat = data.UsedAt || data.usedat;
  }

  static async create(userId, email, otpCode, expiresAt) {
    try {
      const pool = await getPool();
      // Hash OTP code để lưu vào database
      const otpHash = await bcrypt.hash(otpCode, 10);
      
      const [result] = await pool.query(
        `INSERT INTO PasswordResets (UserID, Email, OTPCode, OTPHash, ExpiresAt) 
         VALUES (?, ?, ?, ?, ?)`,
        [userId, email, otpCode, otpHash, expiresAt]
      );
      
      return result.insertId;
    } catch (error) {
      console.error('PasswordReset.create error:', error);
      throw error;
    }
  }

  static async findByEmailAndCode(email, otpCode) {
    try {
      const pool = await getPool();
      const [rows] = await pool.query(
        `SELECT * FROM PasswordResets 
         WHERE Email = ? AND OTPCode = ? AND Used = FALSE AND ExpiresAt > NOW()
         ORDER BY CreatedAt DESC
         LIMIT 1`,
        [email, otpCode]
      );
      
      if (rows.length === 0) {
        return null;
      }
      
      const reset = new PasswordReset(rows[0]);
      // Verify OTP hash
      const isValid = await bcrypt.compare(otpCode, reset.otphash);
      if (!isValid) {
        return null;
      }
      
      return reset;
    } catch (error) {
      console.error('PasswordReset.findByEmailAndCode error:', error);
      throw error;
    }
  }

  static async markAsUsed(resetId) {
    try {
      const pool = await getPool();
      await pool.query(
        `UPDATE PasswordResets 
         SET Used = TRUE, UsedAt = NOW() 
         WHERE ResetID = ?`,
        [resetId]
      );
    } catch (error) {
      console.error('PasswordReset.markAsUsed error:', error);
      throw error;
    }
  }

  static async invalidateUserResets(userId) {
    try {
      const pool = await getPool();
      await pool.query(
        `UPDATE PasswordResets 
         SET Used = TRUE 
         WHERE UserID = ? AND Used = FALSE`,
        [userId]
      );
    } catch (error) {
      console.error('PasswordReset.invalidateUserResets error:', error);
      throw error;
    }
  }

  static async cleanupExpired() {
    try {
      const pool = await getPool();
      const [result] = await pool.query(
        `DELETE FROM PasswordResets 
         WHERE ExpiresAt < NOW() OR (Used = TRUE AND UsedAt < DATE_SUB(NOW(), INTERVAL 7 DAY))`
      );
      return result.affectedRows;
    } catch (error) {
      console.error('PasswordReset.cleanupExpired error:', error);
      throw error;
    }
  }

  toJSON() {
    return {
      resetid: this.resetid,
      userid: this.userid,
      email: this.email,
      expiresat: this.expiresat,
      used: this.used,
      createdat: this.createdat
    };
  }
}

module.exports = PasswordReset;

