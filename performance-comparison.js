const http = require('http');
const { performance } = require('perf_hooks');
const fs = require('fs');

// Configuration
const BASE_URL = 'http://localhost:3000';
const TEST_ENDPOINTS = [
  { path: '/health', name: 'Health Check' },
  { path: '/api/stats', name: 'Stats' },
  { path: '/api/users', name: 'Users (Basic)' },
  { path: '/api/users?page=1&limit=5', name: 'Users (Paginated)' },
  { path: '/api/products', name: 'Products (Basic)' },
  { path: '/api/products?category=Electronics', name: 'Products (Filtered)' },
  { path: '/api/orders', name: 'Orders (Basic)' },
  { path: '/api/optimized/users/optimized', name: 'Users (Optimized)' },
  { path: '/api/optimized/products/optimized', name: 'Products (Optimized)' },
  { path: '/api/optimized/workers/stats', name: 'Worker Stats' }
];

const LOAD_TEST_CONFIG = {
  concurrent: 5,
  requests: 50,
  delay: 100 // ms between requests
};

class PerformanceComparison {
  constructor() {
    this.results = {
      baseline: [],
      optimized: [],
      comparison: {}
    };
  }

  // Make HTTP request
  async makeRequest(endpoint) {
    return new Promise((resolve, reject) => {
      const start = performance.now();
      
      const req = http.get(`${BASE_URL}${endpoint}`, (res) => {
        let data = '';
        
        res.on('data', (chunk) => {
          data += chunk;
        });
        
        res.on('end', () => {
          const end = performance.now();
          resolve({
            endpoint,
            statusCode: res.statusCode,
            responseTime: end - start,
            dataLength: data.length,
            success: res.statusCode >= 200 && res.statusCode < 300
          });
        });
      });
      
      req.on('error', reject);
      req.setTimeout(5000, () => {
        req.destroy();
        reject(new Error('Request timeout'));
      });
    });
  }

  // Run single endpoint test
  async testEndpoint(endpoint, iterations = 10) {
    console.log(`🧪 Testing ${endpoint.name}...`);
    
    const results = [];
    for (let i = 0; i < iterations; i++) {
      try {
        const result = await this.makeRequest(endpoint.path);
        results.push(result);
        
        // Small delay between requests
        await new Promise(resolve => setTimeout(resolve, 50));
      } catch (error) {
        console.error(`❌ Error testing ${endpoint.name}:`, error.message);
        results.push({
          endpoint: endpoint.path,
          statusCode: 0,
          responseTime: 0,
          dataLength: 0,
          success: false,
          error: error.message
        });
      }
    }
    
    return this.analyzeResults(endpoint.name, results);
  }

  // Analyze test results
  analyzeResults(name, results) {
    const successful = results.filter(r => r.success);
    const responseTimes = successful.map(r => r.responseTime);
    
    if (responseTimes.length === 0) {
      return {
        name,
        success: false,
        error: 'No successful requests'
      };
    }
    
    responseTimes.sort((a, b) => a - b);
    
    return {
      name,
      success: true,
      totalRequests: results.length,
      successfulRequests: successful.length,
      successRate: (successful.length / results.length) * 100,
      responseTime: {
        average: responseTimes.reduce((a, b) => a + b, 0) / responseTimes.length,
        minimum: Math.min(...responseTimes),
        maximum: Math.max(...responseTimes),
        p50: responseTimes[Math.floor(responseTimes.length * 0.5)],
        p90: responseTimes[Math.floor(responseTimes.length * 0.9)],
        p95: responseTimes[Math.floor(responseTimes.length * 0.95)],
        p99: responseTimes[Math.floor(responseTimes.length * 0.99)]
      },
      dataSize: {
        average: successful.reduce((a, r) => a + r.dataLength, 0) / successful.length,
        total: successful.reduce((a, r) => a + r.dataLength, 0)
      }
    };
  }

  // Run load test
  async runLoadTest() {
    console.log('🚀 Running load test...');
    
    const promises = [];
    for (let i = 0; i < LOAD_TEST_CONFIG.requests; i++) {
      const endpoint = TEST_ENDPOINTS[i % TEST_ENDPOINTS.length];
      promises.push(this.makeRequest(endpoint.path));
      
      // Delay between requests
      if (i < LOAD_TEST_CONFIG.requests - 1) {
        await new Promise(resolve => setTimeout(resolve, LOAD_TEST_CONFIG.delay));
      }
    }
    
    const results = await Promise.allSettled(promises);
    const successful = results.filter(r => r.status === 'fulfilled' && r.value.success);
    
    return {
      totalRequests: results.length,
      successfulRequests: successful.length,
      successRate: (successful.length / results.length) * 100,
      responseTimes: successful.map(r => r.value.responseTime)
    };
  }

  // Run baseline tests
  async runBaselineTests() {
    console.log('📊 Running baseline performance tests...');
    console.log('=====================================');
    
    for (const endpoint of TEST_ENDPOINTS) {
      const result = await this.testEndpoint(endpoint, 5);
      this.results.baseline.push(result);
    }
    
    const loadTest = await this.runLoadTest();
    this.results.baseline.push({
      name: 'Load Test',
      success: true,
      ...loadTest
    });
  }

  // Run optimized tests
  async runOptimizedTests() {
    console.log('\n⚡ Running optimized performance tests...');
    console.log('========================================');
    
    for (const endpoint of TEST_ENDPOINTS) {
      const result = await this.testEndpoint(endpoint, 5);
      this.results.optimized.push(result);
    }
    
    const loadTest = await this.runLoadTest();
    this.results.optimized.push({
      name: 'Load Test',
      success: true,
      ...loadTest
    });
  }

  // Compare results
  compareResults() {
    console.log('\n📈 Performance Comparison Results');
    console.log('==================================');
    
    const comparison = {};
    
    for (let i = 0; i < this.results.baseline.length; i++) {
      const baseline = this.results.baseline[i];
      const optimized = this.results.optimized[i];
      
      if (baseline.success && optimized.success && baseline.responseTime) {
        const improvement = ((baseline.responseTime.average - optimized.responseTime.average) / baseline.responseTime.average) * 100;
        
        comparison[baseline.name] = {
          baseline: baseline.responseTime.average,
          optimized: optimized.responseTime.average,
          improvement: improvement,
          status: improvement > 0 ? '✅ Improved' : '❌ Degraded'
        };
        
        console.log(`\n${baseline.name}:`);
        console.log(`  Baseline: ${baseline.responseTime.average.toFixed(2)}ms`);
        console.log(`  Optimized: ${optimized.responseTime.average.toFixed(2)}ms`);
        console.log(`  Improvement: ${improvement.toFixed(2)}% ${improvement > 0 ? '✅' : '❌'}`);
      }
    }
    
    this.results.comparison = comparison;
  }

  // Generate report
  generateReport() {
    const report = {
      timestamp: new Date().toISOString(),
      configuration: {
        baseUrl: BASE_URL,
        testEndpoints: TEST_ENDPOINTS.length,
        loadTestConfig: LOAD_TEST_CONFIG
      },
      results: this.results,
      summary: this.generateSummary()
    };
    
    const filename = `performance-comparison-${Date.now()}.json`;
    fs.writeFileSync(filename, JSON.stringify(report, null, 2));
    
    console.log(`\n💾 Detailed report saved to: ${filename}`);
    return report;
  }

  // Generate summary
  generateSummary() {
    const baselineAvg = this.results.baseline
      .filter(r => r.success && r.responseTime)
      .reduce((sum, r) => sum + r.responseTime.average, 0) / 
      this.results.baseline.filter(r => r.success && r.responseTime).length;
    
    const optimizedAvg = this.results.optimized
      .filter(r => r.success && r.responseTime)
      .reduce((sum, r) => sum + r.responseTime.average, 0) / 
      this.results.optimized.filter(r => r.success && r.responseTime).length;
    
    const overallImprovement = ((baselineAvg - optimizedAvg) / baselineAvg) * 100;
    
    return {
      baselineAverageResponseTime: baselineAvg,
      optimizedAverageResponseTime: optimizedAvg,
      overallImprovement: overallImprovement,
      status: overallImprovement > 0 ? '✅ Performance Improved' : '❌ Performance Degraded'
    };
  }

  // Run all tests
  async runAllTests() {
    console.log('🎯 Starting Performance Comparison Tests');
    console.log('========================================');
    
    try {
      await this.runBaselineTests();
      await this.runOptimizedTests();
      this.compareResults();
      const report = this.generateReport();
      
      console.log('\n🎉 Performance comparison completed!');
      console.log(`📊 Overall improvement: ${report.summary.overallImprovement.toFixed(2)}%`);
      
    } catch (error) {
      console.error('❌ Test failed:', error);
    }
  }
}

// Main execution
async function main() {
  const comparison = new PerformanceComparison();
  await comparison.runAllTests();
}

if (require.main === module) {
  main().catch(console.error);
}

module.exports = PerformanceComparison;
