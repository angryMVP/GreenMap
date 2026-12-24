const { getPool } = require('../config/database');

class PostImage {
  constructor(data) {
    this.imageid = data.ImageID || data.imageid;
    this.postid = data.PostID || data.postid;
    this.imageurl = data.ImageURL || data.imageurl;
    this.imageorder = data.ImageOrder || data.imageorder || 0;
    this.isprimary = data.IsPrimary || data.isprimary || 0;
    this.createdat = data.CreatedAt || data.createdat;
  }

  static async findById(imageId) {
    try {
      const pool = await getPool();
      const [rows] = await pool.query(
        'SELECT * FROM PostImages WHERE ImageID = ?',
        [imageId]
      );

      if (rows.length === 0) {
        return null;
      }

      return new PostImage(rows[0]);
    } catch (error) {
      console.error('PostImage.findById error:', error);
      throw error;
    }
  }

  static async findByPostId(postId) {
    try {
      const pool = await getPool();
      console.log(`PostImage.findByPostId - Looking for images with PostID: ${postId}`);
      
      const [rows] = await pool.query(
        'SELECT * FROM PostImages WHERE PostID = ? ORDER BY ImageOrder ASC, ImageID ASC',
        [postId]
      );

      console.log(`PostImage.findByPostId - Found ${rows.length} images for PostID ${postId}`);
      if (rows.length > 0) {
        console.log(`PostImage.findByPostId - First image:`, {
          ImageID: rows[0].ImageID,
          hasImageURL: !!rows[0].ImageURL,
          ImageURLLength: rows[0].ImageURL?.length || 0
        });
      }

      return rows.map(row => new PostImage(row));
    } catch (error) {
      console.error('PostImage.findByPostId error:', error);
      throw error;
    }
  }

  static async create(imageData) {
    try {
      const pool = await getPool();
      
      console.log(`PostImage.create - Creating image for PostID: ${imageData.postid}`, {
        hasImageURL: !!imageData.imageurl,
        imageURLLength: imageData.imageurl?.length || 0,
        imageURLPreview: imageData.imageurl?.substring(0, 50) || 'N/A'
      });
      
      const [result] = await pool.query(
        `INSERT INTO PostImages (PostID, ImageURL, ImageOrder, IsPrimary) 
         VALUES (?, ?, ?, ?)`,
        [
          imageData.postid,
          imageData.imageurl,
          imageData.imageorder || 0,
          imageData.isprimary || 0
        ]
      );

      console.log(`PostImage.create - Inserted image with ImageID: ${result.insertId}`);

      const [rows] = await pool.query(
        'SELECT * FROM PostImages WHERE ImageID = ?',
        [result.insertId]
      );

      if (rows.length === 0) {
        throw new Error(`Failed to retrieve created image with ImageID: ${result.insertId}`);
      }

      return new PostImage(rows[0]);
    } catch (error) {
      console.error('PostImage.create error:', error);
      throw error;
    }
  }

  static async createMultiple(images) {
    try {
      const pool = await getPool();
      const createdImages = [];

      for (let i = 0; i < images.length; i++) {
        const image = images[i];
        const result = await this.create({
          postid: image.postid,
          imageurl: image.imageurl,
          imageorder: i,
          isprimary: i === 0 ? 1 : 0 // First image is primary
        });
        createdImages.push(result);
      }

      return createdImages;
    } catch (error) {
      console.error('PostImage.createMultiple error:', error);
      throw error;
    }
  }

  static async deleteByPostId(postId) {
    try {
      const pool = await getPool();
      await pool.query('DELETE FROM PostImages WHERE PostID = ?', [postId]);
      return true;
    } catch (error) {
      console.error('PostImage.deleteByPostId error:', error);
      throw error;
    }
  }

  toJSON() {
    return {
      imageid: this.imageid,
      postid: this.postid,
      imageurl: this.imageurl,
      imageorder: this.imageorder,
      isprimary: this.isprimary,
      createdat: this.createdat,
    };
  }
}

module.exports = PostImage;

