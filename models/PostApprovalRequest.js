const { getPool } = require('../config/database');

class PostApprovalRequest {
  constructor(data) {
    this.requestid = data.RequestID || data.requestid;
    this.postid = data.PostID || data.postid;
    this.requestedby = data.RequestedBy || data.requestedby;
    this.assignedto = data.AssignedTo || data.assignedto;
    this.status = data.Status || data.status || 'Pending';
    this.priority = data.Priority || data.priority || 'Normal';
    this.requestedat = data.RequestedAt || data.requestedat;
    this.assignedat = data.AssignedAt || data.assignedat;
    this.reviewedat = data.ReviewedAt || data.reviewedat;
    this.notes = data.Notes || data.notes;
  }

  static async findByPostId(postId) {
    try {
      const pool = await getPool();
      const [rows] = await pool.query(
        'SELECT * FROM PostApprovalRequests WHERE PostID = ?',
        [postId]
      );

      if (rows.length === 0) {
        return null;
      }

      return new PostApprovalRequest(rows[0]);
    } catch (error) {
      console.error('PostApprovalRequest.findByPostId error:', error);
      throw error;
    }
  }

  static async findPending(assignedTo = null) {
    try {
      const pool = await getPool();
      let query = `
        SELECT r.*, 
               p.Title as PostTitle,
               p.Category,
               u.FullName as AuthorName
        FROM PostApprovalRequests r
        JOIN ItemPosts p ON r.PostID = p.PostID
        JOIN Users u ON r.RequestedBy = u.UserID
        WHERE r.Status = 'Pending'
      `;
      const params = [];

      if (assignedTo) {
        query += ' AND (r.AssignedTo = ? OR r.AssignedTo IS NULL)';
        params.push(assignedTo);
      }

      query += ' ORDER BY r.RequestedAt ASC';

      const [rows] = await pool.query(query, params);
      return rows.map(row => ({
        ...new PostApprovalRequest(row),
        postTitle: row.PostTitle,
        category: row.Category,
        authorName: row.AuthorName
      }));
    } catch (error) {
      console.error('PostApprovalRequest.findPending error:', error);
      throw error;
    }
  }

  static async create(requestData) {
    try {
      const pool = await getPool();
      
      const [result] = await pool.query(
        `INSERT INTO PostApprovalRequests 
         (PostID, RequestedBy, Status, Priority) 
         VALUES (?, ?, ?, ?)`,
        [
          requestData.postid,
          requestData.requestedby,
          'Pending',
          requestData.priority || 'Normal'
        ]
      );

      const [rows] = await pool.query(
        'SELECT * FROM PostApprovalRequests WHERE RequestID = ?',
        [result.insertId]
      );

      return new PostApprovalRequest(rows[0]);
    } catch (error) {
      console.error('PostApprovalRequest.create error:', error);
      throw error;
    }
  }

  async assignTo(reviewerId) {
    try {
      const pool = await getPool();
      
      await pool.query(
        `UPDATE PostApprovalRequests 
         SET AssignedTo = ?,
             Status = 'In Review',
             AssignedAt = NOW()
         WHERE RequestID = ?`,
        [reviewerId, this.requestid]
      );

      return await PostApprovalRequest.findByPostId(this.postid);
    } catch (error) {
      console.error('PostApprovalRequest.assignTo error:', error);
      throw error;
    }
  }

  toJSON() {
    return {
      requestid: this.requestid,
      postid: this.postid,
      requestedby: this.requestedby,
      assignedto: this.assignedto,
      status: this.status,
      priority: this.priority,
      requestedat: this.requestedat,
      assignedat: this.assignedat,
      reviewedat: this.reviewedat,
      notes: this.notes,
    };
  }
}

module.exports = PostApprovalRequest;

