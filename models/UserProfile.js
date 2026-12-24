const { getPool } = require('../config/database');

class UserProfile {
  constructor(data) {
    this.profileid = data.ProfileID || data.profileid;
    this.userid = data.UserID || data.userid;
    this.gender = data.Gender || data.gender;
    this.dateofbirth = data.DateOfBirth || data.dateofbirth;
    this.address = data.Address || data.address;
    this.avatarurl = data.AvatarURL || data.avatarurl;
    this.reputationscore = data.ReputationScore || data.reputationscore || 0;
    this.languagepreference = data.LanguagePreference || data.languagepreference;
    this.bio = data.Bio || data.bio;
    this.createdat = data.CreatedAt || data.createdat;
    // Default location fields
    this.defaultlatitude = data.DefaultLatitude || data.defaultlatitude;
    this.defaultlongitude = data.DefaultLongitude || data.defaultlongitude;
    this.haspostedbefore = data.HasPostedBefore || data.haspostedbefore || 0;
    this.firstpostdate = data.FirstPostDate || data.firstpostdate;
  }

  static async findByUserId(userId) {
    try {
      const pool = await getPool();
      const [rows] = await pool.query(
        'SELECT * FROM UserProfiles WHERE UserID = ?',
        [userId]
      );

      if (rows.length === 0) {
        return null;
      }

      return new UserProfile(rows[0]);
    } catch (error) {
      console.error('UserProfile.findByUserId error:', error);
      throw error;
    }
  }

  static async createOrUpdate(userId, profileData) {
    const pool = await getPool();
    
    // Check if profile exists
    let profile = await this.findByUserId(userId);
    
    if (profile) {
      // Update existing profile
      const updateFields = [];
      const values = [];
      
      if (profileData.gender !== undefined) {
        updateFields.push('Gender = ?');
        values.push(profileData.gender || null);
      }
      if (profileData.dateofbirth !== undefined) {
        updateFields.push('DateOfBirth = ?');
        values.push(profileData.dateofbirth || null);
      }
      if (profileData.address !== undefined) {
        updateFields.push('Address = ?');
        values.push(profileData.address || null);
      }
      if (profileData.avatarurl !== undefined) {
        updateFields.push('AvatarURL = ?');
        values.push(profileData.avatarurl || null);
      }
      if (profileData.languagepreference !== undefined) {
        updateFields.push('LanguagePreference = ?');
        values.push(profileData.languagepreference || null);
      }
      if (profileData.bio !== undefined) {
        updateFields.push('Bio = ?');
        values.push(profileData.bio || null);
      }
      if (profileData.defaultlatitude !== undefined) {
        updateFields.push('DefaultLatitude = ?');
        values.push(profileData.defaultlatitude || null);
      }
      if (profileData.defaultlongitude !== undefined) {
        updateFields.push('DefaultLongitude = ?');
        values.push(profileData.defaultlongitude || null);
      }
      if (profileData.haspostedbefore !== undefined) {
        updateFields.push('HasPostedBefore = ?');
        values.push(profileData.haspostedbefore ? 1 : 0);
      }
      if (profileData.firstpostdate !== undefined) {
        updateFields.push('FirstPostDate = ?');
        values.push(profileData.firstpostdate || null);
      }
      
      if (updateFields.length > 0) {
        values.push(userId);
        await pool.query(
          `UPDATE UserProfiles SET ${updateFields.join(', ')} WHERE UserID = ?`,
          values
        );
      }
      
      // Return updated profile
      return await this.findByUserId(userId);
    } else {
      // Create new profile
      const fields = ['UserID'];
      const placeholders = ['?'];
      const values = [userId];
      
      if (profileData.gender !== undefined) {
        fields.push('Gender');
        placeholders.push('?');
        values.push(profileData.gender || null);
      }
      if (profileData.dateofbirth !== undefined) {
        fields.push('DateOfBirth');
        placeholders.push('?');
        values.push(profileData.dateofbirth || null);
      }
      if (profileData.address !== undefined) {
        fields.push('Address');
        placeholders.push('?');
        values.push(profileData.address || null);
      }
      if (profileData.avatarurl !== undefined) {
        fields.push('AvatarURL');
        placeholders.push('?');
        values.push(profileData.avatarurl || null);
      }
      if (profileData.languagepreference !== undefined) {
        fields.push('LanguagePreference');
        placeholders.push('?');
        values.push(profileData.languagepreference || null);
      }
      if (profileData.bio !== undefined) {
        fields.push('Bio');
        placeholders.push('?');
        values.push(profileData.bio || null);
      }
      if (profileData.defaultlatitude !== undefined) {
        fields.push('DefaultLatitude');
        placeholders.push('?');
        values.push(profileData.defaultlatitude || null);
      }
      if (profileData.defaultlongitude !== undefined) {
        fields.push('DefaultLongitude');
        placeholders.push('?');
        values.push(profileData.defaultlongitude || null);
      }
      if (profileData.haspostedbefore !== undefined) {
        fields.push('HasPostedBefore');
        placeholders.push('?');
        values.push(profileData.haspostedbefore ? 1 : 0);
      }
      if (profileData.firstpostdate !== undefined) {
        fields.push('FirstPostDate');
        placeholders.push('?');
        values.push(profileData.firstpostdate || null);
      }
      
      const [result] = await pool.query(
        `INSERT INTO UserProfiles (${fields.join(', ')}) VALUES (${placeholders.join(', ')})`,
        values
      );
      
      // Return created profile
      const [rows] = await pool.query(
        'SELECT * FROM UserProfiles WHERE ProfileID = ?',
        [result.insertId]
      );
      
      return new UserProfile(rows[0]);
    }
  }

  toJSON() {
    return {
      profileid: this.profileid,
      userid: this.userid,
      gender: this.gender,
      dateofbirth: this.dateofbirth,
      address: this.address,
      avatarurl: this.avatarurl,
      reputationscore: this.reputationscore,
      languagepreference: this.languagepreference,
      bio: this.bio,
      createdat: this.createdat,
      defaultlatitude: this.defaultlatitude,
      defaultlongitude: this.defaultlongitude,
      haspostedbefore: this.haspostedbefore,
      firstpostdate: this.firstpostdate,
    };
  }
}

module.exports = UserProfile;

