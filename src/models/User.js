const pool = require('../config/database');

class User {
  // Create a new user
  static async create(userData) {
    const { username, email, first_name, last_name } = userData;
    const query = `
      INSERT INTO users (username, email, first_name, last_name)
      VALUES ($1, $2, $3, $4)
      RETURNING *
    `;
    const values = [username, email, first_name, last_name];
    const result = await pool.query(query, values);
    return result.rows[0];
  }

  // Get user by ID
  static async findById(id) {
    const query = 'SELECT * FROM users WHERE id = $1';
    const result = await pool.query(query, [id]);
    return result.rows[0];
  }

  // Get user by email
  static async findByEmail(email) {
    const query = 'SELECT * FROM users WHERE email = $1';
    const result = await pool.query(query, [email]);
    return result.rows[0];
  }

  // Get all users with pagination
  static async findAll(page = 1, limit = 10) {
    const offset = (page - 1) * limit;
    const query = `
      SELECT * FROM users 
      ORDER BY created_at DESC 
      LIMIT $1 OFFSET $2
    `;
    const result = await pool.query(query, [limit, offset]);
    return result.rows;
  }

  // Get total count of users
  static async count() {
    const query = 'SELECT COUNT(*) FROM users';
    const result = await pool.query(query);
    return parseInt(result.rows[0].count);
  }

  // Update user
  static async update(id, userData) {
    const { username, email, first_name, last_name } = userData;
    const query = `
      UPDATE users 
      SET username = $1, email = $2, first_name = $3, last_name = $4, updated_at = CURRENT_TIMESTAMP
      WHERE id = $5
      RETURNING *
    `;
    const values = [username, email, first_name, last_name, id];
    const result = await pool.query(query, values);
    return result.rows[0];
  }

  // Delete user
  static async delete(id) {
    const query = 'DELETE FROM users WHERE id = $1 RETURNING *';
    const result = await pool.query(query, [id]);
    return result.rows[0];
  }
}

module.exports = User;
