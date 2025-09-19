const pool = require('../config/database');

class Product {
  // Create a new product
  static async create(productData) {
    const { name, description, price, category, stock_quantity } = productData;
    const query = `
      INSERT INTO products (name, description, price, category, stock_quantity)
      VALUES ($1, $2, $3, $4, $5)
      RETURNING *
    `;
    const values = [name, description, price, category, stock_quantity];
    const result = await pool.query(query, values);
    return result.rows[0];
  }

  // Get product by ID
  static async findById(id) {
    const query = 'SELECT * FROM products WHERE id = $1';
    const result = await pool.query(query, [id]);
    return result.rows[0];
  }

  // Get all products with pagination and optional category filter
  static async findAll(page = 1, limit = 10, category = null) {
    const offset = (page - 1) * limit;
    let query = `
      SELECT * FROM products 
      ${category ? 'WHERE category = $3' : ''}
      ORDER BY created_at DESC 
      LIMIT $1 OFFSET $2
    `;
    const values = category ? [limit, offset, category] : [limit, offset];
    const result = await pool.query(query, values);
    return result.rows;
  }

  // Get products by category
  static async findByCategory(category, page = 1, limit = 10) {
    return this.findAll(page, limit, category);
  }

  // Get total count of products
  static async count(category = null) {
    let query = 'SELECT COUNT(*) FROM products';
    const values = category ? [category] : [];
    if (category) {
      query += ' WHERE category = $1';
    }
    const result = await pool.query(query, values);
    return parseInt(result.rows[0].count);
  }

  // Update product
  static async update(id, productData) {
    const { name, description, price, category, stock_quantity } = productData;
    const query = `
      UPDATE products 
      SET name = $1, description = $2, price = $3, category = $4, stock_quantity = $5, updated_at = CURRENT_TIMESTAMP
      WHERE id = $6
      RETURNING *
    `;
    const values = [name, description, price, category, stock_quantity, id];
    const result = await pool.query(query, values);
    return result.rows[0];
  }

  // Delete product
  static async delete(id) {
    const query = 'DELETE FROM products WHERE id = $1 RETURNING *';
    const result = await pool.query(query, [id]);
    return result.rows[0];
  }

  // Search products by name
  static async search(searchTerm, page = 1, limit = 10) {
    const offset = (page - 1) * limit;
    const query = `
      SELECT * FROM products 
      WHERE name ILIKE $1 OR description ILIKE $1
      ORDER BY created_at DESC 
      LIMIT $2 OFFSET $3
    `;
    const searchPattern = `%${searchTerm}%`;
    const result = await pool.query(query, [searchPattern, limit, offset]);
    return result.rows;
  }
}

module.exports = Product;
