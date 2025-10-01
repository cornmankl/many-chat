import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { queueManager } from "@/lib/queue";
import { serviceReliability } from "@/lib/reliability";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const timeRange = searchParams.get("timeRange") || "24h";
    const service = searchParams.get("service");

    // If specific service requested, return detailed metrics for that service
    if (service) {
      return getServiceMetrics(service, timeRange);
    }

    // Get overall system metrics
    const metrics = {
      timestamp: new Date().toISOString(),
      timeRange,
      system: await getSystemMetrics(),
      queues: await getQueueMetrics(),
      database: await getDatabaseMetrics(),
      ai_services: await getAIServiceMetrics(),
      reliability: getReliabilityMetrics(),
      performance: await getPerformanceMetrics(timeRange)
    };

    return NextResponse.json(metrics);
  } catch (error) {
    console.error('Metrics collection error:', error);
    return NextResponse.json(
      { error: 'Failed to collect metrics', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}

async function getSystemMetrics() {
  const memUsage = process.memoryUsage();
  const cpuUsage = process.cpuUsage();
  const uptime = process.uptime();

  return {
    memory: {
      heapUsed: Math.round(memUsage.heapUsed / 1024 / 1024), // MB
      heapTotal: Math.round(memUsage.heapTotal / 1024 / 1024), // MB
      external: Math.round(memUsage.external / 1024 / 1024), // MB
      rss: Math.round(memUsage.rss / 1024 / 1024) // MB
    },
    cpu: {
      user: cpuUsage.user,
      system: cpuUsage.system
    },
    uptime: Math.round(uptime),
    nodeVersion: process.version,
    platform: process.platform,
    arch: process.arch
  };
}

async function getQueueMetrics() {
  try {
    const queueStats = await queueManager.getQueueStats();
    const bulkheadStats = serviceReliability.bulkhead.getPoolStats();
    
    const totalJobs = Object.values(queueStats).reduce((sum: number, stats: any) => 
      sum + stats.waiting + stats.active + stats.completed + stats.failed, 0
    );

    const totalWaiting = Object.values(queueStats).reduce((sum: number, stats: any) => 
      sum + stats.waiting, 0
    );

    const totalActive = Object.values(queueStats).reduce((sum: number, stats: any) => 
      sum + stats.active, 0
    );

    const totalFailed = Object.values(queueStats).reduce((sum: number, stats: any) => 
      sum + stats.failed, 0
    );

    return {
      overview: {
        totalJobs,
        totalWaiting,
        totalActive,
        totalFailed,
        successRate: totalJobs > 0 ? ((totalJobs - totalFailed) / totalJobs * 100).toFixed(2) : '100.00'
      },
      queues: queueStats,
      bulkhead: bulkheadStats
    };
  } catch (error) {
    return {
      error: 'Failed to get queue metrics',
      details: error instanceof Error ? error.message : 'Unknown error'
    };
  }
}

async function getDatabaseMetrics() {
  try {
    const startTime = Date.now();
    
    // Get basic counts
    const [userCount, botCount, conversationCount, messageCount] = await Promise.all([
      db.user.count().catch(() => 0),
      db.bot.count().catch(() => 0),
      db.conversation.count().catch(() => 0),
      db.message.count().catch(() => 0)
    ]);

    const queryTime = Date.now() - startTime;

    // Get recent activity (last 24 hours)
    const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
    
    const recentActivity = await Promise.all([
      db.bot.count({ where: { createdAt: { gte: oneDayAgo } } }).catch(() => 0),
      db.conversation.count({ where: { createdAt: { gte: oneDayAgo } } }).catch(() => 0),
      db.message.count({ where: { timestamp: { gte: oneDayAgo } } }).catch(() => 0)
    ]);

    return {
      counts: {
        users: userCount,
        bots: botCount,
        conversations: conversationCount,
        messages: messageCount
      },
      recent_activity: {
        new_bots_24h: recentActivity[0],
        new_conversations_24h: recentActivity[1],
        new_messages_24h: recentActivity[2]
      },
      performance: {
        query_time: queryTime,
        status: queryTime < 500 ? 'good' : queryTime < 1000 ? 'slow' : 'critical'
      }
    };
  } catch (error) {
    return {
      error: 'Failed to get database metrics',
      details: error instanceof Error ? error.message : 'Unknown error'
    };
  }
}

async function getAIServiceMetrics() {
  try {
    // Get AI service counts and status
    const aiServices = await db.aIService.findMany({
      select: {
        id: true,
        name: true,
        type: true,
        isActive: true,
        requests: true,
        tokens: true,
        lastUsedAt: true
      }
    }).catch(() => []);

    const activeServices = aiServices.filter(service => service.isActive);
    const totalRequests = aiServices.reduce((sum, service) => sum + (service.requests || 0), 0);
    const totalTokens = aiServices.reduce((sum, service) => sum + (service.tokens || 0), 0);

    // Get circuit breaker status
    const aiServiceBreaker = serviceReliability.aiServiceBreaker.getState();
    const rateLimiter = serviceReliability.aiRateLimiter.getStatus();

    return {
      services: {
        total: aiServices.length,
        active: activeServices.length,
        inactive: aiServices.length - activeServices.length
      },
      usage: {
        total_requests: totalRequests,
        total_tokens: totalTokens,
        avg_tokens_per_request: totalRequests > 0 ? Math.round(totalTokens / totalRequests) : 0
      },
      circuit_breaker: aiServiceBreaker,
      rate_limiter: rateLimiter,
      services_detail: aiServices.map(service => ({
        id: service.id,
        name: service.name,
        type: service.type,
        isActive: service.isActive,
        requests: service.requests || 0,
        tokens: service.tokens || 0,
        lastUsed: service.lastUsedAt
      }))
    };
  } catch (error) {
    return {
      error: 'Failed to get AI service metrics',
      details: error instanceof Error ? error.message : 'Unknown error'
    };
  }
}

function getReliabilityMetrics() {
  return {
    circuit_breakers: {
      whatsapp: serviceReliability.whatsappBreaker.getState(),
      ai_service: serviceReliability.aiServiceBreaker.getState(),
      database: serviceReliability.databaseBreaker.getState()
    },
    rate_limiters: {
      ai: serviceReliability.aiRateLimiter.getStatus(),
      webhook: serviceReliability.webhookRateLimiter.getStatus()
    },
    bulkhead: serviceReliability.bulkhead.getPoolStats()
  };
}

async function getPerformanceMetrics(timeRange: string) {
  // This would typically come from a time-series database
  // For now, we'll generate some mock data based on the time range
  const intervals = getTimeIntervals(timeRange);
  
  return {
    response_times: generateMockTimeSeries(intervals, 50, 200),
    throughput: generateMockTimeSeries(intervals, 10, 50),
    error_rates: generateMockTimeSeries(intervals, 0, 5),
    cpu_usage: generateMockTimeSeries(intervals, 20, 80),
    memory_usage: generateMockTimeSeries(intervals, 40, 85)
  };
}

async function getServiceMetrics(service: string, timeRange: string) {
  const intervals = getTimeIntervals(timeRange);
  
  switch (service.toLowerCase()) {
    case 'database':
      return NextResponse.json({
        service: 'database',
        timeRange,
        metrics: {
          query_times: generateMockTimeSeries(intervals, 10, 100),
          active_connections: generateMockTimeSeries(intervals, 5, 20),
          queries_per_second: generateMockTimeSeries(intervals, 10, 50),
          cache_hit_rate: generateMockTimeSeries(intervals, 85, 98)
        }
      });

    case 'redis':
      return NextResponse.json({
        service: 'redis',
        timeRange,
        metrics: {
          ops_per_second: generateMockTimeSeries(intervals, 100, 1000),
          memory_usage: generateMockTimeSeries(intervals, 10, 80),
          connected_clients: generateMockTimeSeries(intervals, 5, 50),
          hit_rate: generateMockTimeSeries(intervals, 90, 99)
        }
      });

    case 'queue':
      const queueStats = await queueManager.getQueueStats();
      return NextResponse.json({
        service: 'queue',
        timeRange,
        current_stats: queueStats,
        metrics: {
          jobs_per_minute: generateMockTimeSeries(intervals, 50, 200),
          queue_depth: generateMockTimeSeries(intervals, 0, 100),
          processing_time: generateMockTimeSeries(intervals, 500, 2000),
          success_rate: generateMockTimeSeries(intervals, 95, 100)
        }
      });

    case 'ai':
      return NextResponse.json({
        service: 'ai',
        timeRange,
        metrics: {
          requests_per_minute: generateMockTimeSeries(intervals, 5, 30),
          avg_response_time: generateMockTimeSeries(intervals, 1000, 5000),
          tokens_per_request: generateMockTimeSeries(intervals, 50, 500),
          success_rate: generateMockTimeSeries(intervals, 90, 99)
        }
      });

    default:
      return NextResponse.json({ error: 'Unknown service' }, { status: 400 });
  }
}

function getTimeIntervals(timeRange: string): string[] {
  const now = new Date();
  const intervals: string[] = [];
  
  let intervalCount: number;
  let intervalMinutes: number;

  switch (timeRange) {
    case '1h':
      intervalCount = 12;
      intervalMinutes = 5;
      break;
    case '6h':
      intervalCount = 12;
      intervalMinutes = 30;
      break;
    case '24h':
      intervalCount = 24;
      intervalMinutes = 60;
      break;
    case '7d':
      intervalCount = 14;
      intervalMinutes = 60 * 12; // 12 hours
      break;
    default:
      intervalCount = 24;
      intervalMinutes = 60;
  }

  for (let i = intervalCount - 1; i >= 0; i--) {
    const time = new Date(now.getTime() - i * intervalMinutes * 60 * 1000);
    intervals.push(time.toISOString());
  }

  return intervals;
}

function generateMockTimeSeries(intervals: string[], min: number, max: number) {
  return intervals.map(timestamp => ({
    timestamp,
    value: Math.floor(Math.random() * (max - min + 1)) + min
  }));
}