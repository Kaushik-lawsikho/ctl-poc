const pool = require('../config/database');

class Order {
  // Create a new order
  static async create(orderData) {
    const { user_id, total_amount, status = 'pending' } = orderData;
    const query = `
      INSERT INTO orders (user_id, total_amount, status)
      VALUES ($1, $2, $3)
      RETURNING *
    `;
    const values = [user_id, total_amount, status];
    const result = await pool.query(query, values);
    return result.rows[0];
  }

  // Get order by ID with user and items
  static async findById(id) {
    const query = `
      SELECT 
        o.*,
        u.username,
        u.email,
        u.first_name,
        u.last_name
      FROM orders o
      JOIN users u ON o.user_id = u.id
      WHERE o.id = $1
    `;
    const result = await pool.query(query, [id]);
    return result.rows[0];
  }

  // Get order items
  static async getOrderItems(orderId) {
    const query = `
      SELECT 
        oi.*,
        p.name as product_name,
        p.description as product_description
      FROM order_items oi
      JOIN products p ON oi.product_id = p.id
      WHERE oi.order_id = $1
    `;
    const result = await pool.query(query, [orderId]);
    return result.rows;
  }

  // Get complete order with items
  static async findByIdWithItems(id) {
    const order = await this.findById(id);
    if (order) {
      const items = await this.getOrderItems(id);
      return { ...order, items };
    }
    return null;
  }

  // Get orders by user ID
  static async findByUserId(userId, page = 1, limit = 10) {
    const offset = (page - 1) * limit;
    const query = `
      SELECT * FROM orders 
      WHERE user_id = $1
      ORDER BY created_at DESC 
      LIMIT $2 OFFSET $3
    `;
    const result = await pool.query(query, [userId, limit, offset]);
    return result.rows;
  }

  // Get all orders with pagination
  static async findAll(page = 1, limit = 10) {
    const offset = (page - 1) * limit;
    const query = `
      SELECT 
        o.*,
        u.username,
        u.email
      FROM orders o
      JOIN users u ON o.user_id = u.id
      ORDER BY o.created_at DESC 
      LIMIT $1 OFFSET $2
    `;
    const result = await pool.query(query, [limit, offset]);
    return result.rows;
  }

  // Get total count of orders
  static async count() {
    const query = 'SELECT COUNT(*) FROM orders';
    const result = await pool.query(query);
    return parseInt(result.rows[0].count);
  }

  // Update order status
  static async updateStatus(id, status) {
    const query = `
      UPDATE orders 
      SET status = $1, updated_at = CURRENT_TIMESTAMP
      WHERE id = $2
      RETURNING *
    `;
    const result = await pool.query(query, [status, id]);
    return result.rows[0];
  }

  // Add item to order
  static async addItem(orderId, itemData) {
    const { product_id, quantity, unit_price } = itemData;
    const query = `
      INSERT INTO order_items (order_id, product_id, quantity, unit_price)
      VALUES ($1, $2, $3, $4)
      RETURNING *
    `;
    const values = [orderId, product_id, quantity, unit_price];
    const result = await pool.query(query, values);
    return result.rows[0];
  }
}

module.exports = Order;
