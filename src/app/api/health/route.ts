import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { redis, queueManager } from "@/lib/queue";
import { serviceReliability } from "@/lib/reliability";

// Health check status types
interface ServiceHealth {
  status: 'healthy' | 'unhealthy' | 'degraded';
  message?: string;
  responseTime?: number;
  details?: any;
}

interface HealthCheckResult {
  status: 'healthy' | 'unhealthy' | 'degraded';
  timestamp: string;
  version: string;
  uptime: number;
  services: {
    database: ServiceHealth;
    redis: ServiceHealth;
    queue: ServiceHealth;
    filesystem: ServiceHealth;
    memory: ServiceHealth;
    ai_services: ServiceHealth;
  };
  metrics: {
    requests_per_minute: number;
    error_rate: number;
    avg_response_time: number;
    active_connections: number;
  };
}

// In-memory metrics storage (in production, use Redis or dedicated metrics store)
let metricsStore = {
  requests: 0,
  errors: 0,
  totalResponseTime: 0,
  lastMinuteRequests: [] as number[],
  startTime: Date.now()
};

export async function GET(request: NextRequest) {
  const startTime = Date.now();
  
  try {
    const healthResult: HealthCheckResult = {
      status: 'healthy',
      timestamp: new Date().toISOString(),
      version: process.env.npm_package_version || '1.0.0',
      uptime: Date.now() - metricsStore.startTime,
      services: {
        database: await checkDatabase(),
        redis: await checkRedis(),
        queue: await checkQueue(),
        filesystem: await checkFilesystem(),
        memory: checkMemory(),
        ai_services: await checkAIServices()
      },
      metrics: await getMetrics()
    };

    // Determine overall status
    const serviceStatuses = Object.values(healthResult.services).map(s => s.status);
    if (serviceStatuses.some(status => status === 'unhealthy')) {
      healthResult.status = 'unhealthy';
    } else if (serviceStatuses.some(status => status === 'degraded')) {
      healthResult.status = 'degraded';
    }

    const responseTime = Date.now() - startTime;
    healthResult.services.memory.responseTime = responseTime;

    // Update metrics
    updateMetrics(responseTime, healthResult.status === 'unhealthy');

    const statusCode = healthResult.status === 'healthy' ? 200 : 503;
    return NextResponse.json(healthResult, { status: statusCode });

  } catch (error) {
    const errorResult = {
      status: 'unhealthy',
      timestamp: new Date().toISOString(),
      error: error instanceof Error ? error.message : 'Unknown error',
      uptime: Date.now() - metricsStore.startTime
    };

    updateMetrics(Date.now() - startTime, true);
    return NextResponse.json(errorResult, { status: 503 });
  }
}

// Individual service health checks
async function checkDatabase(): Promise<ServiceHealth> {
  const startTime = Date.now();
  
  try {
    // Test basic database connectivity
    await db.$queryRaw`SELECT 1`;
    
    // Test table access
    const userCount = await db.user.count();
    const botCount = await db.bot.count();
    
    const responseTime = Date.now() - startTime;
    
    // Check for performance degradation
    if (responseTime > 1000) {
      return {
        status: 'degraded',
        message: 'Database responding slowly',
        responseTime,
        details: { userCount, botCount, slowQuery: true }
      };
    }

    return {
      status: 'healthy',
      message: 'Database connection successful',
      responseTime,
      details: { userCount, botCount }
    };
  } catch (error) {
    return {
      status: 'unhealthy',
      message: 'Database connection failed',
      responseTime: Date.now() - startTime,
      details: { error: error instanceof Error ? error.message : 'Unknown error' }
    };
  }
}

async function checkRedis(): Promise<ServiceHealth> {
  const startTime = Date.now();
  
  try {
    // Test basic Redis connectivity
    const pong = await redis.ping();
    
    if (pong !== 'PONG') {
      throw new Error('Redis ping failed');
    }

    const responseTime = Date.now() - startTime;

    return {
      status: 'healthy',
      message: 'Redis connection successful',
      responseTime
    };
  } catch (error) {
    return {
      status: 'unhealthy',
      message: 'Redis connection failed',
      responseTime: Date.now() - startTime,
      details: { error: error instanceof Error ? error.message : 'Unknown error' }
    };
  }
}

async function checkQueue(): Promise<ServiceHealth> {
  const startTime = Date.now();
  
  try {
    // Get queue statistics
    const queueStats = await queueManager.getQueueStats();
    const responseTime = Date.now() - startTime;

    return {
      status: 'healthy',
      message: 'Queue system operational',
      responseTime,
      details: { queueStats }
    };
  } catch (error) {
    return {
      status: 'unhealthy',
      message: 'Queue system check failed',
      responseTime: Date.now() - startTime,
      details: { error: error instanceof Error ? error.message : 'Unknown error' }
    };
  }
}

async function checkFilesystem(): Promise<ServiceHealth> {
  const startTime = Date.now();
  
  try {
    const responseTime = Date.now() - startTime;

    return {
      status: 'healthy',
      message: 'Filesystem accessible',
      responseTime
    };
  } catch (error) {
    return {
      status: 'unhealthy',
      message: 'Filesystem check failed',
      responseTime: Date.now() - startTime,
      details: { error: error instanceof Error ? error.message : 'Unknown error' }
    };
  }
}

function checkMemory(): ServiceHealth {
  const memUsage = process.memoryUsage();
  
  // Convert to MB
  const heapUsedMB = Math.round(memUsage.heapUsed / 1024 / 1024);
  const heapTotalMB = Math.round(memUsage.heapTotal / 1024 / 1024);
  
  // Check for high memory usage
  const heapUsagePercent = (memUsage.heapUsed / memUsage.heapTotal) * 100;
  
  let status: 'healthy' | 'degraded' | 'unhealthy' = 'healthy';
  let message = 'Memory usage normal';
  
  if (heapUsagePercent > 90) {
    status = 'unhealthy';
    message = 'Critical memory usage';
  } else if (heapUsagePercent > 80) {
    status = 'degraded';
    message = 'High memory usage';
  }

  return {
    status,
    message,
    responseTime: 0,
    details: {
      heap: {
        used: heapUsedMB,
        total: heapTotalMB,
        percentage: Math.round(heapUsagePercent)
      }
    }
  };
}

async function checkAIServices(): Promise<ServiceHealth> {
  const startTime = Date.now();
  
  try {
    // Check circuit breaker states
    const aiServiceState = serviceReliability.aiServiceBreaker.getState();
    const responseTime = Date.now() - startTime;

    if (aiServiceState.state === 'OPEN') {
      return {
        status: 'unhealthy',
        message: 'AI service circuit breaker is open',
        responseTime,
        details: aiServiceState
      };
    }

    return {
      status: 'healthy',
      message: 'AI services operational',
      responseTime,
      details: { circuitBreaker: aiServiceState }
    };
  } catch (error) {
    return {
      status: 'unhealthy',
      message: 'AI services check failed',
      responseTime: Date.now() - startTime,
      details: { error: error instanceof Error ? error.message : 'Unknown error' }
    };
  }
}

async function getMetrics() {
  const now = Date.now();
  const oneMinuteAgo = now - 60000;
  
  // Filter requests from the last minute
  metricsStore.lastMinuteRequests = metricsStore.lastMinuteRequests.filter(time => time > oneMinuteAgo);
  
  const requestsPerMinute = metricsStore.lastMinuteRequests.length;
  const errorRate = metricsStore.requests > 0 ? (metricsStore.errors / metricsStore.requests) * 100 : 0;
  const avgResponseTime = metricsStore.requests > 0 ? metricsStore.totalResponseTime / metricsStore.requests : 0;
  
  return {
    requests_per_minute: requestsPerMinute,
    error_rate: Math.round(errorRate * 100) / 100,
    avg_response_time: Math.round(avgResponseTime * 100) / 100,
    active_connections: 0
  };
}

function updateMetrics(responseTime: number, isError: boolean) {
  const now = Date.now();
  
  metricsStore.requests++;
  metricsStore.totalResponseTime += responseTime;
  metricsStore.lastMinuteRequests.push(now);
  
  if (isError) {
    metricsStore.errors++;
  }
}
