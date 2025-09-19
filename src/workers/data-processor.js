const { parentPort, workerData } = require('worker_threads');

// CPU-intensive data processing functions
class DataProcessor {
  // Simulate heavy data processing
  static processLargeDataset(data) {
    console.log(`🔄 Worker processing ${data.length} items...`);
    
    // Simulate CPU-intensive operations
    const processed = data.map((item, index) => {
      let result = 0;
      for (let i = 0; i < 1000; i++) {
        result += Math.sqrt(item.id * i) + Math.sin(item.price) * Math.cos(item.stock_quantity);
      }
      
      return {
        ...item,
        processedValue: result,
        processedAt: new Date().toISOString(),
        workerId: workerData.workerId || 'unknown'
      };
    });
    
    return processed;
  }

  // Simulate file processing
  static processFileData(fileData) {
    console.log(`📁 Worker processing file with ${fileData.length} lines...`);
    
    const processed = fileData.map((line, index) => {
      // Simulate line processing
      const words = line.split(' ');
      const wordCount = words.length;
      const charCount = line.length;
      const hash = this.simpleHash(line);
      
      return {
        lineNumber: index + 1,
        content: line,
        wordCount,
        charCount,
        hash,
        processedAt: new Date().toISOString()
      };
    });
    
    return processed;
  }

  // Simulate image processing
  static processImageData(imageData) {
    console.log(`🖼️ Worker processing image data...`);
    
    // Simulate image processing operations
    const processed = {
      originalSize: imageData.size,
      width: imageData.width,
      height: imageData.height,
      processedSize: Math.floor(imageData.size * 0.8), // Simulate compression
      format: imageData.format,
      processedAt: new Date().toISOString(),
      metadata: {
        brightness: Math.random() * 100,
        contrast: Math.random() * 100,
        saturation: Math.random() * 100
      }
    };
    
    return processed;
  }

  // Simulate database query optimization
  static optimizeQuery(queryData) {
    console.log(`🗄️ Worker optimizing database query...`);
    
    const { query, parameters } = queryData;
    
    // Simulate query analysis and optimization
    const optimized = {
      originalQuery: query,
      optimizedQuery: query.replace(/SELECT \*/g, 'SELECT id, name, created_at'), // Example optimization
      estimatedRows: Math.floor(Math.random() * 10000),
      executionTime: Math.random() * 1000,
      indexSuggestions: ['idx_name', 'idx_created_at'],
      optimizationScore: Math.random() * 100,
      processedAt: new Date().toISOString()
    };
    
    return optimized;
  }

  // Simple hash function for demonstration
  static simpleHash(str) {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // Convert to 32-bit integer
    }
    return hash.toString(16);
  }
}

// Handle messages from main thread
parentPort.on('message', async (message) => {
  try {
    const { type, data, taskId } = message;
    let result;

    console.log(`📨 Worker received task: ${type} (ID: ${taskId})`);

    switch (type) {
      case 'process_dataset':
        result = DataProcessor.processLargeDataset(data);
        break;
      
      case 'process_file':
        result = DataProcessor.processFileData(data);
        break;
      
      case 'process_image':
        result = DataProcessor.processImageData(data);
        break;
      
      case 'optimize_query':
        result = DataProcessor.optimizeQuery(data);
        break;
      
      default:
        throw new Error(`Unknown task type: ${type}`);
    }

    // Send result back to main thread
    parentPort.postMessage({
      success: true,
      taskId,
      result,
      processedAt: new Date().toISOString()
    });

  } catch (error) {
    console.error('❌ Worker error:', error);
    
    // Send error back to main thread
    parentPort.postMessage({
      success: false,
      taskId: message.taskId,
      error: error.message,
      processedAt: new Date().toISOString()
    });
  }
});

// Handle worker termination
process.on('SIGTERM', () => {
  console.log('🛑 Worker received SIGTERM, shutting down gracefully...');
  process.exit(0);
});

process.on('SIGINT', () => {
  console.log('🛑 Worker received SIGINT, shutting down gracefully...');
  process.exit(0);
});

// Send ready signal
parentPort.postMessage({
  type: 'ready',
  workerId: workerData.workerId || 'unknown'
});
