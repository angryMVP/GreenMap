const { getPool } = require('../config/database');
const bcrypt = require('bcrypt');

class User {
  constructor(data) {
    this.userid = data.UserID || data.userid;
    this.fullname = data.FullName || data.fullname;
    this.displayname = data.DisplayName || data.displayname;
    this.email = data.Email || data.email;
    this.phone = data.Phone || data.phone;
    this.passwordhash = data.PasswordHash || data.passwordhash;
    this.googleid = data.GoogleID || data.googleid;
    this.role = data.Role || data.role;
    this.status = data.Status || data.status;
    this.createdat = data.CreatedAt || data.createdat;
    this.lastlogin = data.LastLogin || data.lastlogin;
  }

  static async findByEmail(email) {
    const pool = await getPool();
    const [rows] = await pool.query('SELECT * FROM Users WHERE Email = ?', [email]);

    if (rows.length === 0) {
      return null;
    }

    return new User(rows[0]);
  }

  static async findByPhone(phone) {
    const pool = await getPool();
    const [rows] = await pool.query('SELECT * FROM Users WHERE Phone = ?', [phone]);

    if (rows.length === 0) {
      return null;
    }

    return new User(rows[0]);
  }

  static async findByEmailOrPhone(emailOrPhone) {
    const pool = await getPool();
    // Try to find by email first
    let [rows] = await pool.query('SELECT * FROM Users WHERE Email = ?', [emailOrPhone]);
    
    // If not found and it looks like a phone number (no @), try phone
    if (rows.length === 0 && !emailOrPhone.includes('@')) {
      [rows] = await pool.query('SELECT * FROM Users WHERE Phone = ?', [emailOrPhone]);
    }
    
    // Also check for the temporary email format used during registration (phone@greenmap.local)
    if (rows.length === 0 && emailOrPhone.includes('@greenmap.local')) {
      const phone = emailOrPhone.replace('@greenmap.local', '');
      [rows] = await pool.query('SELECT * FROM Users WHERE Phone = ?', [phone]);
    }

    if (rows.length === 0) {
      return null;
    }

    return new User(rows[0]);
  }

  static async findByGoogleId(googleId) {
    const pool = await getPool();
    const [rows] = await pool.query('SELECT * FROM Users WHERE GoogleID = ?', [googleId]);

    if (rows.length === 0) {
      return null;
    }

    return new User(rows[0]);
  }

  static async findById(userid) {
    try {
      const pool = await getPool();
      const [rows] = await pool.query('SELECT * FROM Users WHERE UserID = ?', [userid]);

      if (rows.length === 0) {
        return null;
      }

      return new User(rows[0]);
    } catch (error) {
      // If connection error, reset pool and rethrow
      if (error.code === 'ECONNREFUSED' || error.code === 'ETIMEDOUT') {
        const { getPool } = require('../config/database');
        // Force reconnect on next call
        throw error;
      }
      throw error;
    }
  }

  static async emailExists(email) {
    const pool = await getPool();
    const [rows] = await pool.query('SELECT COUNT(*) as count FROM Users WHERE Email = ?', [email]);

    return rows[0].count > 0;
  }

  static async create(userData) {
    const pool = await getPool();
    
    // For Google OAuth users without password, generate a random password hash
    // (they will never use this password, but database requires it)
    let hashedPassword;
    if (userData.password) {
      hashedPassword = await bcrypt.hash(userData.password, 10);
    } else if (userData.googleid) {
      // Generate a random password for Google users (they won't use it)
      const randomPassword = require('crypto').randomBytes(32).toString('hex');
      hashedPassword = await bcrypt.hash(randomPassword, 10);
    } else {
      throw new Error('Password is required for non-Google users');
    }

    // Build query dynamically based on provided fields
    let query = 'INSERT INTO Users (FullName, DisplayName, Email, Phone, PasswordHash, Role, Status, CreatedAt';
    let placeholders = '?, ?, ?, ?, ?, ?, ?, ?';
    let values = [
      userData.fullname,
      userData.displayname,
      userData.email,
      userData.phone || null,
      hashedPassword,
      userData.role || 'User',
      userData.status || 'Active',
      userData.createdat || new Date()
    ];
    
    if (userData.googleid) {
      query += ', GoogleID';
      placeholders += ', ?';
      values.push(userData.googleid);
    }
    
    query += `) VALUES (${placeholders})`;

    const [result] = await pool.query(query, values);
    
    // Get the inserted user
    const [rows] = await pool.query('SELECT * FROM Users WHERE UserID = ?', [result.insertId]);

    return new User(rows[0]);
  }

  static async createOrUpdateGoogleUser(profile) {
    const pool = await getPool();
    
    // Check if user exists by Google ID
    let user = await this.findByGoogleId(profile.id);
    
    if (user) {
      // Update last login
      await user.updateLastLogin();
      return user;
    }
    
    // Check if user exists by email
    user = await this.findByEmail(profile.emails[0].value);
    
    if (user) {
      // Link Google ID to existing account
      await pool.query('UPDATE Users SET GoogleID = ? WHERE UserID = ?', [profile.id, user.userid]);
      
      user.googleid = profile.id;
      await user.updateLastLogin();
      return user;
    }
    
    // Create new user
    return await this.create({
      fullname: profile.displayName || profile.name?.givenName || 'User',
      displayname: profile.displayName || profile.name?.givenName || 'User',
      email: profile.emails[0].value,
      phone: null,
      googleid: profile.id,
      role: 'User',
      status: 'Active',
      createdat: new Date(),
    });
  }

  async updateLastLogin() {
    const pool = await getPool();
    await pool.query('UPDATE Users SET LastLogin = ? WHERE UserID = ?', [new Date(), this.userid]);

    this.lastlogin = new Date();
  }

  async verifyPassword(password) {
    return await bcrypt.compare(password, this.passwordhash);
  }

  static async updatePassword(userId, newPasswordHash) {
    try {
      const pool = await getPool();
      await pool.query(
        'UPDATE Users SET PasswordHash = ? WHERE UserID = ?',
        [newPasswordHash, userId]
      );
      return true;
    } catch (error) {
      console.error('User.updatePassword error:', error);
      throw error;
    }
  }

  toJSON() {
    return {
      userid: this.userid,
      fullname: this.fullname,
      displayname: this.displayname,
      email: this.email,
      phone: this.phone,
      role: this.role,
      status: this.status,
      createdat: this.createdat,
      lastlogin: this.lastlogin,
      googleid: this.googleid,
    };
  }
}

module.exports = User;
