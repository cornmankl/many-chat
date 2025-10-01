const express = require('express');
const { PrismaClient } = require('@prisma/client');
const Redis = require('ioredis');
const { registry } = require('../utils/circuitBreaker');
const { retryManager } = require('../utils/retry');
const cache = require('../config/cache');
const logger = require('../config/logger');

const router = express.Router();
const prisma = new PrismaClient();

// Health check endpoint
router.get('/health', async (req, res) => {
  try {
    const health = {
      status: 'healthy',
      timestamp: new Date().toISOString(),
      version: process.env.npm_package_version || '1.0.0',
      environment: process.env.NODE_ENV || 'development',
      uptime: process.uptime(),
      services: {},
      metrics: {}
    };

    // Check database
    try {
      await prisma.$queryRaw`SELECT 1`;
      health.services.database = 'healthy';
    } catch (error) {
      health.services.database = 'unhealthy';
      health.status = 'degraded';
    }

    // Check Redis
    try {
      await redisClient.ping();
      health.services.redis = 'healthy';
    } catch (error) {
      health.services.redis = 'unhealthy';
      health.status = 'degraded';
    }

    // Check cache
    try {
      const cacheHealth = await cache.healthCheck();
      health.services.cache = cacheHealth.healthy ? 'healthy' : 'unhealthy';
      if (!cacheHealth.healthy) {
        health.status = 'degraded';
      }
    } catch (error) {
      health.services.cache = 'unhealthy';
      health.status = 'degraded';
    }

    // Check circuit breakers
    try {
      const circuitBreakerHealth = registry.healthCheck();
      health.services.circuitBreakers = circuitBreakerHealth.overall ? 'healthy' : 'degraded';
      health.metrics.circuitBreakers = circuitBreakerHealth;
      if (!circuitBreakerHealth.overall) {
        health.status = 'degraded';
      }
    } catch (error) {
      health.services.circuitBreakers = 'unhealthy';
      health.status = 'degraded';
    }

    // Check retry manager
    try {
      const retryHealth = retryManager.healthCheck();
      health.services.retryManager = retryHealth.healthy ? 'healthy' : 'degraded';
      health.metrics.retryManager = retryHealth.metrics;
      if (!retryHealth.healthy) {
        health.status = 'degraded';
      }
    } catch (error) {
      health.services.retryManager = 'unhealthy';
      health.status = 'degraded';
    }

    // Check memory usage
    const memoryUsage = process.memoryUsage();
    health.metrics.memory = {
      rss: formatBytes(memoryUsage.rss),
      heapTotal: formatBytes(memoryUsage.heapTotal),
      heapUsed: formatBytes(memoryUsage.heapUsed),
      external: formatBytes(memoryUsage.external),
      percentage: Math.round((memoryUsage.heapUsed / memoryUsage.heapTotal) * 100)
    };

    // Check CPU usage (simplified)
    health.metrics.cpu = {
      usage: process.cpuUsage ? Math.round(process.cpuUsage().user / 1000000) : 0
    };

    const statusCode = health.status === 'healthy' ? 200 : 503;
    res.status(statusCode).json(health);
  } catch (error) {
    logger.error('Health check failed:', error);
    res.status(500).json({
      status: 'unhealthy',
      error: error.message,
      timestamp: new Date().toISOString()
    });
  }
});

// Detailed health check with more metrics
router.get('/health/detailed', async (req, res) => {
  try {
    const detailedHealth = {
      status: 'healthy',
      timestamp: new Date().toISOString(),
      system: {},
      services: {},
      database: {},
      cache: {},
      queues: {},
      circuitBreakers: {},
      retryManager: {},
      performance: {}
    };

    // System information
    detailedHealth.system = {
      platform: process.platform,
      arch: process.arch,
      nodeVersion: process.version,
      uptime: process.uptime(),
      memoryUsage: process.memoryUsage(),
      cpuUsage: process.cpuUsage(),
      resourceUsage: process.resourceUsage ? process.resourceUsage() : null
    };

    // Database health
    try {
      const dbStart = Date.now();
      await prisma.$queryRaw`SELECT 1`;
      const dbResponseTime = Date.now() - dbStart;

      // Get database stats
      const [userCount, messageCount, botCount] = await Promise.all([
        prisma.user.count(),
        prisma.message.count(),
        prisma.bot.count()
      ]);

      detailedHealth.database = {
        status: 'healthy',
        responseTime: dbResponseTime,
        connectionCount: await getDatabaseConnectionCount(),
        stats: {
          users: userCount,
          messages: messageCount,
          bots: botCount
        },
        lastChecked: new Date().toISOString()
      };
    } catch (error) {
      detailedHealth.database = {
        status: 'unhealthy',
        error: error.message,
        lastChecked: new Date().toISOString()
      };
      detailedHealth.status = 'degraded';
    }

    // Cache health
    try {
      const cacheHealth = await cache.healthCheck();
      const cacheStats = cache.getStats();
      
      detailedHealth.cache = {
        status: cacheHealth.healthy ? 'healthy' : 'unhealthy',
        ...cacheHealth,
        stats: cacheStats,
        lastChecked: new Date().toISOString()
      };
      
      if (!cacheHealth.healthy) {
        detailedHealth.status = 'degraded';
      }
    } catch (error) {
      detailedHealth.cache = {
        status: 'unhealthy',
        error: error.message,
        lastChecked: new Date().toISOString()
      };
      detailedHealth.status = 'degraded';
    }

    // Queue health
    try {
      const { queues } = require('../config/queue');
      const queueStats = {};
      
      for (const [queueName, queue] of Object.entries(queues)) {
        const [waiting, active, completed, failed] = await Promise.all([
          queue.getWaiting(),
          queue.getActive(),
          queue.getCompleted(),
          queue.getFailed()
        ]);

        queueStats[queueName] = {
          waiting: waiting.length,
          active: active.length,
          completed: completed.length,
          failed: failed.length,
          isPaused: await queue.isPaused()
        };
      }

      detailedHealth.queues = {
        status: 'healthy',
        stats: queueStats,
        lastChecked: new Date().toISOString()
      };
    } catch (error) {
      detailedHealth.queues = {
        status: 'unhealthy',
        error: error.message,
        lastChecked: new Date().toISOString()
      };
      detailedHealth.status = 'degraded';
    }

    // Circuit breakers health
    try {
      const circuitBreakerHealth = registry.healthCheck();
      const circuitBreakerMetrics = registry.getAllMetrics();
      
      detailedHealth.circuitBreakers = {
        status: circuitBreakerHealth.overall ? 'healthy' : 'degraded',
        health: circuitBreakerHealth,
        metrics: circuitBreakerMetrics,
        lastChecked: new Date().toISOString()
      };
      
      if (!circuitBreakerHealth.overall) {
        detailedHealth.status = 'degraded';
      }
    } catch (error) {
      detailedHealth.circuitBreakers = {
        status: 'unhealthy',
        error: error.message,
        lastChecked: new Date().toISOString()
      };
      detailedHealth.status = 'degraded';
    }

    // Retry manager health
    try {
      const retryHealth = retryManager.healthCheck();
      
      detailedHealth.retryManager = {
        status: retryHealth.healthy ? 'healthy' : 'degraded',
        health: retryHealth,
        lastChecked: new Date().toISOString()
      };
      
      if (!retryHealth.healthy) {
        detailedHealth.status = 'degraded';
      }
    } catch (error) {
      detailedHealth.retryManager = {
        status: 'unhealthy',
        error: error.message,
        lastChecked: new Date().toISOString()
      };
      detailedHealth.status = 'degraded';
    }

    // Performance metrics
    detailedHealth.performance = {
      memory: {
        rss: formatBytes(process.memoryUsage().rss),
        heapTotal: formatBytes(process.memoryUsage().heapTotal),
        heapUsed: formatBytes(process.memoryUsage().heapUsed),
        external: formatBytes(process.memoryUsage().external),
        percentage: Math.round((process.memoryUsage().heapUsed / process.memoryUsage().heapTotal) * 100)
      },
      cpu: {
        usage: process.cpuUsage ? Math.round(process.cpuUsage().user / 1000000) : 0
      },
      uptime: {
        seconds: process.uptime(),
        formatted: formatUptime(process.uptime())
      },
      eventLoop: {
        delay: await getEventLoopDelay()
      }
    };

    const statusCode = detailedHealth.status === 'healthy' ? 200 : 503;
    res.status(statusCode).json(detailedHealth);
  } catch (error) {
    logger.error('Detailed health check failed:', error);
    res.status(500).json({
      status: 'unhealthy',
      error: error.message,
      timestamp: new Date().toISOString()
    });
  }
});

// Metrics endpoint for Prometheus
router.get('/metrics', async (req, res) => {
  try {
    const metrics = [];
    
    // System metrics
    const memoryUsage = process.memoryUsage();
    metrics.push(`# HELP node_memory_usage_bytes Memory usage in bytes`);
    metrics.push(`# TYPE node_memory_usage_bytes gauge`);
    metrics.push(`node_memory_usage_bytes{type="rss"} ${memoryUsage.rss}`);
    metrics.push(`node_memory_usage_bytes{type="heap_total"} ${memoryUsage.heapTotal}`);
    metrics.push(`node_memory_usage_bytes{type="heap_used"} ${memoryUsage.heapUsed}`);
    metrics.push(`node_memory_usage_bytes{type="external"} ${memoryUsage.external}`);
    
    // Uptime metric
    metrics.push(`# HELP node_process_uptime_seconds Process uptime in seconds`);
    metrics.push(`# TYPE node_process_uptime_seconds counter`);
    metrics.push(`node_process_uptime_seconds ${process.uptime()}`);
    
    // Database metrics
    try {
      const [userCount, messageCount, botCount] = await Promise.all([
        prisma.user.count(),
        prisma.message.count(),
        prisma.bot.count()
      ]);
      
      metrics.push(`# HELP database_entities_total Total number of database entities`);
      metrics.push(`# TYPE database_entities_total gauge`);
      metrics.push(`database_entities_total{entity="users"} ${userCount}`);
      metrics.push(`database_entities_total{entity="messages"} ${messageCount}`);
      metrics.push(`database_entities_total{entity="bots"} ${botCount}`);
    } catch (error) {
      logger.error('Failed to get database metrics:', error);
    }
    
    // Cache metrics
    try {
      const cacheStats = cache.getStats();
      metrics.push(`# HELP cache_operations_total Total cache operations`);
      metrics.push(`# TYPE cache_operations_total counter`);
      metrics.push(`cache_operations_total{type="hits"} ${cacheStats.hits}`);
      metrics.push(`cache_operations_total{type="misses"} ${cacheStats.misses}`);
      metrics.push(`cache_operations_total{type="errors"} ${cacheStats.errors}`);
      
      metrics.push(`# HELP cache_hit_rate Cache hit rate percentage`);
      metrics.push(`# TYPE cache_hit_rate gauge`);
      metrics.push(`cache_hit_rate ${cacheStats.hitRate}`);
    } catch (error) {
      logger.error('Failed to get cache metrics:', error);
    }
    
    // Circuit breaker metrics
    try {
      const circuitBreakerMetrics = registry.getAllMetrics();
      
      for (const [name, metrics] of Object.entries(circuitBreakerMetrics)) {
        metrics.push(`# HELP circuit_breaker_requests_total Total requests per circuit breaker`);
        metrics.push(`# TYPE circuit_breaker_requests_total counter`);
        metrics.push(`circuit_breaker_requests_total{name="${name}"} ${metrics.requests}`);
        
        metrics.push(`# HELP circuit_breaker_success_rate Success rate per circuit breaker`);
        metrics.push(`# TYPE circuit_breaker_success_rate gauge`);
        metrics.push(`circuit_breaker_success_rate{name="${name}"} ${metrics.successRate}`);
        
        metrics.push(`# HELP circuit_breaker_failures_total Total failures per circuit breaker`);
        metrics.push(`# TYPE circuit_breaker_failures_total counter`);
        metrics.push(`circuit_breaker_failures_total{name="${name}"} ${metrics.failures}`);
      }
    } catch (error) {
      logger.error('Failed to get circuit breaker metrics:', error);
    }
    
    // Retry manager metrics
    try {
      const retryMetrics = retryManager.getMetrics();
      metrics.push(`# HELP retry_operations_total Total retry operations`);
      metrics.push(`# TYPE retry_operations_total counter`);
      metrics.push(`retry_operations_total{type="total"} ${retryMetrics.totalRetries}`);
      metrics.push(`retry_operations_total{type="successful"} ${retryMetrics.successfulRetries}`);
      metrics.push(`retry_operations_total{type="failed"} ${retryMetrics.failedRetries}`);
      
      metrics.push(`# HELP retry_success_rate Retry success rate percentage`);
      metrics.push(`# TYPE retry_success_rate gauge`);
      metrics.push(`retry_success_rate ${retryMetrics.successRate}`);
    } catch (error) {
      logger.error('Failed to get retry metrics:', error);
    }
    
    // Queue metrics
    try {
      const { queues } = require('../config/queue');
      
      for (const [queueName, queue] of Object.entries(queues)) {
        const [waiting, active, completed, failed] = await Promise.all([
          queue.getWaiting(),
          queue.getActive(),
          queue.getCompleted(),
          queue.getFailed()
        ]);
        
        metrics.push(`# HELP queue_jobs_total Total jobs per queue`);
        metrics.push(`# TYPE queue_jobs_total gauge`);
        metrics.push(`queue_jobs_total{queue="${queueName}", status="waiting"} ${waiting.length}`);
        metrics.push(`queue_jobs_total{queue="${queueName}", status="active"} ${active.length}`);
        metrics.push(`queue_jobs_total{queue="${queueName}", status="completed"} ${completed.length}`);
        metrics.push(`queue_jobs_total{queue="${queueName}", status="failed"} ${failed.length}`);
      }
    } catch (error) {
      logger.error('Failed to get queue metrics:', error);
    }
    
    res.set('Content-Type', 'text/plain');
    res.send(metrics.join('\n'));
  } catch (error) {
    logger.error('Metrics endpoint failed:', error);
    res.status(500).send('Error generating metrics');
  }
});

// Readiness probe
router.get('/ready', async (req, res) => {
  try {
    const checks = {
      database: false,
      redis: false,
      cache: false,
      queues: false
    };

    // Check database
    try {
      await prisma.$queryRaw`SELECT 1`;
      checks.database = true;
    } catch (error) {
      logger.warn('Database not ready:', error.message);
    }

    // Check Redis
    try {
      await redisClient.ping();
      checks.redis = true;
    } catch (error) {
      logger.warn('Redis not ready:', error.message);
    }

    // Check cache
    try {
      const cacheHealth = await cache.healthCheck();
      checks.cache = cacheHealth.healthy;
    } catch (error) {
      logger.warn('Cache not ready:', error.message);
    }

    // Check queues
    try {
      const { queues } = require('../config/queue');
      for (const [queueName, queue] of Object.entries(queues)) {
        await queue.getWaiting(); // Simple check
      }
      checks.queues = true;
    } catch (error) {
      logger.warn('Queues not ready:', error.message);
    }

    const allReady = Object.values(checks).every(check => check);
    const statusCode = allReady ? 200 : 503;

    res.status(statusCode).json({
      ready: allReady,
      checks,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    logger.error('Readiness check failed:', error);
    res.status(500).json({
      ready: false,
      error: error.message,
      timestamp: new Date().toISOString()
    });
  }
});

// Liveness probe
router.get('/live', (req, res) => {
  res.json({
    alive: true,
    timestamp: new Date().toISOString(),
    uptime: process.uptime()
  });
});

// Helper functions
function formatBytes(bytes) {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

function formatUptime(seconds) {
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);
  
  return `${days}d ${hours}h ${minutes}m ${secs}s`;
}

async function getDatabaseConnectionCount() {
  try {
    // This would typically query the database for actual connection count
    // For now, return a placeholder
    return 1;
  } catch (error) {
    return 0;
  }
}

async function getEventLoopDelay() {
  return new Promise((resolve) => {
    const start = Date.now();
    setImmediate(() => {
      const delay = Date.now() - start;
      resolve(delay);
    });
  });
}

// Redis client for health checks
const redisClient = new Redis({
  host: process.env.REDIS_HOST || 'localhost',
  port: process.env.REDIS_PORT || 6379,
  password: process.env.REDIS_PASSWORD,
  retryDelayOnFailover: 100,
  maxRetriesPerRequest: 1,
  lazyConnect: true
});

module.exports = router;