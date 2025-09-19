# Node.js Performance Optimization POC

This project demonstrates various performance optimization techniques in Node.js including clustering, worker threads, and lazy loading strategies.

## 🎯 Objectives

- **Clustering**: Utilize multiple CPU cores for better performance
- **Worker Threads**: Handle CPU-intensive tasks efficiently
- **Lazy Loading**: Optimize data loading and reduce memory usage
- **Performance Monitoring**: Track and measure improvements

## 🛠️ Technology Stack

- **Backend**: Node.js with Express.js
- **Database**: PostgreSQL (via pgAdmin)
- **Dependencies**: pg, cors, helmet, compression, dotenv

## 📋 Prerequisites

1. **Node.js** (v14 or higher)
2. **PostgreSQL** installed locally
3. **pgAdmin** for database management

## 🚀 Quick Start

### 1. Install Dependencies
```bash
npm install
```

### 2. Database Setup
1. Open pgAdmin
2. Create a new database called `performance_poc`
3. Copy `env.example` to `.env` and update database credentials:
```bash
cp env.example .env
```

Update the `.env` file with your PostgreSQL credentials:
```env
DB_HOST=localhost
DB_PORT=5432
DB_NAME=performance_poc
DB_USER=postgres
DB_PASSWORD=your_password_here
```

### 3. Seed the Database

**Option A: Small Dataset (for basic testing)**
```bash
npm run seed
```
- 5 users, 10 products, 20 orders

**Option B: Large Dataset (for performance testing)**
```bash
npm run seed:large
```
- 1,000 users, 5,000 products, 2,000 orders
- **Recommended for testing clustering, worker threads, and lazy loading**

### 4. Start the Server
```bash
# Development mode (with auto-restart)
npm run dev

# Production mode
npm start
```

The server will start on `http://localhost:3000`

## 📊 API Endpoints

### Health & Stats
- `GET /health` - Server health check
- `GET /api/stats` - Basic statistics

### Users
- `GET /api/users` - List users (with pagination)
- `GET /api/users/:id` - Get user by ID
- `POST /api/users` - Create user
- `PUT /api/users/:id` - Update user
- `DELETE /api/users/:id` - Delete user

### Products
- `GET /api/products` - List products (with pagination & category filter)
- `GET /api/products/:id` - Get product by ID
- `GET /api/products/search/:term` - Search products
- `POST /api/products` - Create product
- `PUT /api/products/:id` - Update product
- `DELETE /api/products/:id` - Delete product

### Orders
- `GET /api/orders` - List orders (with pagination)
- `GET /api/orders/:id` - Get order with items
- `GET /api/users/:userId/orders` - Get user's orders
- `POST /api/orders` - Create order
- `PUT /api/orders/:id/status` - Update order status
- `POST /api/orders/:id/items` - Add item to order

## 🧪 Testing the API

### Basic Test
```bash
# Check if server is running
curl http://localhost:3000/health

# Get statistics
curl http://localhost:3000/api/stats

# Get all users
curl http://localhost:3000/api/users

# Get all products
curl http://localhost:3000/api/products
```

### Load Testing
```bash
# Run load tests (coming soon)
npm test
```

## 📁 Project Structure

```
├── src/                    # Source code directory
│   ├── config/
│   │   └── database.js     # Database connection
│   ├── models/
│   │   ├── User.js        # User model
│   │   ├── Product.js     # Product model
│   │   └── Order.js       # Order model
│   ├── routes/
│   │   └── optimized-routes.js  # Optimized API endpoints
│   ├── utils/
│   │   ├── performance-monitor.js  # Performance monitoring
│   │   └── worker-manager.js       # Worker thread management
│   ├── workers/
│   │   └── data-processor.js       # Background workers
│   ├── app.js             # Main Express application
│   └── cluster.js         # Cluster mode application
├── database/
│   └── schema.sql         # Database schema (reference)
├── server.js              # Main entry point
├── cluster.js             # Cluster entry point
├── seed.js                # Database seeding script
├── generate-large-dataset.js  # Large dataset generator
├── package.json           # Dependencies
├── .gitignore            # Git ignore rules
└── README.md             # This file
```

## ⚡ Performance Optimizations Implemented

### 1. **Clustering** - Multi-core Utilization
- **File**: `src/cluster.js`
- **Command**: `npm run cluster`
- **Features**: 
  - Utilizes all CPU cores
  - Automatic worker restart on failure
  - Load balancing across workers
  - Performance monitoring

### 2. **Worker Threads** - CPU-intensive Tasks
- **Files**: `workers/data-processor.js`, `utils/worker-manager.js`
- **Features**:
  - Background processing for heavy tasks
  - Dataset processing
  - Query optimization
  - File processing
  - Image processing

### 3. **Lazy Loading** - Optimized Data Loading
- **File**: `routes/optimized-routes.js`
- **Features**:
  - Conditional data loading
  - Pagination optimization
  - Query optimization
  - Memory efficiency

### 4. **Performance Monitoring**
- **Files**: `utils/performance-monitor.js`, `load-test.js`
- **Features**:
  - Real-time metrics
  - Response time tracking
  - Memory usage monitoring
  - Load testing

## 🧪 Testing Performance

### Basic Load Test
```bash
npm test
```

### Performance Comparison
```bash
npm run test:performance
```

### Test Different Modes
```bash
# Single-threaded mode
npm start

# Clustered mode
npm run cluster
```

## 🐛 Troubleshooting

### Database Connection Issues
- Ensure PostgreSQL is running
- Check credentials in `.env` file
- Verify database `performance_poc` exists

### Port Already in Use
- Change PORT in `.env` file
- Kill existing process: `lsof -ti:3000 | xargs kill -9`

## 📝 Notes

- This is a beginner-friendly POC
- All optimizations will be implemented step by step
- Performance metrics will be tracked throughout
- Each optimization will be validated with load testing
