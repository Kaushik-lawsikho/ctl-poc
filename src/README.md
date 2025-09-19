# Source Code Structure

This directory contains all the source code for the Node.js Performance POC application.

## Directory Structure

```
src/
├── config/          # Configuration files
│   └── database.js  # Database connection configuration
├── models/          # Data models
│   ├── User.js      # User model
│   ├── Product.js   # Product model
│   └── Order.js     # Order model
├── routes/          # API routes
│   └── optimized-routes.js  # Optimized API endpoints
├── utils/           # Utility functions
│   ├── performance-monitor.js  # Performance monitoring utilities
│   └── worker-manager.js       # Worker thread management
├── workers/         # Worker thread implementations
│   └── data-processor.js       # Data processing worker
├── middleware/      # Express middleware (future use)
├── app.js          # Main Express application
└── cluster.js      # Cluster mode application
```

## Key Files

- **app.js**: Main Express application with all routes and middleware
- **cluster.js**: Cluster mode implementation for multi-core processing
- **config/database.js**: PostgreSQL database connection configuration
- **models/**: Data access layer with User, Product, and Order models
- **routes/optimized-routes.js**: High-performance API endpoints
- **utils/**: Performance monitoring and worker thread management
- **workers/**: Background processing workers

## Usage

- Run in single mode: `npm start`
- Run in cluster mode: `npm run cluster`
- Development mode: `npm run dev`
