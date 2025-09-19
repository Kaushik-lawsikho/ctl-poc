const http = require('http');
const { performance } = require('perf_hooks');

// Configuration
const BASE_URL = 'http://localhost:3000';
const CONCURRENT_REQUESTS = 10;
const TOTAL_REQUESTS = 100;
const ENDPOINTS = [
  '/health',
  '/api/stats',
  '/api/users',
  '/api/products',
  '/api/orders'
];

// Performance tracking
let completedRequests = 0;
let totalResponseTime = 0;
let errorCount = 0;
const responseTimes = [];
const startTime = performance.now();

// Function to make HTTP request
function makeRequest(endpoint) {
  return new Promise((resolve, reject) => {
    const start = performance.now();
    
    const req = http.get(`${BASE_URL}${endpoint}`, (res) => {
      let data = '';
      
      res.on('data', (chunk) => {
        data += chunk;
      });
      
      res.on('end', () => {
        const end = performance.now();
        const responseTime = end - start;
        
        responseTimes.push(responseTime);
        totalResponseTime += responseTime;
        completedRequests++;
        
        resolve({
          statusCode: res.statusCode,
          responseTime: responseTime,
          dataLength: data.length
        });
      });
    });
    
    req.on('error', (err) => {
      errorCount++;
      completedRequests++;
      reject(err);
    });
    
    req.setTimeout(5000, () => {
      req.destroy();
      errorCount++;
      completedRequests++;
      reject(new Error('Request timeout'));
    });
  });
}

// Function to run load test
async function runLoadTest() {
  console.log('🚀 Starting Load Test...');
  console.log(`📊 Configuration:`);
  console.log(`   - Base URL: ${BASE_URL}`);
  console.log(`   - Total Requests: ${TOTAL_REQUESTS}`);
  console.log(`   - Concurrent Requests: ${CONCURRENT_REQUESTS}`);
  console.log(`   - Endpoints: ${ENDPOINTS.join(', ')}`);
  console.log('');

  const promises = [];
  
  // Create all requests
  for (let i = 0; i < TOTAL_REQUESTS; i++) {
    const endpoint = ENDPOINTS[i % ENDPOINTS.length];
    promises.push(makeRequest(endpoint));
  }
  
  // Wait for all requests to complete
  try {
    await Promise.allSettled(promises);
  } catch (error) {
    console.error('❌ Load test error:', error);
  }
  
  // Calculate results
  const endTime = performance.now();
  const totalTime = endTime - startTime;
  const avgResponseTime = totalResponseTime / completedRequests;
  const minResponseTime = Math.min(...responseTimes);
  const maxResponseTime = Math.max(...responseTimes);
  const successRate = ((completedRequests - errorCount) / completedRequests) * 100;
  const requestsPerSecond = completedRequests / (totalTime / 1000);
  
  // Sort response times for percentile calculation
  responseTimes.sort((a, b) => a - b);
  const p50 = responseTimes[Math.floor(responseTimes.length * 0.5)];
  const p90 = responseTimes[Math.floor(responseTimes.length * 0.9)];
  const p95 = responseTimes[Math.floor(responseTimes.length * 0.95)];
  const p99 = responseTimes[Math.floor(responseTimes.length * 0.99)];
  
  // Display results
  console.log('📈 Load Test Results:');
  console.log('====================');
  console.log(`✅ Completed Requests: ${completedRequests}`);
  console.log(`❌ Errors: ${errorCount}`);
  console.log(`📊 Success Rate: ${successRate.toFixed(2)}%`);
  console.log(`⏱️  Total Time: ${totalTime.toFixed(2)}ms`);
  console.log(`🚀 Requests/Second: ${requestsPerSecond.toFixed(2)}`);
  console.log('');
  console.log('📊 Response Time Statistics:');
  console.log(`   Average: ${avgResponseTime.toFixed(2)}ms`);
  console.log(`   Minimum: ${minResponseTime.toFixed(2)}ms`);
  console.log(`   Maximum: ${maxResponseTime.toFixed(2)}ms`);
  console.log(`   50th Percentile: ${p50.toFixed(2)}ms`);
  console.log(`   90th Percentile: ${p90.toFixed(2)}ms`);
  console.log(`   95th Percentile: ${p95.toFixed(2)}ms`);
  console.log(`   99th Percentile: ${p99.toFixed(2)}ms`);
  
  // Memory usage
  const memUsage = process.memoryUsage();
  console.log('');
  console.log('💾 Memory Usage:');
  console.log(`   RSS: ${(memUsage.rss / 1024 / 1024).toFixed(2)} MB`);
  console.log(`   Heap Used: ${(memUsage.heapUsed / 1024 / 1024).toFixed(2)} MB`);
  console.log(`   Heap Total: ${(memUsage.heapTotal / 1024 / 1024).toFixed(2)} MB`);
  
  // Save results to file
  const results = {
    timestamp: new Date().toISOString(),
    configuration: {
      baseUrl: BASE_URL,
      totalRequests: TOTAL_REQUESTS,
      concurrentRequests: CONCURRENT_REQUESTS,
      endpoints: ENDPOINTS
    },
    results: {
      completedRequests,
      errorCount,
      successRate,
      totalTime,
      requestsPerSecond,
      responseTime: {
        average: avgResponseTime,
        minimum: minResponseTime,
        maximum: maxResponseTime,
        p50,
        p90,
        p95,
        p99
      },
      memory: {
        rss: memUsage.rss,
        heapUsed: memUsage.heapUsed,
        heapTotal: memUsage.heapTotal
      }
    }
  };
  
  const fs = require('fs');
  const filename = `load-test-results-${Date.now()}.json`;
  fs.writeFileSync(filename, JSON.stringify(results, null, 2));
  console.log(`\n💾 Results saved to: ${filename}`);
}

// Check if server is running
async function checkServer() {
  return new Promise((resolve) => {
    const req = http.get(`${BASE_URL}/health`, (res) => {
      resolve(true);
    });
    
    req.on('error', () => {
      resolve(false);
    });
    
    req.setTimeout(2000, () => {
      req.destroy();
      resolve(false);
    });
  });
}

// Main function
async function main() {
  console.log('🔍 Checking if server is running...');
  
  const isServerRunning = await checkServer();
  if (!isServerRunning) {
    console.log('❌ Server is not running!');
    console.log('Please start the server first:');
    console.log('   npm start');
    console.log('   or');
    console.log('   npm run dev');
    process.exit(1);
  }
  
  console.log('✅ Server is running!');
  console.log('');
  
  await runLoadTest();
}

// Run the load test
if (require.main === module) {
  main().catch(console.error);
}

module.exports = { runLoadTest, makeRequest };
