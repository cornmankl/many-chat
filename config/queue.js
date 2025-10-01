const Queue = require('bull');
const Redis = require('ioredis');
const path = require('path');
const { logger } = require('./logger');
const { createCircuitBreaker } = require('../utils/circuitBreaker');

// Redis configuration for cluster
const redisConfig = {
  host: process.env.REDIS_HOST || 'localhost',
  port: parseInt(process.env.REDIS_PORT || '6379'),
  password: process.env.REDIS_PASSWORD || undefined,
  db: parseInt(process.env.REDIS_DB || '0'),
  retryDelayOnFailover: 100,
  connectTimeout: 10000,
  commandTimeout: 5000,
  lazyConnect: true,
  retryStrategy: (times) => {
    const delay = Math.min(times * 50, 2000);
    return delay;
  }
};

// Redis configuration for Bull queues (without problematic options)
const bullRedisConfig = {
  host: process.env.REDIS_HOST || 'localhost',
  port: parseInt(process.env.REDIS_PORT || '6379'),
  password: process.env.REDIS_PASSWORD || undefined,
  db: parseInt(process.env.REDIS_DB || '0'),
  retryDelayOnFailover: 100,
  connectTimeout: 10000,
  commandTimeout: 5000,
  lazyConnect: true,
  retryStrategy: (times) => {
    const delay = Math.min(times * 50, 2000);
    return delay;
  }
};

// Circuit breaker for Redis operations
const redisCircuitBreaker = createCircuitBreaker(
  () => Promise.resolve(),
  {
    failureThreshold: 5,
    resetTimeout: 30000,
    monitoringPeriod: 10000
  }
);

// Queue configuration with priority and rate limiting
const queueConfig = {
  critical: {
    defaultJobOptions: {
      priority: 10,
      removeOnComplete: 100,
      removeOnFail: 50,
      attempts: 5,
      backoff: {
        type: 'exponential',
        delay: 2000,
      },
    },
    settings: {
      maxPriority: 10,
      concurrency: 1,
      rateLimit: {
        max: 10,
        duration: 1000
      }
    }
  },
  high: {
    defaultJobOptions: {
      priority: 8,
      removeOnComplete: 200,
      removeOnFail: 100,
      attempts: 3,
      backoff: {
        type: 'exponential',
        delay: 1000,
      },
    },
    settings: {
      maxPriority: 8,
      concurrency: 2,
      rateLimit: {
        max: 20,
        duration: 1000
      }
    }
  },
  normal: {
    defaultJobOptions: {
      priority: 5,
      removeOnComplete: 500,
      removeOnFail: 200,
      attempts: 2,
      backoff: {
        type: 'exponential',
        delay: 500,
      },
    },
    settings: {
      maxPriority: 5,
      concurrency: 5,
      rateLimit: {
        max: 50,
        duration: 1000
      }
    }
  },
  low: {
    defaultJobOptions: {
      priority: 1,
      removeOnComplete: 1000,
      removeOnFail: 500,
      attempts: 1,
      backoff: {
        type: 'fixed',
        delay: 2000,
      },
    },
    settings: {
      maxPriority: 1,
      concurrency: 10,
      rateLimit: {
        max: 100,
        duration: 1000
      }
    }
  },
  ai: {
    defaultJobOptions: {
      priority: 7,
      removeOnComplete: 300,
      removeOnFail: 150,
      attempts: 3,
      backoff: {
        type: 'exponential',
        delay: 1000,
      },
    },
    settings: {
      maxPriority: 7,
      concurrency: 3,
      rateLimit: {
        max: 30,
        duration: 1000
      }
    }
  },
  session: {
    defaultJobOptions: {
      priority: 6,
      removeOnComplete: 400,
      removeOnFail: 200,
      attempts: 2,
      backoff: {
        type: 'exponential',
        delay: 500,
      },
    },
    settings: {
      maxPriority: 6,
      concurrency: 4,
      rateLimit: {
        max: 40,
        duration: 1000
      }
    }
  },
  analytics: {
    defaultJobOptions: {
      priority: 3,
      removeOnComplete: 800,
      removeOnFail: 400,
      attempts: 1,
      backoff: {
        type: 'fixed',
        delay: 1000,
      },
    },
    settings: {
      maxPriority: 3,
      concurrency: 8,
      rateLimit: {
        max: 80,
        duration: 1000
      }
    }
  },
  maintenance: {
    defaultJobOptions: {
      priority: 2,
      removeOnComplete: 1000,
      removeOnFail: 500,
      attempts: 1,
      backoff: {
        type: 'fixed',
        delay: 5000,
      },
    },
    settings: {
      maxPriority: 2,
      concurrency: 2,
      rateLimit: {
        max: 10,
        duration: 1000
      }
    }
  },
  media: {
    defaultJobOptions: {
      priority: 4,
      removeOnComplete: 600,
      removeOnFail: 300,
      attempts: 2,
      backoff: {
        type: 'exponential',
        delay: 2000,
      },
    },
    settings: {
      maxPriority: 4,
      concurrency: 6,
      rateLimit: {
        max: 60,
        duration: 1000
      }
    }
  },
  notifications: {
    defaultJobOptions: {
      priority: 9,
      removeOnComplete: 100,
      removeOnFail: 50,
      attempts: 5,
      backoff: {
        type: 'exponential',
        delay: 1000,
      },
    },
    settings: {
      maxPriority: 9,
      concurrency: 1,
      rateLimit: {
        max: 15,
        duration: 1000
      }
    }
  }
};

// Create Redis connection
const redis = new Redis(redisConfig);

// Create queues
const queues = {};

Object.keys(queueConfig).forEach(queueName => {
  const config = queueConfig[queueName];

  queues[queueName] = new Queue(queueName, {
    redis: bullRedisConfig,
    defaultJobOptions: config.defaultJobOptions
  });

  // Set concurrency
  queues[queueName].process(config.settings.concurrency, async (job) => {
    return await processJob(queueName, job);
  });

  // Set rate limiting
  if (config.settings.rateLimit) {
    queues[queueName].add('rate-limit-check', {}, {
      repeat: { every: config.settings.rateLimit.duration },
      removeOnComplete: 1,
      removeOnFail: 1
    });
  }

  logger.info(`Queue ${queueName} initialized`, {
    concurrency: config.settings.concurrency,
    rateLimit: config.settings.rateLimit
  });
});

// Process job function
async function processJob(queueName, job) {
  const startTime = Date.now();

  try {
    logger.info(`Processing job in queue ${queueName}`, {
      jobId: job.id,
      data: job.data
    });

    // Update metrics
    updateMetrics(queueName, 'processing');

    let result;

    switch (queueName) {
      case 'critical':
        result = await processCriticalJob(job);
        break;
      case 'high':
        result = await processHighPriorityJob(job);
        break;
      case 'normal':
        result = await processNormalJob(job);
        break;
      case 'low':
        result = await processLowPriorityJob(job);
        break;
      case 'ai':
        result = await processAIJob(job);
        break;
      case 'session':
        result = await processSessionJob(job);
        break;
      case 'analytics':
        result = await processAnalyticsJob(job);
        break;
      case 'maintenance':
        result = await processMaintenanceJob(job);
        break;
      case 'media':
        result = await processMediaJob(job);
        break;
      case 'notifications':
        result = await processNotificationJob(job);
        break;
      default:
        throw new Error(`Unknown queue: ${queueName}`);
    }

    const processingTime = Date.now() - startTime;
    recordProcessingTime(queueName, processingTime);
    updateMetrics(queueName, 'completed');

    logger.info(`Job completed in queue ${queueName}`, {
      jobId: job.id,
      processingTime
    });

    return result;

  } catch (error) {
    const processingTime = Date.now() - startTime;
    recordProcessingTime(queueName, processingTime);
    updateMetrics(queueName, 'failed');

    logger.error(`Job failed in queue ${queueName}`, {
      jobId: job.id,
      error: error.message,
      processingTime
    });

    throw error;
  }
}

// Job processing functions
async function processCriticalJob(job) {
  // Critical jobs like payment processing, user authentication
  logger.info('Processing critical job', { jobId: job.id });
  return { status: 'completed', type: 'critical' };
}

async function processHighPriorityJob(job) {
  // High priority jobs like real-time messaging, urgent notifications
  logger.info('Processing high priority job', { jobId: job.id });
  return { status: 'completed', type: 'high' };
}

async function processNormalJob(job) {
  // Normal jobs like regular message processing
  logger.info('Processing normal job', { jobId: job.id });
  return { status: 'completed', type: 'normal' };
}

async function processLowPriorityJob(job) {
  // Low priority jobs like analytics, reporting
  logger.info('Processing low priority job', { jobId: job.id });
  return { status: 'completed', type: 'low' };
}

async function processAIJob(job) {
  // AI processing jobs
  logger.info('Processing AI job', { jobId: job.id });
  return { status: 'completed', type: 'ai' };
}

async function processSessionJob(job) {
  // Session management jobs
  logger.info('Processing session job', { jobId: job.id });
  return { status: 'completed', type: 'session' };
}

async function processAnalyticsJob(job) {
  // Analytics processing jobs
  logger.info('Processing analytics job', { jobId: job.id });
  return { status: 'completed', type: 'analytics' };
}

async function processMaintenanceJob(job) {
  // Maintenance jobs
  logger.info('Processing maintenance job', { jobId: job.id });
  return { status: 'completed', type: 'maintenance' };
}

async function processMediaJob(job) {
  // Media processing jobs
  logger.info('Processing media job', { jobId: job.id });
  return { status: 'completed', type: 'media' };
}

async function processNotificationJob(job) {
  // Notification jobs
  logger.info('Processing notification job', { jobId: job.id });
  return { status: 'completed', type: 'notification' };
}

// Metrics tracking
const metrics = {
  totalProcessed: 0,
  totalFailed: 0,
  processingTimes: {},
  queueDepths: {}
};

function updateMetrics(queueName, status) {
  if (status === 'completed') {
    metrics.totalProcessed++;
  } else if (status === 'failed') {
    metrics.totalFailed++;
  }

  if (!metrics.processingTimes[queueName]) {
    metrics.processingTimes[queueName] = [];
  }
}

function recordProcessingTime(queueName, time) {
  if (!metrics.processingTimes[queueName]) {
    metrics.processingTimes[queueName] = [];
  }
  metrics.processingTimes[queueName].push(time);

  // Keep only last 100 processing times
  if (metrics.processingTimes[queueName].length > 100) {
    metrics.processingTimes[queueName] = metrics.processingTimes[queueName].slice(-100);
  }
}

// Queue processor class
class QueueProcessor {
  constructor() {
    this.queues = queues;
    this.metrics = metrics;
  }

  async addJob(queueName, jobData, options = {}) {
    if (!this.queues[queueName]) {
      throw new Error(`Queue ${queueName} does not exist`);
    }

    const config = queueConfig[queueName];
    const jobOptions = {
      ...config.defaultJobOptions,
      ...options,
      priority: options.priority || config.defaultJobOptions.priority
    };

    const job = await this.queues[queueName].add(jobData, jobOptions);

    logger.info(`Job added to queue ${queueName}`, {
      jobId: job.id,
      priority: jobOptions.priority
    });

    return job;
  }

  async getQueueStats(queueName) {
    if (!this.queues[queueName]) {
      throw new Error(`Queue ${queueName} does not exist`);
    }

    const queue = this.queues[queueName];
    const waiting = await queue.getWaiting();
    const active = await queue.getActive();
    const completed = await queue.getCompleted();
    const failed = await queue.getFailed();

    const avgProcessingTime = metrics.processingTimes[queueName]
      ? metrics.processingTimes[queueName].reduce((a, b) => a + b, 0) / metrics.processingTimes[queueName].length
      : 0;

    return {
      waiting: waiting.length,
      active: active.length,
      completed: completed.length,
      failed: failed.length,
      avgProcessingTime: Math.round(avgProcessingTime),
      successRate: completed.length + failed.length > 0
        ? (completed.length / (completed.length + failed.length)) * 100
        : 0
    };
  }

  async getAllQueueStats() {
    const stats = {};
    for (const queueName of Object.keys(this.queues)) {
      stats[queueName] = await this.getQueueStats(queueName);
    }
    return stats;
  }

  async healthCheck() {
    const health = {
      status: 'healthy',
      queues: {},
      redis: 'connected',
      timestamp: new Date().toISOString()
    };

    try {
      // Check Redis connection
      await redis.ping();
    } catch (error) {
      health.redis = 'disconnected';
      health.status = 'unhealthy';
    }

    // Check each queue
    for (const queueName of Object.keys(this.queues)) {
      try {
        const stats = await this.getQueueStats(queueName);
        health.queues[queueName] = {
          status: 'healthy',
          ...stats
        };
      } catch (error) {
        health.queues[queueName] = {
          status: 'unhealthy',
          error: error.message
        };
        health.status = 'unhealthy';
      }
    }

    return health;
  }
}

// Create queue processor instance
const queueProcessor = new QueueProcessor();

// Start monitoring
function startMonitoring() {
  setInterval(async () => {
    try {
      await updateMetrics();
    } catch (error) {
      logger.error('Error updating metrics', { error: error.message });
    }
  }, 30000); // Every 30 seconds
}

async function updateMetrics() {
  for (const queueName of Object.keys(queues)) {
    const queue = queues[queueName];
    const waiting = await queue.getWaiting();
    const active = await queue.getActive();

    metrics.queueDepths[queueName] = {
      waiting: waiting.length,
      active: active.length
    };
  }
}

// Start monitoring
startMonitoring();

module.exports = {
  queues,
  queueProcessor,
  redis,
  redisCircuitBreaker,
  queueConfig,
  metrics
};
