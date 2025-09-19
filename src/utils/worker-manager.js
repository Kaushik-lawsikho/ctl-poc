const { Worker } = require('worker_threads');
const path = require('path');
const { EventEmitter } = require('events');

class WorkerManager extends EventEmitter {
  constructor(maxWorkers = 4) {
    super();
    this.maxWorkers = maxWorkers;
    this.workers = new Map();
    this.taskQueue = [];
    this.activeTasks = new Map();
    this.taskIdCounter = 0;
    this.workerIdCounter = 0;
    
    this.initializeWorkers();
  }

  // Initialize worker pool
  initializeWorkers() {
    console.log(`🔧 Initializing ${this.maxWorkers} worker threads...`);
    
    for (let i = 0; i < this.maxWorkers; i++) {
      this.createWorker();
    }
  }

  // Create a new worker
  createWorker() {
    const workerId = ++this.workerIdCounter;
    const worker = new Worker(path.join(__dirname, '../workers/data-processor.js'), {
      workerData: { workerId }
    });

    worker.on('message', (message) => {
      this.handleWorkerMessage(workerId, message);
    });

    worker.on('error', (error) => {
      console.error(`❌ Worker ${workerId} error:`, error);
      this.handleWorkerError(workerId, error);
    });

    worker.on('exit', (code) => {
      console.log(`👋 Worker ${workerId} exited with code ${code}`);
      this.handleWorkerExit(workerId, code);
    });

    this.workers.set(workerId, {
      worker,
      busy: false,
      tasksCompleted: 0,
      createdAt: Date.now()
    });

    console.log(`✅ Worker ${workerId} created`);
    return workerId;
  }

  // Handle messages from workers
  handleWorkerMessage(workerId, message) {
    if (message.type === 'ready') {
      console.log(`✅ Worker ${workerId} is ready`);
      this.processNextTask();
      return;
    }

    if (message.success) {
      this.handleTaskCompletion(workerId, message);
    } else {
      this.handleTaskError(workerId, message);
    }
  }

  // Handle worker errors
  handleWorkerError(workerId, error) {
    const workerInfo = this.workers.get(workerId);
    if (workerInfo) {
      workerInfo.busy = false;
    }
    
    // Recreate worker if it crashed
    setTimeout(() => {
      this.createWorker();
    }, 1000);
    
    this.emit('error', { workerId, error });
  }

  // Handle worker exit
  handleWorkerExit(workerId, code) {
    this.workers.delete(workerId);
    
    // Recreate worker if it exited unexpectedly
    if (code !== 0) {
      setTimeout(() => {
        this.createWorker();
      }, 1000);
    }
  }

  // Handle task completion
  handleTaskCompletion(workerId, message) {
    const { taskId, result } = message;
    const task = this.activeTasks.get(taskId);
    
    if (task) {
      task.resolve(result);
      this.activeTasks.delete(taskId);
    }

    const workerInfo = this.workers.get(workerId);
    if (workerInfo) {
      workerInfo.busy = false;
      workerInfo.tasksCompleted++;
    }

    this.emit('taskCompleted', { workerId, taskId, result });
    this.processNextTask();
  }

  // Handle task error
  handleTaskError(workerId, message) {
    const { taskId, error } = message;
    const task = this.activeTasks.get(taskId);
    
    if (task) {
      task.reject(new Error(error));
      this.activeTasks.delete(taskId);
    }

    const workerInfo = this.workers.get(workerId);
    if (workerInfo) {
      workerInfo.busy = false;
    }

    this.emit('taskError', { workerId, taskId, error });
    this.processNextTask();
  }

  // Process next task in queue
  processNextTask() {
    if (this.taskQueue.length === 0) return;

    const workerId = this.getAvailableWorker();
    if (!workerId) return;

    const task = this.taskQueue.shift();
    this.executeTask(workerId, task);
  }

  // Get available worker
  getAvailableWorker() {
    for (const [workerId, workerInfo] of this.workers) {
      if (!workerInfo.busy) {
        return workerId;
      }
    }
    return null;
  }

  // Execute task on worker
  executeTask(workerId, task) {
    const workerInfo = this.workers.get(workerId);
    if (!workerInfo) return;

    workerInfo.busy = true;
    workerInfo.worker.postMessage({
      type: task.type,
      data: task.data,
      taskId: task.taskId
    });

    this.emit('taskStarted', { workerId, taskId: task.taskId });
  }

  // Add task to queue
  addTask(type, data) {
    return new Promise((resolve, reject) => {
      const taskId = ++this.taskIdCounter;
      const task = {
        taskId,
        type,
        data,
        resolve,
        reject,
        createdAt: Date.now()
      };

      this.taskQueue.push(task);
      this.processNextTask();
    });
  }

  // Process dataset (CPU-intensive)
  async processDataset(data) {
    return this.addTask('process_dataset', data);
  }

  // Process file data
  async processFile(fileData) {
    return this.addTask('process_file', fileData);
  }

  // Process image data
  async processImage(imageData) {
    return this.addTask('process_image', imageData);
  }

  // Optimize database query
  async optimizeQuery(queryData) {
    return this.addTask('optimize_query', queryData);
  }

  // Get worker statistics
  getStats() {
    const stats = {
      totalWorkers: this.workers.size,
      busyWorkers: 0,
      idleWorkers: 0,
      queuedTasks: this.taskQueue.length,
      activeTasks: this.activeTasks.size,
      workers: []
    };

    for (const [workerId, workerInfo] of this.workers) {
      if (workerInfo.busy) {
        stats.busyWorkers++;
      } else {
        stats.idleWorkers++;
      }

      stats.workers.push({
        workerId,
        busy: workerInfo.busy,
        tasksCompleted: workerInfo.tasksCompleted,
        uptime: Date.now() - workerInfo.createdAt
      });
    }

    return stats;
  }

  // Graceful shutdown
  async shutdown() {
    console.log('🛑 Shutting down worker manager...');
    
    // Wait for active tasks to complete
    const activeTaskPromises = Array.from(this.activeTasks.values()).map(task => 
      Promise.race([task.promise, new Promise(resolve => setTimeout(resolve, 5000))])
    );
    
    await Promise.allSettled(activeTaskPromises);
    
    // Terminate all workers
    for (const [workerId, workerInfo] of this.workers) {
      workerInfo.worker.terminate();
    }
    
    this.workers.clear();
    console.log('✅ Worker manager shut down');
  }
}

module.exports = WorkerManager;
