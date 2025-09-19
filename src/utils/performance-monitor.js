const os = require('os');
const { performance } = require('perf_hooks');

class PerformanceMonitor {
  constructor() {
    this.metrics = [];
    this.startTime = Date.now();
    this.initialMemory = process.memoryUsage();
  }

  // Get current system metrics
  getSystemMetrics() {
    const memUsage = process.memoryUsage();
    const cpuUsage = process.cpuUsage();
    
    return {
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      memory: {
        rss: memUsage.rss,
        heapTotal: memUsage.heapTotal,
        heapUsed: memUsage.heapUsed,
        external: memUsage.external,
        arrayBuffers: memUsage.arrayBuffers
      },
      cpu: {
        user: cpuUsage.user,
        system: cpuUsage.system
      },
      system: {
        totalMemory: os.totalmem(),
        freeMemory: os.freemem(),
        loadAverage: os.loadavg(),
        cpuCount: os.cpus().length
      }
    };
  }

  // Record a performance metric
  recordMetric(name, value, testType = 'baseline') {
    const metric = {
      name,
      value,
      testType,
      timestamp: new Date().toISOString(),
      systemMetrics: this.getSystemMetrics()
    };
    
    this.metrics.push(metric);
    return metric;
  }

  // Get all recorded metrics
  getMetrics() {
    return this.metrics;
  }

  // Get metrics by test type
  getMetricsByType(testType) {
    return this.metrics.filter(metric => metric.testType === testType);
  }

  // Calculate average response time
  calculateAverageResponseTime(testType = 'baseline') {
    const metrics = this.getMetricsByType(testType);
    const responseTimeMetrics = metrics.filter(m => m.name === 'response_time');
    
    if (responseTimeMetrics.length === 0) return 0;
    
    const sum = responseTimeMetrics.reduce((acc, metric) => acc + metric.value, 0);
    return sum / responseTimeMetrics.length;
  }

  // Calculate throughput (requests per second)
  calculateThroughput(testType = 'baseline') {
    const metrics = this.getMetricsByType(testType);
    const throughputMetrics = metrics.filter(m => m.name === 'throughput');
    
    if (throughputMetrics.length === 0) return 0;
    
    const sum = throughputMetrics.reduce((acc, metric) => acc + metric.value, 0);
    return sum / throughputMetrics.length;
  }

  // Get memory usage statistics
  getMemoryStats(testType = 'baseline') {
    const metrics = this.getMetricsByType(testType);
    const memoryMetrics = metrics.map(m => m.systemMetrics.memory);
    
    if (memoryMetrics.length === 0) return null;
    
    const latest = memoryMetrics[memoryMetrics.length - 1];
    const initial = this.initialMemory;
    
    return {
      current: latest,
      initial: initial,
      difference: {
        rss: latest.rss - initial.rss,
        heapUsed: latest.heapUsed - initial.heapUsed,
        heapTotal: latest.heapTotal - initial.heapTotal
      },
      growth: {
        rss: ((latest.rss - initial.rss) / initial.rss * 100).toFixed(2) + '%',
        heapUsed: ((latest.heapUsed - initial.heapUsed) / initial.heapUsed * 100).toFixed(2) + '%'
      }
    };
  }

  // Generate performance report
  generateReport(testType = 'baseline') {
    const metrics = this.getMetricsByType(testType);
    const avgResponseTime = this.calculateAverageResponseTime(testType);
    const throughput = this.calculateThroughput(testType);
    const memoryStats = this.getMemoryStats(testType);
    
    return {
      testType,
      summary: {
        totalMetrics: metrics.length,
        averageResponseTime: avgResponseTime,
        throughput: throughput,
        memoryStats: memoryStats
      },
      metrics: metrics,
      generatedAt: new Date().toISOString()
    };
  }

  // Clear all metrics
  clearMetrics() {
    this.metrics = [];
    this.startTime = Date.now();
    this.initialMemory = process.memoryUsage();
  }

  // Export metrics to file
  exportToFile(filename, testType = 'baseline') {
    const fs = require('fs');
    const report = this.generateReport(testType);
    fs.writeFileSync(filename, JSON.stringify(report, null, 2));
    return filename;
  }
}

// Singleton instance
const performanceMonitor = new PerformanceMonitor();

module.exports = performanceMonitor;
