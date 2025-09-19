const cluster = require('cluster');
const os = require('os');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
require('dotenv').config();

const User = require('./models/User');
const Product = require('./models/Product');
const Order = require('./models/Order');
const optimizedRoutes = require('./routes/optimized-routes');

// Configuration
const PORT = process.env.PORT || 3000;
const MAX_WORKERS = process.env.MAX_WORKERS || os.cpus().length;

if (cluster.isMaster) {
  console.log(`🚀 Starting Node.js Cluster`);
  console.log(`📊 Master process PID: ${process.pid}`);
  console.log(`💻 CPU cores available: ${os.cpus().length}`);
  console.log(`👥 Workers to spawn: ${MAX_WORKERS}`);
  console.log('');

  // Track worker performance
  const workerStats = new Map();
  let totalRequests = 0;
  let startTime = Date.now();

  // Spawn workers
  for (let i = 0; i < MAX_WORKERS; i++) {
    const worker = cluster.fork();
    workerStats.set(worker.id, {
      id: worker.id,
      pid: worker.process.pid,
      requests: 0,
      startTime: Date.now(),
      restarts: 0
    });

    console.log(`✅ Worker ${worker.id} started (PID: ${worker.process.pid})`);
  }

  // Handle worker messages
  cluster.on('message', (worker, message) => {
    if (message.type === 'request') {
      const stats = workerStats.get(worker.id);
      if (stats) {
        stats.requests++;
        totalRequests++;
      }
    }
  });

  // Handle worker exit
  cluster.on('exit', (worker, code, signal) => {
    const stats = workerStats.get(worker.id);
    if (stats) {
      stats.restarts++;
    }

    if (code !== 0 && !worker.exitedAfterDisconnect) {
      console.log(`⚠️  Worker ${worker.id} died (code: ${code}, signal: ${signal})`);
      console.log(`🔄 Restarting worker ${worker.id}...`);
      
      const newWorker = cluster.fork();
      workerStats.set(newWorker.id, {
        id: newWorker.id,
        pid: newWorker.process.pid,
        requests: 0,
        startTime: Date.now(),
        restarts: stats ? stats.restarts : 0
      });
      
      console.log(`✅ Worker ${newWorker.id} restarted (PID: ${newWorker.process.pid})`);
    }
  });

  // Graceful shutdown
  process.on('SIGTERM', () => {
    console.log('🛑 SIGTERM received, shutting down gracefully...');
    
    for (const id in cluster.workers) {
      try {
        cluster.workers[id].kill('SIGTERM');
      } catch (err) {
        console.log(`⚠️  Could not kill worker ${id}: ${err.message}`);
      }
    }
    
    setTimeout(() => {
      console.log('💀 Forced shutdown');
      process.exit(0);
    }, 10000);
  });

  process.on('SIGINT', () => {
    console.log('🛑 SIGINT received, shutting down gracefully...');
    
    for (const id in cluster.workers) {
      try {
        cluster.workers[id].kill('SIGTERM');
      } catch (err) {
        console.log(`⚠️  Could not kill worker ${id}: ${err.message}`);
      }
    }
    
    setTimeout(() => {
      console.log('💀 Forced shutdown');
      process.exit(0);
    }, 10000);
  });

  // Performance monitoring
  setInterval(() => {
    const uptime = (Date.now() - startTime) / 1000;
    const requestsPerSecond = totalRequests / uptime;
    
    console.log('\n📊 Cluster Performance Stats:');
    console.log(`   Uptime: ${uptime.toFixed(2)}s`);
    console.log(`   Total Requests: ${totalRequests}`);
    console.log(`   Requests/Second: ${requestsPerSecond.toFixed(2)}`);
    console.log(`   Active Workers: ${Object.keys(cluster.workers).length}`);
    
    console.log('\n👥 Worker Stats:');
    workerStats.forEach((stats, workerId) => {
      const workerUptime = (Date.now() - stats.startTime) / 1000;
      const workerRPS = stats.requests / workerUptime;
      console.log(`   Worker ${workerId}: ${stats.requests} requests (${workerRPS.toFixed(2)} RPS) - Restarts: ${stats.restarts}`);
    });
    
    console.log(''); // Empty line for readability
  }, 30000); // Every 30 seconds

  // Handle uncaught exceptions
  process.on('uncaughtException', (err) => {
    console.error('💥 Uncaught Exception in Master:', err);
    process.exit(1);
  });

  process.on('unhandledRejection', (reason, promise) => {
    console.error('💥 Unhandled Rejection in Master:', reason);
    process.exit(1);
  });

} else {
  // Worker process
  console.log(`👷 Worker ${cluster.worker.id} started (PID: ${process.pid})`);
  
  // Create Express app for this worker
  const app = express();

  // Middleware
  app.use(helmet());
  app.use(compression());
  app.use(cors());
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  // Track requests and send to master
  let requestCount = 0;
  
  // Add request tracking middleware
  app.use((req, res, next) => {
    requestCount++;
    
    // Send request count to master every 10 requests
    if (requestCount % 10 === 0) {
      process.send({ type: 'request', count: requestCount });
    }
    
    next();
  });

  // Performance monitoring middleware
  app.use((req, res, next) => {
    const start = Date.now();
    res.on('finish', () => {
      const duration = Date.now() - start;
      console.log(`${req.method} ${req.path} - ${res.statusCode} - ${duration}ms`);
    });
    next();
  });

  // Health check endpoint
  app.get('/health', (req, res) => {
    res.json({ 
      status: 'OK', 
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      memory: process.memoryUsage(),
      worker: cluster.worker.id
    });
  });

  // ==================== USER ROUTES ====================

  // Get all users with pagination
  app.get('/api/users', async (req, res) => {
    try {
      const page = parseInt(req.query.page) || 1;
      const limit = parseInt(req.query.limit) || 10;
      
      const users = await User.findAll(page, limit);
      const total = await User.count();
      
      res.json({
        users,
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit)
        }
      });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  // Get user by ID
  app.get('/api/users/:id', async (req, res) => {
    try {
      const user = await User.findById(req.params.id);
      if (!user) {
        return res.status(404).json({ error: 'User not found' });
      }
      res.json(user);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  // Create new user
  app.post('/api/users', async (req, res) => {
    try {
      const user = await User.create(req.body);
      res.status(201).json(user);
    } catch (error) {
      res.status(400).json({ error: error.message });
    }
  });

  // Update user
  app.put('/api/users/:id', async (req, res) => {
    try {
      const user = await User.update(req.params.id, req.body);
      if (!user) {
        return res.status(404).json({ error: 'User not found' });
      }
      res.json(user);
    } catch (error) {
      res.status(400).json({ error: error.message });
    }
  });

  // Delete user
  app.delete('/api/users/:id', async (req, res) => {
    try {
      const user = await User.delete(req.params.id);
      if (!user) {
        return res.status(404).json({ error: 'User not found' });
      }
      res.json({ message: 'User deleted successfully' });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  // ==================== PRODUCT ROUTES ====================

  // Get all products with pagination and optional category filter
  app.get('/api/products', async (req, res) => {
    try {
      const page = parseInt(req.query.page) || 1;
      const limit = parseInt(req.query.limit) || 10;
      const category = req.query.category || null;
      
      const products = await Product.findAll(page, limit, category);
      const total = await Product.count(category);
      
      res.json({
        products,
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit)
        }
      });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  // Get product by ID
  app.get('/api/products/:id', async (req, res) => {
    try {
      const product = await Product.findById(req.params.id);
      if (!product) {
        return res.status(404).json({ error: 'Product not found' });
      }
      res.json(product);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  // Search products
  app.get('/api/products/search/:term', async (req, res) => {
    try {
      const page = parseInt(req.query.page) || 1;
      const limit = parseInt(req.query.limit) || 10;
      
      const products = await Product.search(req.params.term, page, limit);
      res.json({
        products,
        searchTerm: req.params.term,
        pagination: {
          page,
          limit,
          total: products.length
        }
      });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  // Create new product
  app.post('/api/products', async (req, res) => {
    try {
      const product = await Product.create(req.body);
      res.status(201).json(product);
    } catch (error) {
      res.status(400).json({ error: error.message });
    }
  });

  // Update product
  app.put('/api/products/:id', async (req, res) => {
    try {
      const product = await Product.update(req.params.id, req.body);
      if (!product) {
        return res.status(404).json({ error: 'Product not found' });
      }
      res.json(product);
    } catch (error) {
      res.status(400).json({ error: error.message });
    }
  });

  // Delete product
  app.delete('/api/products/:id', async (req, res) => {
    try {
      const product = await Product.delete(req.params.id);
      if (!product) {
        return res.status(404).json({ error: 'Product not found' });
      }
      res.json({ message: 'Product deleted successfully' });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  // ==================== ORDER ROUTES ====================

  // Get all orders with pagination
  app.get('/api/orders', async (req, res) => {
    try {
      const page = parseInt(req.query.page) || 1;
      const limit = parseInt(req.query.limit) || 10;
      
      const orders = await Order.findAll(page, limit);
      const total = await Order.count();
      
      res.json({
        orders,
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit)
        }
      });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  // Get order by ID with items
  app.get('/api/orders/:id', async (req, res) => {
    try {
      const order = await Order.findByIdWithItems(req.params.id);
      if (!order) {
        return res.status(404).json({ error: 'Order not found' });
      }
      res.json(order);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  // Get orders by user ID
  app.get('/api/users/:userId/orders', async (req, res) => {
    try {
      const page = parseInt(req.query.page) || 1;
      const limit = parseInt(req.query.limit) || 10;
      
      const orders = await Order.findByUserId(req.params.userId, page, limit);
      res.json({
        orders,
        userId: req.params.userId,
        pagination: {
          page,
          limit,
          total: orders.length
        }
      });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  // Create new order
  app.post('/api/orders', async (req, res) => {
    try {
      const order = await Order.create(req.body);
      res.status(201).json(order);
    } catch (error) {
      res.status(400).json({ error: error.message });
    }
  });

  // Update order status
  app.put('/api/orders/:id/status', async (req, res) => {
    try {
      const { status } = req.body;
      const order = await Order.updateStatus(req.params.id, status);
      if (!order) {
        return res.status(404).json({ error: 'Order not found' });
      }
      res.json(order);
    } catch (error) {
      res.status(400).json({ error: error.message });
    }
  });

  // Add item to order
  app.post('/api/orders/:id/items', async (req, res) => {
    try {
      const item = await Order.addItem(req.params.id, req.body);
      res.status(201).json(item);
    } catch (error) {
      res.status(400).json({ error: error.message });
    }
  });

  // ==================== STATS ENDPOINTS ====================

  // Get basic statistics
  app.get('/api/stats', async (req, res) => {
    try {
      const userCount = await User.count();
      const productCount = await Product.count();
      const orderCount = await Order.count();
      
      res.json({
        users: userCount,
        products: productCount,
        orders: orderCount,
        timestamp: new Date().toISOString(),
        worker: cluster.worker.id
      });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  // Optimized routes
  app.use('/api/optimized', optimizedRoutes);

  // 404 handler
  app.use('*', (req, res) => {
    res.status(404).json({ error: 'Route not found' });
  });

  // Error handler
  app.use((error, req, res, next) => {
    console.error('Error:', error);
    res.status(500).json({ error: 'Internal server error' });
  });

  // Start server for this worker
  const server = app.listen(PORT, () => {
    console.log(`🚀 Worker ${cluster.worker.id} listening on port ${PORT}`);
  });

  // Handle worker-specific errors
  process.on('uncaughtException', (err) => {
    console.error(`💥 Uncaught Exception in Worker ${cluster.worker.id}:`, err);
    process.exit(1);
  });

  process.on('unhandledRejection', (reason, promise) => {
    console.error(`💥 Unhandled Rejection in Worker ${cluster.worker.id}:`, reason);
    process.exit(1);
  });

  // Send periodic stats to master
  setInterval(() => {
    if (requestCount > 0) {
      process.send({ type: 'request', count: requestCount });
    }
  }, 5000);
}

// Export for testing
module.exports = { cluster };