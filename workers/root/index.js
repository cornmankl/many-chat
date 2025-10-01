const { Worker, isMainThread, parentPort, workerData } = require('worker_threads');
const path = require('path');
const os = require('os');

if (isMainThread) {
  // Main thread - worker coordinator
  class WorkerCoordinator {
    constructor() {
      this.workers = new Map();
      this.taskQueue = [];
      this.maxWorkers = Math.min(os.cpus().length, 4);
      this.initializeWorkers();
    }

    initializeWorkers() {
      console.log(`Initializing ${this.maxWorkers} workers...`);
      
      for (let i = 0; i < this.maxWorkers; i++) {
        const worker = new Worker(__filename, {
          workerData: { workerId: i }
        });

        worker.on('message', (message) => {
          this.handleWorkerMessage(worker, message);
        });

        worker.on('error', (error) => {
          console.error(`Worker ${i} error:`, error);
          this.restartWorker(i);
        });

        worker.on('exit', (code) => {
          if (code !== 0) {
            console.log(`Worker ${i} exited with code ${code}`);
            this.restartWorker(i);
          }
        });

        this.workers.set(i, {
          worker,
          busy: false,
          currentTask: null,
          startTime: null
        });

        console.log(`Worker ${i} initialized`);
      }
    }

    restartWorker(workerId) {
      console.log(`Restarting worker ${workerId}...`);
      
      if (this.workers.has(workerId)) {
        const oldWorker = this.workers.get(workerId).worker;
        oldWorker.removeAllListeners();
        oldWorker.terminate();
      }

      const worker = new Worker(__filename, {
        workerData: { workerId }
      });

      worker.on('message', (message) => {
        this.handleWorkerMessage(worker, message);
      });

      worker.on('error', (error) => {
        console.error(`Worker ${workerId} error after restart:`, error);
        setTimeout(() => this.restartWorker(workerId), 5000);
      });

      worker.on('exit', (code) => {
        if (code !== 0) {
          console.log(`Worker ${workerId} exited with code ${code} after restart`);
          setTimeout(() => this.restartWorker(workerId), 5000);
        }
      });

      this.workers.set(workerId, {
        worker,
        busy: false,
        currentTask: null,
        startTime: null
      });
    }

    handleWorkerMessage(worker, message) {
      const workerEntry = Array.from(this.workers.entries())
        .find(([_, w]) => w.worker === worker);

      if (!workerEntry) return;

      const [workerId, workerData] = workerEntry;

      switch (message.type) {
        case 'task-completed':
          console.log(`Worker ${workerId} completed task ${message.taskId}`);
          workerData.busy = false;
          workerData.currentTask = null;
          workerData.startTime = null;
          
          // Notify parent process
          if (parentPort) {
            parentPort.postMessage({
              type: 'task-completed',
              workerId,
              taskId: message.taskId,
              result: message.result,
              duration: message.duration
            });
          }
          
          this.processQueue();
          break;

        case 'task-failed':
          console.error(`Worker ${workerId} failed task ${message.taskId}:`, message.error);
          workerData.busy = false;
          workerData.currentTask = null;
          workerData.startTime = null;
          
          // Notify parent process
          if (parentPort) {
            parentPort.postMessage({
              type: 'task-failed',
              workerId,
              taskId: message.taskId,
              error: message.error,
              duration: message.duration
            });
          }
          
          this.processQueue();
          break;

        case 'worker-ready':
          console.log(`Worker ${workerId} is ready`);
          this.processQueue();
          break;

        default:
          console.log(`Unknown message from worker ${workerId}:`, message);
      }
    }

    addTask(task) {
      const taskId = `task_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      const taskWithId = { ...task, taskId, createdAt: Date.now() };
      
      this.taskQueue.push(taskWithId);
      console.log(`Task ${taskId} added to queue`);
      
      this.processQueue();
      return taskId;
    }

    processQueue() {
      if (this.taskQueue.length === 0) return;

      const availableWorker = Array.from(this.workers.entries())
        .find(([_, workerData]) => !workerData.busy);

      if (!availableWorker) return;

      const [workerId, workerData] = availableWorker;
      const task = this.taskQueue.shift();

      workerData.busy = true;
      workerData.currentTask = task;
      workerData.startTime = Date.now();

      console.log(`Assigning task ${task.taskId} to worker ${workerId}`);
      
      workerData.worker.postMessage({
        type: 'execute-task',
        task
      });
    }

    getWorkerStatus() {
      const status = {};
      this.workers.forEach((workerData, workerId) => {
        status[workerId] = {
          busy: workerData.busy,
          currentTask: workerData.currentTask?.taskId,
          startTime: workerData.startTime,
          uptime: workerData.startTime ? Date.now() - workerData.startTime : 0
        };
      });
      return status;
    }

    getQueueStatus() {
      return {
        queueLength: this.taskQueue.length,
        activeWorkers: Array.from(this.workers.values()).filter(w => w.busy).length,
        totalWorkers: this.workers.size
      };
    }
  }

  // Start the coordinator
  const coordinator = new WorkerCoordinator();

  // Handle messages from parent process
  if (parentPort) {
    parentPort.on('message', (message) => {
      switch (message.type) {
        case 'add-task':
          const taskId = coordinator.addTask(message.task);
          parentPort.postMessage({
            type: 'task-queued',
            taskId
          });
          break;

        case 'get-status':
          parentPort.postMessage({
            type: 'status',
            workerStatus: coordinator.getWorkerStatus(),
            queueStatus: coordinator.getQueueStatus()
          });
          break;

        default:
          console.log('Unknown message from parent:', message);
      }
    });
  }

  console.log('Worker coordinator started');

} else {
  // Worker thread
  const { workerId } = workerData;
  
  console.log(`Worker ${workerId} started`);

  // Task handlers
  const taskHandlers = {
    'whatsapp-send': async (task) => {
      // Simulate WhatsApp message sending
      await new Promise(resolve => setTimeout(resolve, 1000 + Math.random() * 2000));
      
      if (Math.random() < 0.1) { // 10% chance of failure
        throw new Error('Failed to send WhatsApp message');
      }

      return {
        success: true,
        messageId: `msg_${Date.now()}`,
        recipient: task.data.to,
        timestamp: new Date().toISOString()
      };
    },

    'ai-process': async (task) => {
      // Simulate AI processing
      await new Promise(resolve => setTimeout(resolve, 500 + Math.random() * 1500));
      
      return {
        success: true,
        response: `AI processed: ${task.data.message}`,
        confidence: 0.85 + Math.random() * 0.15,
        timestamp: new Date().toISOString()
      };
    },

    'webhook-trigger': async (task) => {
      // Simulate webhook triggering
      await new Promise(resolve => setTimeout(resolve, 200 + Math.random() * 800));
      
      return {
        success: true,
        webhookId: task.data.webhookId,
        event: task.data.event,
        timestamp: new Date().toISOString()
      };
    },

    'database-operation': async (task) => {
      // Simulate database operation
      await new Promise(resolve => setTimeout(resolve, 100 + Math.random() * 400));
      
      return {
        success: true,
        operation: task.data.operation,
        affectedRows: Math.floor(Math.random() * 10) + 1,
        timestamp: new Date().toISOString()
      };
    }
  };

  // Handle messages from coordinator
  parentPort.on('message', async (message) => {
    try {
      switch (message.type) {
        case 'execute-task':
          const { task } = message;
          const startTime = Date.now();
          
          console.log(`Worker ${workerId} executing task ${task.taskId}: ${task.type}`);
          
          const handler = taskHandlers[task.type];
          if (!handler) {
            throw new Error(`No handler for task type: ${task.type}`);
          }

          const result = await handler(task);
          const duration = Date.now() - startTime;

          parentPort.postMessage({
            type: 'task-completed',
            taskId: task.taskId,
            result,
            duration
          });
          break;

        default:
          console.log(`Worker ${workerId} received unknown message:`, message);
      }
    } catch (error) {
      console.error(`Worker ${workerId} error:`, error);
      
      parentPort.postMessage({
        type: 'task-failed',
        taskId: message.task?.taskId,
        error: error.message,
        duration: Date.now() - (message.task?.startTime || Date.now())
      });
    }
  });

  // Signal readiness
  parentPort.postMessage({ type: 'worker-ready' });
}