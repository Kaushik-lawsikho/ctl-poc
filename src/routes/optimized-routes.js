const express = require('express');
const User = require('../models/User');
const Product = require('../models/Product');
const Order = require('../models/Order');
const WorkerManager = require('../utils/worker-manager');
const performanceMonitor = require('../utils/performance-monitor');

const router = express.Router();
const workerManager = new WorkerManager(4); // 4 worker threads

router.get('/users/optimized', async (req, res) => {
  const startTime = performance.now();
  
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    
    const users = await User.findAll(page, limit);
    
    const includeDetails = req.query.details === 'true';
    if (includeDetails) {
      users.forEach(user => {
        user.detailed = true;
        user.lastLogin = new Date().toISOString();
        user.preferences = { theme: 'dark', notifications: true };
      });
    }
    
    const responseTime = performance.now() - startTime;
    performanceMonitor.recordMetric('response_time', responseTime, 'optimized');
    
    res.json({
      users,
      pagination: {
        page,
        limit,
        total: await User.count(),
        pages: Math.ceil(await User.count() / limit)
      },
      performance: {
        responseTime: responseTime.toFixed(2) + 'ms',
        lazyLoading: !includeDetails
      }
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ==================== OPTIMIZED PRODUCT ROUTES ====================

// Get products with advanced filtering and pagination
router.get('/products/optimized', async (req, res) => {
  const startTime = performance.now();
  
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const category = req.query.category || null;
    const minPrice = parseFloat(req.query.minPrice) || null;
    const maxPrice = parseFloat(req.query.maxPrice) || null;
    const sortBy = req.query.sortBy || 'created_at';
    const sortOrder = req.query.sortOrder || 'DESC';
    
    // Build optimized query
    let query = 'SELECT * FROM products WHERE 1=1';
    const values = [];
    let paramCount = 0;
    
    if (category) {
      query += ` AND category = $${++paramCount}`;
      values.push(category);
    }
    
    if (minPrice !== null) {
      query += ` AND price >= $${++paramCount}`;
      values.push(minPrice);
    }
    
    if (maxPrice !== null) {
      query += ` AND price <= $${++paramCount}`;
      values.push(maxPrice);
    }
    
    query += ` ORDER BY ${sortBy} ${sortOrder}`;
    query += ` LIMIT $${++paramCount} OFFSET $${++paramCount}`;
    values.push(limit, (page - 1) * limit);
    
    const { Pool } = require('pg');
    const pool = require('../config/database');
    const result = await pool.query(query, values);
    
    const responseTime = performance.now() - startTime;
    performanceMonitor.recordMetric('response_time', responseTime, 'optimized');
    
    res.json({
      products: result.rows,
      pagination: {
        page,
        limit,
        total: await Product.count(category),
        pages: Math.ceil(await Product.count(category) / limit)
      },
      filters: {
        category,
        minPrice,
        maxPrice,
        sortBy,
        sortOrder
      },
      performance: {
        responseTime: responseTime.toFixed(2) + 'ms',
        queryOptimized: true
      }
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ==================== CPU-INTENSIVE TASKS WITH WORKER THREADS ====================

// Process large dataset using worker threads
router.post('/process-dataset', async (req, res) => {
  const startTime = performance.now();
  
  try {
    const { data } = req.body;
    
    if (!data || !Array.isArray(data)) {
      return res.status(400).json({ error: 'Data array is required' });
    }
    
    console.log(`🔄 Processing ${data.length} items using worker thread...`);
    
    // Use worker thread for CPU-intensive processing
    const result = await workerManager.processDataset(data);
    
    const responseTime = performance.now() - startTime;
    performanceMonitor.recordMetric('response_time', responseTime, 'worker_thread');
    
    res.json({
      success: true,
      processedItems: result.length,
      result: result.slice(0, 10), // Return first 10 items as sample
      performance: {
        responseTime: responseTime.toFixed(2) + 'ms',
        processingMethod: 'worker_thread'
      }
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Optimize database queries using worker threads
router.post('/optimize-query', async (req, res) => {
  const startTime = performance.now();
  
  try {
    const { query, parameters } = req.body;
    
    if (!query) {
      return res.status(400).json({ error: 'Query is required' });
    }
    
    console.log('🔍 Optimizing query using worker thread...');
    
    // Use worker thread for query optimization
    const result = await workerManager.optimizeQuery({ query, parameters });
    
    const responseTime = performance.now() - startTime;
    performanceMonitor.recordMetric('response_time', responseTime, 'query_optimization');
    
    res.json({
      success: true,
      optimization: result,
      performance: {
        responseTime: responseTime.toFixed(2) + 'ms',
        optimizationMethod: 'worker_thread'
      }
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ==================== BATCH OPERATIONS ====================

// Batch create users
router.post('/users/batch', async (req, res) => {
  const startTime = performance.now();
  
  try {
    const { users } = req.body;
    
    if (!users || !Array.isArray(users)) {
      return res.status(400).json({ error: 'Users array is required' });
    }
    
    console.log(`👥 Creating ${users.length} users in batch...`);
    
    // Use worker thread for batch processing
    const result = await workerManager.processDataset(users);
    
    // Insert into database
    const createdUsers = [];
    for (const userData of result) {
      try {
        const user = await User.create(userData);
        createdUsers.push(user);
      } catch (error) {
        console.error('Error creating user:', error);
      }
    }
    
    const responseTime = performance.now() - startTime;
    performanceMonitor.recordMetric('response_time', responseTime, 'batch_operation');
    
    res.json({
      success: true,
      created: createdUsers.length,
      failed: users.length - createdUsers.length,
      users: createdUsers.slice(0, 5), // Return first 5 as sample
      performance: {
        responseTime: responseTime.toFixed(2) + 'ms',
        processingMethod: 'batch_worker_thread'
      }
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ==================== PERFORMANCE MONITORING ====================

// Get worker thread statistics
router.get('/workers/stats', (req, res) => {
  const stats = workerManager.getStats();
  res.json({
    workers: stats,
    performance: {
      timestamp: new Date().toISOString(),
      uptime: process.uptime()
    }
  });
});

// Get performance metrics
router.get('/performance/metrics', (req, res) => {
  const testType = req.query.testType || 'baseline';
  const report = performanceMonitor.generateReport(testType);
  res.json(report);
});

// Clear performance metrics
router.delete('/performance/metrics', (req, res) => {
  performanceMonitor.clearMetrics();
  res.json({ message: 'Performance metrics cleared' });
});

// ==================== LAZY LOADING EXAMPLES ====================

// Get order with lazy-loaded items
router.get('/orders/:id/lazy', async (req, res) => {
  const startTime = performance.now();
  
  try {
    const orderId = req.params.id;
    const includeItems = req.query.includeItems === 'true';
    
    // Load basic order info first
    const order = await Order.findById(orderId);
    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }
    
    let items = null;
    if (includeItems) {
      // Load items only if requested
      items = await Order.getOrderItems(orderId);
    }
    
    const responseTime = performance.now() - startTime;
    performanceMonitor.recordMetric('response_time', responseTime, 'lazy_loading');
    
    res.json({
      order,
      items,
      performance: {
        responseTime: responseTime.toFixed(2) + 'ms',
        lazyLoading: !includeItems,
        itemsLoaded: !!items
      }
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
