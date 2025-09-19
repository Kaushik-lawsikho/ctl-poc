const pool = require('./src/config/database');
const User = require('./src/models/User');
const Product = require('./src/models/Product');
const Order = require('./src/models/Order');

// Sample data arrays
const sampleUsers = [
  { username: 'john_doe', email: 'john@example.com', first_name: 'John', last_name: 'Doe' },
  { username: 'jane_smith', email: 'jane@example.com', first_name: 'Jane', last_name: 'Smith' },
  { username: 'bob_wilson', email: 'bob@example.com', first_name: 'Bob', last_name: 'Wilson' },
  { username: 'alice_brown', email: 'alice@example.com', first_name: 'Alice', last_name: 'Brown' },
  { username: 'charlie_davis', email: 'charlie@example.com', first_name: 'Charlie', last_name: 'Davis' }
];

const sampleProducts = [
  { name: 'Laptop Pro 15"', description: 'High-performance laptop for professionals', price: 1299.99, category: 'Electronics', stock_quantity: 50 },
  { name: 'Wireless Mouse', description: 'Ergonomic wireless mouse with precision tracking', price: 29.99, category: 'Electronics', stock_quantity: 200 },
  { name: 'Mechanical Keyboard', description: 'RGB mechanical keyboard with blue switches', price: 89.99, category: 'Electronics', stock_quantity: 75 },
  { name: 'Coffee Maker', description: 'Automatic drip coffee maker with timer', price: 79.99, category: 'Appliances', stock_quantity: 30 },
  { name: 'Running Shoes', description: 'Comfortable running shoes for all terrains', price: 119.99, category: 'Sports', stock_quantity: 100 },
  { name: 'Yoga Mat', description: 'Non-slip yoga mat for home workouts', price: 24.99, category: 'Sports', stock_quantity: 150 },
  { name: 'Desk Lamp', description: 'LED desk lamp with adjustable brightness', price: 45.99, category: 'Furniture', stock_quantity: 80 },
  { name: 'Office Chair', description: 'Ergonomic office chair with lumbar support', price: 199.99, category: 'Furniture', stock_quantity: 25 },
  { name: 'Water Bottle', description: 'Insulated stainless steel water bottle', price: 19.99, category: 'Sports', stock_quantity: 200 },
  { name: 'Bluetooth Speaker', description: 'Portable Bluetooth speaker with great sound', price: 59.99, category: 'Electronics', stock_quantity: 60 }
];

// Function to create database tables
async function createTables() {
  console.log('📋 Creating database tables...');
  
  const createUsersTable = `
    CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      username VARCHAR(50) UNIQUE NOT NULL,
      email VARCHAR(100) UNIQUE NOT NULL,
      first_name VARCHAR(50) NOT NULL,
      last_name VARCHAR(50) NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
  `;

  const createProductsTable = `
    CREATE TABLE IF NOT EXISTS products (
      id SERIAL PRIMARY KEY,
      name VARCHAR(200) NOT NULL,
      description TEXT,
      price DECIMAL(10,2) NOT NULL,
      category VARCHAR(50),
      stock_quantity INTEGER DEFAULT 0,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
  `;

  const createOrdersTable = `
    CREATE TABLE IF NOT EXISTS orders (
      id SERIAL PRIMARY KEY,
      user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
      total_amount DECIMAL(10,2) NOT NULL,
      status VARCHAR(20) DEFAULT 'pending',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
  `;

  const createOrderItemsTable = `
    CREATE TABLE IF NOT EXISTS order_items (
      id SERIAL PRIMARY KEY,
      order_id INTEGER REFERENCES orders(id) ON DELETE CASCADE,
      product_id INTEGER REFERENCES products(id) ON DELETE CASCADE,
      quantity INTEGER NOT NULL,
      unit_price DECIMAL(10,2) NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
  `;

  const createPerformanceMetricsTable = `
    CREATE TABLE IF NOT EXISTS performance_metrics (
      id SERIAL PRIMARY KEY,
      metric_name VARCHAR(100) NOT NULL,
      metric_value DECIMAL(10,4) NOT NULL,
      timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      test_type VARCHAR(50) DEFAULT 'baseline'
    );
  `;

  try {
    await pool.query(createUsersTable);
    await pool.query(createProductsTable);
    await pool.query(createOrdersTable);
    await pool.query(createOrderItemsTable);
    await pool.query(createPerformanceMetricsTable);
    console.log('✅ Database tables created successfully');
    
    // Create indexes individually to handle conflicts better
    console.log('📊 Creating indexes...');
    const indexes = [
      'CREATE INDEX IF NOT EXISTS idx_users_email ON users(email)',
      'CREATE INDEX IF NOT EXISTS idx_products_category ON products(category)',
      'CREATE INDEX IF NOT EXISTS idx_orders_user_id ON orders(user_id)',
      'CREATE INDEX IF NOT EXISTS idx_orders_created_at ON orders(created_at)',
      'CREATE INDEX IF NOT EXISTS idx_order_items_order_id ON order_items(order_id)',
      'CREATE INDEX IF NOT EXISTS idx_performance_metrics_timestamp ON performance_metrics(timestamp)'
    ];
    
    for (const indexQuery of indexes) {
      try {
        await pool.query(indexQuery);
      } catch (indexError) {
        // Skip index creation errors (index might already exist)
        if (!indexError.message.includes('already exists') && !indexError.message.includes('duplicate key')) {
          console.warn(`⚠️  Index creation warning: ${indexError.message}`);
        }
      }
    }
    console.log('✅ Indexes created successfully');
  } catch (error) {
    console.error('❌ Error creating tables:', error);
    throw error;
  }
}

// Function to clear existing data
async function clearData() {
  console.log('🧹 Clearing existing data...');
  try {
    await pool.query('DELETE FROM order_items');
    await pool.query('DELETE FROM orders');
    await pool.query('DELETE FROM products');
    await pool.query('DELETE FROM users');
    await pool.query('DELETE FROM performance_metrics');
    console.log('✅ Existing data cleared');
  } catch (error) {
    console.error('❌ Error clearing data:', error);
    throw error;
  }
}

// Function to seed users
async function seedUsers() {
  console.log('👥 Seeding users...');
  try {
    for (const userData of sampleUsers) {
      await User.create(userData);
    }
    console.log(`✅ Created ${sampleUsers.length} users`);
  } catch (error) {
    console.error('❌ Error seeding users:', error);
    throw error;
  }
}

// Function to seed products
async function seedProducts() {
  console.log('🛍️ Seeding products...');
  try {
    for (const productData of sampleProducts) {
      await Product.create(productData);
    }
    console.log(`✅ Created ${sampleProducts.length} products`);
  } catch (error) {
    console.error('❌ Error seeding products:', error);
    throw error;
  }
}

// Function to seed orders
async function seedOrders() {
  console.log('📦 Seeding orders...');
  try {
    // Get all users and products
    const users = await User.findAll(1, 100); // Get all users
    const products = await Product.findAll(1, 100); // Get all products
    
    if (users.length === 0 || products.length === 0) {
      console.log('⚠️ No users or products found, skipping orders');
      return;
    }

    // Create 20 sample orders
    for (let i = 0; i < 20; i++) {
      const randomUser = users[Math.floor(Math.random() * users.length)];
      const numItems = Math.floor(Math.random() * 5) + 1; // 1-5 items per order
      let totalAmount = 0;
      
      // Create order
      const order = await Order.create({
        user_id: randomUser.id,
        total_amount: 0, // Will update after adding items
        status: ['pending', 'processing', 'shipped', 'delivered'][Math.floor(Math.random() * 4)]
      });

      // Add items to order
      for (let j = 0; j < numItems; j++) {
        const randomProduct = products[Math.floor(Math.random() * products.length)];
        const quantity = Math.floor(Math.random() * 3) + 1; // 1-3 quantity
        const itemTotal = randomProduct.price * quantity;
        totalAmount += itemTotal;

        await Order.addItem(order.id, {
          product_id: randomProduct.id,
          quantity: quantity,
          unit_price: randomProduct.price
        });
      }

      // Update order total
      await pool.query('UPDATE orders SET total_amount = $1 WHERE id = $2', [totalAmount, order.id]);
    }
    
    console.log('✅ Created 20 orders with random items');
  } catch (error) {
    console.error('❌ Error seeding orders:', error);
    throw error;
  }
}

// Main seed function
async function seed() {
  console.log('🌱 Starting database seeding...');
  
  try {
    await createTables();
    await clearData();
    await seedUsers();
    await seedProducts();
    await seedOrders();
    
    console.log('🎉 Database seeding completed successfully!');
    console.log('\n📊 Summary:');
    console.log(`- Users: ${sampleUsers.length}`);
    console.log(`- Products: ${sampleProducts.length}`);
    console.log('- Orders: 20 (with random items)');
    
  } catch (error) {
    console.error('💥 Seeding failed:', error);
    process.exit(1);
  } finally {
    await pool.end();
  }
}

// Run the seed function
if (require.main === module) {
  seed();
}

module.exports = { seed, createTables, clearData, seedUsers, seedProducts, seedOrders };
