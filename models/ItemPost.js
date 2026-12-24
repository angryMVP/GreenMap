const { getPool } = require('../config/database');

class ItemPost {
  constructor(data) {
    this.postid = data.PostID || data.postid;
    this.userid = data.UserID || data.userid;
    this.title = data.Title || data.title;
    this.category = data.Category || data.category;
    this.condition = data.ItemCondition || data.Condition || data.condition;
    this.address = data.Address || data.address;
    this.latitude = data.Latitude || data.latitude;
    this.longitude = data.Longitude || data.longitude;
    this.contactemail = data.ContactEmail || data.contactemail;
    this.contactphone = data.ContactPhone || data.contactphone;
    this.description = data.Description || data.description;
    this.approvalstatus = data.ApprovalStatus || data.approvalstatus || 'Chờ duyệt';
    this.reviewerid = data.ReviewerID || data.reviewerid;
    this.reviewedat = data.ReviewedAt || data.reviewedat;
    this.rejectionreason = data.RejectionReason || data.rejectionreason;
    this.status = data.Status || data.status || 'Active';
    this.createdat = data.CreatedAt || data.createdat;
    this.updatedat = data.UpdatedAt || data.updatedat;
    
    // Author info từ JOIN query
    this.authorname = data.AuthorName || data.authorname || data.authorName;
    this.authoremail = data.AuthorEmail || data.authoremail || data.authorEmail;
  }

  static async findById(postId) {
    try {
      const pool = await getPool();
      const [rows] = await pool.query(
        'SELECT * FROM ItemPosts WHERE PostID = ?',
        [postId]
      );

      if (rows.length === 0) {
        return null;
      }

      return new ItemPost(rows[0]);
    } catch (error) {
      console.error('ItemPost.findById error:', error);
      throw error;
    }
  }

  static async findByUserId(userId, options = {}) {
    try {
      const pool = await getPool();
      let query = 'SELECT * FROM ItemPosts WHERE UserID = ?';
      const params = [userId];

      if (options.approvalStatus) {
        query += ' AND ApprovalStatus = ?';
        params.push(options.approvalStatus);
      }

      if (options.status) {
        query += ' AND Status = ?';
        params.push(options.status);
      }

      query += ' ORDER BY CreatedAt DESC';

      if (options.limit) {
        query += ' LIMIT ?';
        params.push(options.limit);
      }

      const [rows] = await pool.query(query, params);
      return rows.map(row => new ItemPost(row));
    } catch (error) {
      console.error('ItemPost.findByUserId error:', error);
      throw error;
    }
  }

  static async findApproved(options = {}) {
    try {
      const pool = await getPool();
      let query = `
        SELECT p.*, 
               u.FullName as AuthorName,
               u.Email as AuthorEmail,
               (SELECT ImageURL FROM PostImages WHERE PostID = p.PostID AND IsPrimary = 1 LIMIT 1) as PrimaryImage
        FROM ItemPosts p
        JOIN Users u ON p.UserID = u.UserID
        WHERE p.ApprovalStatus = 'Đã duyệt' AND p.Status = 'Active'
      `;
      const params = [];

      if (options.category) {
        query += ' AND p.Category = ?';
        params.push(options.category);
      }

      if (options.lat && options.lng && options.radius) {
        // Find posts within radius (in km)
        query = `
          SELECT p.*, 
                 u.FullName as AuthorName,
                 u.Email as AuthorEmail,
                 (SELECT ImageURL FROM PostImages WHERE PostID = p.PostID AND IsPrimary = 1 LIMIT 1) as PrimaryImage,
                 (6371 * acos(
                   cos(radians(?)) * cos(radians(p.Latitude)) *
                   cos(radians(p.Longitude) - radians(?)) +
                   sin(radians(?)) * sin(radians(p.Latitude))
                 )) as distance
          FROM ItemPosts p
          JOIN Users u ON p.UserID = u.UserID
          WHERE p.ApprovalStatus = 'Đã duyệt' 
            AND p.Status = 'Active'
            AND (
              6371 * acos(
                cos(radians(?)) * cos(radians(p.Latitude)) *
                cos(radians(p.Longitude) - radians(?)) +
                sin(radians(?)) * sin(radians(p.Latitude))
              )
            ) <= ?
        `;
        params.unshift(options.lat, options.lng, options.lat, options.lat, options.lng, options.lat, options.radius);
        query += ' ORDER BY distance ASC';
      } else {
        query += ' ORDER BY p.CreatedAt DESC';
      }

      if (options.limit) {
        query += ' LIMIT ?';
        params.push(options.limit);
      }

      const [rows] = await pool.query(query, params);
      return rows;
    } catch (error) {
      console.error('ItemPost.findApproved error:', error);
      throw error;
    }
  }

  static async findPendingForReview(reviewerId = null) {
    try {
      const pool = await getPool();
      let query = `
        SELECT p.*, 
               u.FullName as AuthorName,
               u.Email as AuthorEmail,
               r.RequestID,
               r.Status as RequestStatus,
               r.Priority,
               r.RequestedAt
        FROM ItemPosts p
        JOIN Users u ON p.UserID = u.UserID
        LEFT JOIN PostApprovalRequests r ON p.PostID = r.PostID
        WHERE p.ApprovalStatus = 'Chờ duyệt'
      `;
      const params = [];

      if (reviewerId) {
        query += ' AND (r.AssignedTo = ? OR r.AssignedTo IS NULL)';
        params.push(reviewerId);
      }

      query += ' ORDER BY p.CreatedAt DESC';

      const [rows] = await pool.query(query, params);
      return rows.map(row => ({
        ...new ItemPost(row),
        authorName: row.AuthorName,
        authorEmail: row.AuthorEmail,
        requestId: row.RequestID,
        requestStatus: row.RequestStatus,
        priority: row.Priority,
        requestedAt: row.RequestedAt
      }));
    } catch (error) {
      console.error('ItemPost.findPendingForReview error:', error);
      throw error;
    }
  }

  static async create(postData) {
    try {
      const pool = await getPool();
      
      // Log data being inserted for debugging
      console.log('ItemPost.create - Data:', {
        userid: postData.userid,
        title: postData.title,
        category: postData.category,
        condition: postData.condition,
        address: postData.address,
        latitude: postData.latitude,
        longitude: postData.longitude
      });
      
      const [result] = await pool.query(
        `INSERT INTO ItemPosts (
          UserID, Title, Category, ItemCondition, Address, 
          Latitude, Longitude, ContactEmail, ContactPhone, 
          Description, ApprovalStatus, Status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          postData.userid,
          postData.title,
          postData.category,
          postData.condition,
          postData.address,
          postData.latitude,
          postData.longitude,
          postData.contactemail || null,
          postData.contactphone || null,
          postData.description || null,
          'Chờ duyệt', // Mặc định là chờ duyệt
          'Active'
        ]
      );

      console.log('ItemPost.create - Insert result:', result.insertId);

      // Get the created post
      const post = await this.findById(result.insertId);
      
      if (!post) {
        throw new Error('Failed to retrieve created post');
      }
      
      // Trigger sẽ tự động tạo PostApprovalRequest
      // Nhưng để đảm bảo, ta cũng có thể tạo thủ công nếu trigger không hoạt động
      
      return post;
    } catch (error) {
      console.error('ItemPost.create error:', error);
      console.error('Error details:', {
        message: error.message,
        code: error.code,
        errno: error.errno,
        sqlState: error.sqlState,
        sqlMessage: error.sqlMessage,
        sql: error.sql
      });
      throw error;
    }
  }

  async update(updateData) {
    try {
      const pool = await getPool();
      const updateFields = [];
      const values = [];

      if (updateData.title !== undefined) {
        updateFields.push('Title = ?');
        values.push(updateData.title);
      }
      if (updateData.category !== undefined) {
        updateFields.push('Category = ?');
        values.push(updateData.category);
      }
      if (updateData.condition !== undefined) {
        updateFields.push('ItemCondition = ?');
        values.push(updateData.condition);
      }
      if (updateData.address !== undefined) {
        updateFields.push('Address = ?');
        values.push(updateData.address);
      }
      if (updateData.latitude !== undefined) {
        updateFields.push('Latitude = ?');
        values.push(updateData.latitude);
      }
      if (updateData.longitude !== undefined) {
        updateFields.push('Longitude = ?');
        values.push(updateData.longitude);
      }
      if (updateData.contactemail !== undefined) {
        updateFields.push('ContactEmail = ?');
        values.push(updateData.contactemail);
      }
      if (updateData.contactphone !== undefined) {
        updateFields.push('ContactPhone = ?');
        values.push(updateData.contactphone);
      }
      if (updateData.description !== undefined) {
        updateFields.push('Description = ?');
        values.push(updateData.description);
      }
      if (updateData.approvalstatus !== undefined) {
        updateFields.push('ApprovalStatus = ?');
        values.push(updateData.approvalstatus);
      }
      if (updateData.status !== undefined) {
        updateFields.push('Status = ?');
        values.push(updateData.status);
      }

      if (updateFields.length > 0) {
        values.push(this.postid);
        await pool.query(
          `UPDATE ItemPosts SET ${updateFields.join(', ')} WHERE PostID = ?`,
          values
        );
        
        // Reload the post
        const updated = await ItemPost.findById(this.postid);
        Object.assign(this, updated);
      }

      return this;
    } catch (error) {
      console.error('ItemPost.update error:', error);
      throw error;
    }
  }

  async approve(reviewerId, notes = null) {
    try {
      const pool = await getPool();
      
      await pool.query(
        `UPDATE ItemPosts 
         SET ApprovalStatus = 'Đã duyệt',
             ReviewerID = ?,
             ReviewedAt = NOW()
         WHERE PostID = ?`,
        [reviewerId, this.postid]
      );

      // Update approval request
      await pool.query(
        `UPDATE PostApprovalRequests 
         SET Status = 'Approved',
             AssignedTo = ?,
             ReviewedAt = NOW(),
             Notes = ?
         WHERE PostID = ?`,
        [reviewerId, notes, this.postid]
      );

      return await ItemPost.findById(this.postid);
    } catch (error) {
      console.error('ItemPost.approve error:', error);
      throw error;
    }
  }

  async reject(reviewerId, rejectionReason) {
    try {
      const pool = await getPool();
      
      await pool.query(
        `UPDATE ItemPosts 
         SET ApprovalStatus = 'Từ chối',
             ReviewerID = ?,
             ReviewedAt = NOW(),
             RejectionReason = ?
         WHERE PostID = ?`,
        [reviewerId, rejectionReason, this.postid]
      );

      // Update approval request
      await pool.query(
        `UPDATE PostApprovalRequests 
         SET Status = 'Rejected',
             AssignedTo = ?,
             ReviewedAt = NOW(),
             Notes = ?
         WHERE PostID = ?`,
        [reviewerId, rejectionReason, this.postid]
      );

      return await ItemPost.findById(this.postid);
    } catch (error) {
      console.error('ItemPost.reject error:', error);
      throw error;
    }
  }

  toJSON() {
    return {
      postid: this.postid,
      userid: this.userid,
      title: this.title,
      category: this.category,
      condition: this.condition,
      address: this.address,
      latitude: this.latitude,
      longitude: this.longitude,
      contactemail: this.contactemail,
      contactphone: this.contactphone,
      description: this.description,
      approvalstatus: this.approvalstatus,
      reviewerid: this.reviewerid,
      reviewedat: this.reviewedat,
      rejectionreason: this.rejectionreason,
      status: this.status,
      createdat: this.createdat,
      updatedat: this.updatedat,
      authorname: this.authorname,
      authoremail: this.authoremail,
    };
  }
}

module.exports = ItemPost;

