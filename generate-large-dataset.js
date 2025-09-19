const { faker } = require('@faker-js/faker');
const pool = require('./src/config/database');
const User = require('./src/models/User');
const Product = require('./src/models/Product');
const Order = require('./src/models/Order');

// Configuration for large dataset
const CONFIG = {
  users: 1000,        // 1000 users for clustering testing
  products: 5000,     // 5000 products for lazy loading testing
  orders: 2000,       // 2000 orders for worker thread testing
  orderItemsPerOrder: 3, // Average items per order
  categories: ['Electronics', 'Clothing', 'Books', 'Home & Garden', 'Sports', 'Beauty', 'Toys', 'Automotive', 'Health', 'Food']
};

// Generate realistic user data
function generateUsers(count) {
  const users = [];
  for (let i = 0; i < count; i++) {
    users.push({
      username: faker.internet.userName(),
      email: faker.internet.email(),
      first_name: faker.person.firstName(),
      last_name: faker.person.lastName()
    });
  }
  return users;
}

// Generate realistic product data with large descriptions
function generateProducts(count) {
  const products = [];
  for (let i = 0; i < count; i++) {
    const category = faker.helpers.arrayElement(CONFIG.categories);
    products.push({
      name: faker.commerce.productName(),
      description: generateProductDescription(category),
      price: parseFloat(faker.commerce.price({ min: 10, max: 2000, dec: 2 })),
      category: category,
      stock_quantity: faker.number.int({ min: 0, max: 1000 })
    });
  }
  return products;
}

// Generate detailed product descriptions for lazy loading testing
function generateProductDescription(category) {
  const baseDescription = faker.commerce.productDescription();
  const features = faker.helpers.arrayElements([
    'High quality materials',
    'Durable construction',
    'Easy to use',
    'Energy efficient',
    'Compact design',
    'Professional grade',
    'User friendly',
    'Long lasting',
    'Versatile functionality',
    'Modern styling'
  ], faker.number.int({ min: 3, max: 7 }));
  
  const specifications = faker.helpers.arrayElements([
    'Dimensions: ' + faker.number.int({ min: 10, max: 100 }) + 'x' + faker.number.int({ min: 10, max: 100 }) + 'x' + faker.number.int({ min: 5, max: 50 }) + ' cm',
    'Weight: ' + faker.number.int({ min: 100, max: 5000 }) + ' grams',
    'Color: ' + faker.color.human(),
    'Material: ' + faker.helpers.arrayElement(['Plastic', 'Metal', 'Wood', 'Fabric', 'Glass', 'Ceramic']),
    'Warranty: ' + faker.number.int({ min: 1, max: 5 }) + ' years',
    'Country of Origin: ' + faker.location.country()
  ], faker.number.int({ min: 2, max: 4 }));
  
  return `${baseDescription}\n\nFeatures:\n${features.map(f => `• ${f}`).join('\n')}\n\nSpecifications:\n${specifications.map(s => `• ${s}`).join('\n')}\n\nAdditional Information:\n${faker.lorem.paragraphs(2)}`;
}

// Generate realistic order data
function generateOrders(count, userIds, productIds) {
  const orders = [];
  for (let i = 0; i < count; i++) {
    const userId = faker.helpers.arrayElement(userIds);
    const numItems = faker.number.int({ min: 1, max: 8 });
    let totalAmount = 0;
    
    const orderItems = [];
    for (let j = 0; j < numItems; j++) {
      const productId = faker.helpers.arrayElement(productIds);
      const quantity = faker.number.int({ min: 1, max: 5 });
      const unitPrice = parseFloat(faker.commerce.price({ min: 5, max: 500, dec: 2 }));
      const itemTotal = unitPrice * quantity;
      totalAmount += itemTotal;
      
      orderItems.push({
        product_id: productId,
        quantity: quantity,
        unit_price: unitPrice
      });
    }
    
    orders.push({
      user_id: userId,
      total_amount: totalAmount,
      status: faker.helpers.arrayElement(['pending', 'processing', 'shipped', 'delivered', 'cancelled']),
      order_items: orderItems
    });
  }
  return orders;
}

// Clear existing data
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

// Create database tables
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
      'CREATE INDEX IF NOT EXISTS idx_products_price ON products(price)',
      'CREATE INDEX IF NOT EXISTS idx_orders_user_id ON orders(user_id)',
      'CREATE INDEX IF NOT EXISTS idx_orders_created_at ON orders(created_at)',
      'CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status)',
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

// Seed users
async function seedUsers() {
  console.log(`👥 Generating ${CONFIG.users} users...`);
  const users = generateUsers(CONFIG.users);
  
  console.log('💾 Inserting users into database...');
  const userIds = [];
  for (const userData of users) {
    try {
      const user = await User.create(userData);
      userIds.push(user.id);
    } catch (error) {
      // Skip duplicate users
      if (!error.message.includes('duplicate')) {
        console.error('Error creating user:', error.message);
      }
    }
  }
  
  console.log(`✅ Created ${userIds.length} users`);
  return userIds;
}

// Seed products
async function seedProducts() {
  console.log(`🛍️ Generating ${CONFIG.products} products...`);
  const products = generateProducts(CONFIG.products);
  
  console.log('💾 Inserting products into database...');
  const productIds = [];
  for (const productData of products) {
    try {
      const product = await Product.create(productData);
      productIds.push(product.id);
    } catch (error) {
      console.error('Error creating product:', error.message);
    }
  }
  
  console.log(`✅ Created ${productIds.length} products`);
  return productIds;
}

// Seed orders
async function seedOrders(userIds, productIds) {
  console.log(`📦 Generating ${CONFIG.orders} orders...`);
  const orders = generateOrders(CONFIG.orders, userIds, productIds);
  
  console.log('💾 Inserting orders into database...');
  let createdOrders = 0;
  for (const orderData of orders) {
    try {
      const order = await Order.create({
        user_id: orderData.user_id,
        total_amount: orderData.total_amount,
        status: orderData.status
      });
      
      // Add order items
      for (const itemData of orderData.order_items) {
        await Order.addItem(order.id, itemData);
      }
      
      createdOrders++;
    } catch (error) {
      console.error('Error creating order:', error.message);
    }
  }
  
  console.log(`✅ Created ${createdOrders} orders with items`);
}

// Main function
async function generateLargeDataset() {
  console.log('🚀 Starting Large Dataset Generation...');
  console.log('=====================================');
  console.log(`Configuration:`);
  console.log(`- Users: ${CONFIG.users}`);
  console.log(`- Products: ${CONFIG.products}`);
  console.log(`- Orders: ${CONFIG.orders}`);
  console.log(`- Categories: ${CONFIG.categories.length}`);
  console.log('');
  
  const startTime = Date.now();
  
  try {
    await createTables();
    await clearData();
    
    const userIds = await seedUsers();
    const productIds = await seedProducts();
    await seedOrders(userIds, productIds);
    
    const endTime = Date.now();
    const duration = (endTime - startTime) / 1000;
    
    console.log('\n🎉 Large dataset generation completed!');
    console.log('=====================================');
    console.log(`⏱️  Total time: ${duration.toFixed(2)} seconds`);
    console.log(`👥 Users: ${userIds.length}`);
    console.log(`🛍️  Products: ${productIds.length}`);
    console.log(`📦 Orders: ${CONFIG.orders}`);
    console.log(`📊 Total records: ${userIds.length + productIds.length + CONFIG.orders}`);
    console.log('\n💡 Now you can test:');
    console.log('   - Clustering: npm run cluster');
    console.log('   - Worker Threads: Use /api/optimized/process-dataset');
    console.log('   - Lazy Loading: Use /api/optimized/ endpoints');
    console.log('   - Performance: npm run test:performance');
    
  } catch (error) {
    console.error('💥 Dataset generation failed:', error);
    process.exit(1);
  } finally {
    await pool.end();
  }
}

// Run the generation
if (require.main === module) {
  generateLargeDataset();
}

module.exports = { generateLargeDataset, CONFIG };
