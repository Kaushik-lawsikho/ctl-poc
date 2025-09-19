# 🚀 Node.js Performance POC - Complete Setup Guide

## 📋 What We Built

This POC demonstrates **3 major performance optimization techniques** in Node.js:

1. **🔄 Clustering** - Multi-core CPU utilization
2. **🧵 Worker Threads** - CPU-intensive task handling  
3. **⚡ Lazy Loading** - Optimized data loading strategies

## 🛠️ Quick Setup (5 minutes)

### Step 1: Install Dependencies
```bash
npm install
```

### Step 2: Database Setup
1. **Install PostgreSQL** (if not already installed)
2. **Open pgAdmin**
3. **Create database**: `performance_poc`
4. **Copy environment file**:
   ```bash
   cp env.example .env
   ```
5. **Update `.env`** with your PostgreSQL credentials

### Step 3: Seed Database
```bash
npm run seed
```

### Step 4: Start Server
```bash
# Single-threaded mode
npm start

# OR Clustered mode (recommended)
npm run cluster
```

## 🧪 Testing Performance

### Basic Load Test
```bash
npm test
```

### Performance Comparison
```bash
npm run test:performance
```

## 📊 What Each Optimization Does

### 1. Clustering (`cluster-server.js`)
- **Problem**: Node.js is single-threaded by default
- **Solution**: Creates multiple worker processes (one per CPU core)
- **Benefit**: Better CPU utilization, higher throughput
- **Usage**: `npm run cluster`

### 2. Worker Threads (`workers/` folder)
- **Problem**: CPU-intensive tasks block the main thread
- **Solution**: Offload heavy processing to background threads
- **Benefit**: Non-blocking main thread, better responsiveness
- **Usage**: Automatic when using optimized endpoints

### 3. Lazy Loading (`routes/optimized-routes.js`)
- **Problem**: Loading unnecessary data wastes memory and time
- **Solution**: Load data only when needed
- **Benefit**: Faster initial responses, lower memory usage
- **Usage**: Use `/api/optimized/` endpoints

## 🔍 Key Files Explained

| File | Purpose |
|------|---------|
| `server.js` | Basic single-threaded server |
| `cluster-server.js` | Multi-core clustered server |
| `workers/data-processor.js` | Worker thread for heavy tasks |
| `utils/worker-manager.js` | Manages worker thread pool |
| `routes/optimized-routes.js` | Optimized endpoints with lazy loading |
| `load-test.js` | Basic load testing |
| `performance-comparison.js` | Compare before/after performance |
| `seed.js` | Populate database with sample data |

## 📈 Performance Endpoints

### Basic Endpoints (Single-threaded)
- `GET /api/users` - List users
- `GET /api/products` - List products  
- `GET /api/orders` - List orders

### Optimized Endpoints (Multi-threaded + Lazy Loading)
- `GET /api/optimized/users/optimized` - Optimized users
- `GET /api/optimized/products/optimized` - Optimized products
- `POST /api/optimized/process-dataset` - Process data with worker threads
- `GET /api/optimized/workers/stats` - Worker thread statistics

## 🎯 Learning Outcomes

After running this POC, you'll understand:

1. **How clustering works** in Node.js
2. **When to use worker threads** vs main thread
3. **Lazy loading strategies** for better performance
4. **Performance monitoring** and measurement
5. **Load testing** techniques
6. **Database optimization** patterns

## 🔧 Customization

### Add More Worker Tasks
Edit `workers/data-processor.js` to add new CPU-intensive operations.

### Modify Clustering
Edit `cluster-server.js` to change worker count or behavior.

### Add More Lazy Loading
Edit `routes/optimized-routes.js` to implement more optimization patterns.

## 📝 Next Steps

1. **Run the POC** and see the performance differences
2. **Experiment** with different configurations
3. **Add your own** CPU-intensive tasks
4. **Measure** performance improvements
5. **Apply** these techniques to your real projects

## 🆘 Troubleshooting

### Server won't start
- Check if port 3000 is available
- Verify database connection in `.env`

### Database errors
- Ensure PostgreSQL is running
- Check database credentials
- Run `npm run seed` to populate data

### Performance tests fail
- Make sure server is running first
- Check if all dependencies are installed

## 🎉 Success!

You now have a complete Node.js performance optimization POC that demonstrates:
- ✅ Clustering for multi-core utilization
- ✅ Worker threads for CPU-intensive tasks  
- ✅ Lazy loading for optimized data access
- ✅ Performance monitoring and testing
- ✅ Real-world optimization patterns

**Happy optimizing!** 🚀
