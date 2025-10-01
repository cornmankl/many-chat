import { PrismaClient } from '@prisma/client';
import { logger } from '../config/logger';
import { cache } from '../config/cache';
import { createCircuitBreaker } from '../utils/circuitBreaker';
import { retryWithBackoff } from '../utils/retry';

const prisma = new PrismaClient();

// Circuit breaker for database operations
const dbCircuitBreaker = createCircuitBreaker('analytics-db', {
    failureThreshold: 5,
    resetTimeout: 30000,
    monitoringPeriod: 10000
});

// Metrics buffer for batch processing
interface Metric {
    type: string;
    value: number;
    timestamp: Date;
    metadata?: Record<string, any>;
}

interface RealTimeMetric {
    totalMessages: number;
    activeConversations: number;
    connectedBots: number;
    aiRequests: number;
    errorRate: number;
    avgResponseTime: number;
    lastUpdated: Date;
}

class AnalyticsService {
    private metricsBuffer: Metric[] = [];
    private realTimeMetrics: RealTimeMetric;
    private bufferFlushInterval: number = 60000; // 1 minute
    private maxBufferSize: number = 1000;

    constructor() {
        this.realTimeMetrics = {
            totalMessages: 0,
            activeConversations: 0,
            connectedBots: 0,
            aiRequests: 0,
            errorRate: 0,
            avgResponseTime: 0,
            lastUpdated: new Date()
        };

        this.startBufferFlush();
    }

    private startBufferFlush() {
        setInterval(async () => {
            if (this.metricsBuffer.length > 0) {
                await this.flushMetricsBuffer();
            }
        }, this.bufferFlushInterval);
    }

    private async flushMetricsBuffer() {
        if (this.metricsBuffer.length === 0) return;

        try {
            // Batch insert metrics into database
            const metricsToInsert = [...this.metricsBuffer];
            this.metricsBuffer = [];

            await dbCircuitBreaker.execute(async () => {
                // In a real implementation, you would batch insert these metrics
                // For now, we'll just log them
                logger.info(`Flushing ${metricsToInsert.length} metrics to database`);

                // Example of what you might do:
                // await prisma.analytics.createMany({
                //   data: metricsToInsert.map(metric => ({
                //     type: metric.type,
                //     value: metric.value,
                //     timestamp: metric.timestamp,
                //     metadata: metric.metadata ? JSON.stringify(metric.metadata) : null
                //   }))
                // });

                return Promise.resolve();
            });
        } catch (error) {
            logger.error('Error flushing metrics buffer:', error);
            // Re-add metrics to buffer if flush failed
            this.metricsBuffer.unshift(...this.metricsBuffer);
        }
    }

    public recordMetric(type: string, value: number, metadata?: Record<string, any>) {
        const metric: Metric = {
            type,
            value,
            timestamp: new Date(),
            metadata
        };

        this.metricsBuffer.push(metric);

        // Update real-time metrics
        this.updateRealTimeMetrics(type, value);

        // Flush buffer if it's getting too large
        if (this.metricsBuffer.length >= this.maxBufferSize) {
            this.flushMetricsBuffer();
        }
    }

    private updateRealTimeMetrics(type: string, value: number) {
        switch (type) {
            case 'message_count':
                this.realTimeMetrics.totalMessages += value;
                break;
            case 'conversation_count':
                this.realTimeMetrics.activeConversations = value;
                break;
            case 'bot_count':
                this.realTimeMetrics.connectedBots = value;
                break;
            case 'ai_request_count':
                this.realTimeMetrics.aiRequests += value;
                break;
            case 'error_rate':
                this.realTimeMetrics.errorRate = value;
                break;
            case 'response_time':
                // Calculate average response time
                const currentAvg = this.realTimeMetrics.avgResponseTime;
                const newAvg = (currentAvg + value) / 2;
                this.realTimeMetrics.avgResponseTime = newAvg;
                break;
        }

        this.realTimeMetrics.lastUpdated = new Date();
    }

    public async getDashboardStats() {
        try {
            return await dbCircuitBreaker.execute(async () => {
                // Get bot statistics
                const botStats = await prisma.bot.count({
                    where: {
                        isActive: true
                    }
                });

                // Get message statistics
                const messageStats = await prisma.message.count({
                    where: {
                        createdAt: {
                            gte: new Date(Date.now() - 24 * 60 * 60 * 1000) // Last 24 hours
                        }
                    }
                });

                // Get conversation statistics
                const conversationStats = await prisma.conversation.count({
                    where: {
                        isActive: true
                    }
                });

                // Get AI service statistics
                const aiStats = await prisma.aIService.count({
                    where: {
                        isActive: true
                    }
                });

                // Get error rate from the last 24 hours
                const errorCount = await prisma.webhookLog.count({
                    where: {
                        status: 'error',
                        createdAt: {
                            gte: new Date(Date.now() - 24 * 60 * 60 * 1000)
                        }
                    }
                });

                const totalRequests = await prisma.webhookLog.count({
                    where: {
                        createdAt: {
                            gte: new Date(Date.now() - 24 * 60 * 60 * 1000)
                        }
                    }
                });

                const errorRate = totalRequests > 0 ? (errorCount / totalRequests) * 100 : 0;

                // Get average response time
                const avgResponseTime = await this.calculateAverageResponseTime();

                return {
                    bots: {
                        total: botStats,
                        active: botStats,
                        inactive: 0 // Would need another query to get inactive count
                    },
                    messages: {
                        total: messageStats,
                        last24h: messageStats,
                        avgPerDay: messageStats // Simplified, would need more complex calculation
                    },
                    conversations: {
                        total: conversationStats,
                        active: conversationStats,
                        avgDuration: 0 // Would need to calculate from conversation data
                    },
                    aiServices: {
                        total: aiStats,
                        active: aiStats,
                        requests: this.realTimeMetrics.aiRequests,
                        avgResponseTime
                    },
                    system: {
                        errorRate: Math.round(errorRate * 100) / 100,
                        uptime: 99.9, // Would need to calculate from actual data
                        avgResponseTime
                    }
                };
            });
        } catch (error) {
            logger.error('Error getting dashboard stats:', error);
            throw error;
        }
    }

    public async getRealTimeMetricsForBots() {
        try {
            // Get real-time metrics for all bots
            const bots = await dbCircuitBreaker.execute(async () => {
                return prisma.bot.findMany({
                    where: {
                        isActive: true
                    },
                    select: {
                        id: true,
                        name: true,
                        phoneNumber: true,
                        status: true,
                        lastActivity: true,
                        messageCount: true,
                        conversationCount: true
                    }
                });
            });

            // Enhance with real-time metrics
            return bots.map(bot => ({
                ...bot,
                realTimeMetrics: {
                    messagesLastHour: 0, // Would need to calculate from recent messages
                    conversationsLastHour: 0, // Would need to calculate from recent conversations
                    avgResponseTime: this.realTimeMetrics.avgResponseTime,
                    errorRate: 0 // Would need to calculate from recent errors
                }
            }));
        } catch (error) {
            logger.error('Error getting real-time metrics for bots:', error);
            throw error;
        }
    }

    public async getTimeSeriesData(metric: string, timeRange: string = '24h') {
        try {
            const cacheKey = `timeseries:${metric}:${timeRange}`;

            // Try to get from cache first
            const cachedData = await cache.get(cacheKey);
            if (cachedData) {
                return cachedData;
            }

            return await dbCircuitBreaker.execute(async () => {
                // Calculate time range
                let timeRangeMs: number;
                switch (timeRange) {
                    case '1h':
                        timeRangeMs = 60 * 60 * 1000;
                        break;
                    case '24h':
                        timeRangeMs = 24 * 60 * 60 * 1000;
                        break;
                    case '7d':
                        timeRangeMs = 7 * 24 * 60 * 60 * 1000;
                        break;
                    case '30d':
                        timeRangeMs = 30 * 24 * 60 * 60 * 1000;
                        break;
                    default:
                        timeRangeMs = 24 * 60 * 60 * 1000;
                }

                const startTime = new Date(Date.now() - timeRangeMs);

                // In a real implementation, you would query time-series data
                // For now, we'll return mock data
                const data = [];
                const interval = timeRangeMs / 24; // 24 data points

                for (let i = 0; i < 24; i++) {
                    const timestamp = new Date(startTime.getTime() + (i * interval));
                    let value = 0;

                    // Generate mock data based on metric type
                    switch (metric) {
                        case 'messages':
                            value = Math.floor(Math.random() * 100) + 50;
                            break;
                        case 'conversations':
                            value = Math.floor(Math.random() * 50) + 20;
                            break;
                        case 'errors':
                            value = Math.floor(Math.random() * 10);
                            break;
                        case 'response_time':
                            value = Math.floor(Math.random() * 5000) + 1000;
                            break;
                        default:
                            value = Math.floor(Math.random() * 100);
                    }

                    data.push({
                        timestamp,
                        value
                    });
                }

                // Cache the result for 5 minutes
                await cache.set(cacheKey, data, 300);

                return data;
            });
        } catch (error) {
            logger.error(`Error getting time series data for ${metric}:`, error);
            throw error;
        }
    }

    public async getConversationMetrics() {
        try {
            return await dbCircuitBreaker.execute(async () => {
                // Get total conversations
                const totalConversations = await prisma.conversation.count();

                // Get active conversations
                const activeConversations = await prisma.conversation.count({
                    where: {
                        isActive: true
                    }
                });

                // Get average conversation duration
                // In a real implementation, you would calculate this from conversation data
                const avgDuration = 15; // minutes

                // Get conversations by bot
                const conversationsByBot = await prisma.conversation.groupBy({
                    by: ['botId'],
                    _count: {
                        id: true
                    }
                });

                // Get conversations by status
                const conversationsByStatus = await prisma.conversation.groupBy({
                    by: ['status'],
                    _count: {
                        id: true
                    }
                });

                return {
                    total: totalConversations,
                    active: activeConversations,
                    avgDuration,
                    byBot: conversationsByBot,
                    byStatus: conversationsByStatus,
                    completionRate: totalConversations > 0 ? (activeConversations / totalConversations) * 100 : 0
                };
            });
        } catch (error) {
            logger.error('Error getting conversation metrics:', error);
            throw error;
        }
    }

    public async getBotPerformance(botId: string) {
        try {
            return await dbCircuitBreaker.execute(async () => {
                // Get bot details
                const bot = await prisma.bot.findUnique({
                    where: { id: botId },
                    select: {
                        id: true,
                        name: true,
                        phoneNumber: true,
                        status: true,
                        createdAt: true,
                        lastActivity: true
                    }
                });

                if (!bot) {
                    throw new Error(`Bot with ID ${botId} not found`);
                }

                // Get message count
                const messageCount = await prisma.message.count({
                    where: {
                        botId
                    }
                });

                // Get conversation count
                const conversationCount = await prisma.conversation.count({
                    where: {
                        botId
                    }
                });

                // Get average response time
                const avgResponseTime = await this.calculateAverageResponseTime(botId);

                // Get uptime (simplified calculation)
                const uptime = bot.createdAt ? ((Date.now() - bot.createdAt.getTime()) / (1000 * 60 * 60 * 24)) : 0;

                // Get error rate
                const errorCount = await prisma.webhookLog.count({
                    where: {
                        botId,
                        status: 'error',
                        createdAt: {
                            gte: new Date(Date.now() - 24 * 60 * 60 * 1000)
                        }
                    }
                });

                const totalRequests = await prisma.webhookLog.count({
                    where: {
                        botId,
                        createdAt: {
                            gte: new Date(Date.now() - 24 * 60 * 60 * 1000)
                        }
                    }
                });

                const errorRate = totalRequests > 0 ? (errorCount / totalRequests) * 100 : 0;

                return {
                    bot,
                    metrics: {
                        messageCount,
                        conversationCount,
                        avgResponseTime,
                        uptime: Math.round(uptime * 100) / 100,
                        errorRate: Math.round(errorRate * 100) / 100
                    }
                };
            });
        } catch (error) {
            logger.error(`Error getting bot performance for ${botId}:`, error);
            throw error;
        }
    }

    public async getAIServiceAnalytics() {
        try {
            return await dbCircuitBreaker.execute(async () => {
                // Get AI service statistics
                const aiServices = await prisma.aIService.findMany({
                    select: {
                        id: true,
                        name: true,
                        provider: true,
                        isActive: true,
                        model: true
                    }
                });

                // Get total requests
                const totalRequests = await prisma.aIResponse.count({
                    where: {
                        createdAt: {
                            gte: new Date(Date.now() - 24 * 60 * 60 * 1000)
                        }
                    }
                });

                // Get total tokens
                const totalTokens = await prisma.aIResponse.aggregate({
                    where: {
                        createdAt: {
                            gte: new Date(Date.now() - 24 * 60 * 60 * 1000)
                        }
                    },
                    _sum: {
                        tokens: true
                    }
                });

                // Get average response time
                const avgResponseTime = await this.calculateAverageResponseTime();

                // Get success rate
                const successCount = await prisma.aIResponse.count({
                    where: {
                        status: 'success',
                        createdAt: {
                            gte: new Date(Date.now() - 24 * 60 * 60 * 1000)
                        }
                    }
                });

                const successRate = totalRequests > 0 ? (successCount / totalRequests) * 100 : 0;

                // Get top models
                const topModels = await prisma.aIResponse.groupBy({
                    by: ['model'],
                    _count: {
                        id: true
                    },
                    orderBy: {
                        _count: {
                            id: 'desc'
                        }
                    },
                    take: 5
                });

                // Get error breakdown
                const errorBreakdown = await prisma.aIResponse.groupBy({
                    by: ['error'],
                    _count: {
                        id: true
                    },
                    where: {
                        status: 'error',
                        createdAt: {
                            gte: new Date(Date.now() - 24 * 60 * 60 * 1000)
                        }
                    }
                });

                return {
                    services: aiServices,
                    usage: {
                        totalRequests,
                        totalTokens: totalTokens._sum.tokens || 0,
                        avgResponseTime,
                        successRate: Math.round(successRate * 100) / 100
                    },
                    topModels,
                    errorBreakdown
                };
            });
        } catch (error) {
            logger.error('Error getting AI service analytics:', error);
            throw error;
        }
    }

    private async calculateAverageResponseTime(botId?: string) {
        try {
            // In a real implementation, you would calculate this from response time data
            // For now, we'll return a mock value
            return 2500; // milliseconds
        } catch (error) {
            logger.error('Error calculating average response time:', error);
            return 0;
        }
    }

    public recordMessageAnalytics(messageId: string, botId: string, status: string, responseTime?: number) {
        this.recordMetric('message_count', 1, {
            messageId,
            botId,
            status,
            responseTime
        });

        if (responseTime) {
            this.recordMetric('response_time', responseTime, {
                messageId,
                botId
            });
        }
    }

    public recordConversationAnalytics(conversationId: string, botId: string, status: string, duration?: number) {
        this.recordMetric('conversation_count', 1, {
            conversationId,
            botId,
            status,
            duration
        });
    }

    public recordAIAnalytics(requestId: string, provider: string, model: string, status: string, tokens?: number, responseTime?: number) {
        this.recordMetric('ai_request_count', 1, {
            requestId,
            provider,
            model,
            status,
            tokens
        });

        if (tokens) {
            this.recordMetric('token_usage', tokens, {
                requestId,
                provider,
                model
            });
        }

        if (responseTime) {
            this.recordMetric('ai_response_time', responseTime, {
                requestId,
                provider,
                model
            });
        }
    }

    public async exportAnalyticsData(startDate: Date, endDate: Date) {
        try {
            return await dbCircuitBreaker.execute(async () => {
                // In a real implementation, you would query analytics data for the date range
                // For now, we'll return mock data
                return {
                    summary: {
                        totalMessages: 1250,
                        totalConversations: 320,
                        totalAIRequests: 450,
                        avgResponseTime: 2300,
                        errorRate: 2.3
                    },
                    details: {
                        messages: [],
                        conversations: [],
                        aiRequests: [],
                        errors: []
                    },
                    dateRange: {
                        startDate,
                        endDate
                    }
                };
            });
        } catch (error) {
            logger.error('Error exporting analytics data:', error);
            throw error;
        }
    }

    public async healthCheck() {
        try {
            // Check database connection
            await prisma.$queryRaw`SELECT 1`;

            // Check cache connection
            await cache.healthCheck();

            return {
                status: 'healthy',
                database: 'connected',
                cache: 'connected',
                metrics: {
                    bufferSize: this.metricsBuffer.length,
                    maxBufferSize: this.maxBufferSize,
                    lastFlush: this.realTimeMetrics.lastUpdated
                }
            };
        } catch (error) {
            logger.error('Analytics service health check failed:', error);
            return {
                status: 'unhealthy',
                error: error instanceof Error ? error.message : 'Unknown error'
            };
        }
    }
}

// Create and export a singleton instance
const analyticsService = new AnalyticsService();

export default analyticsService;
export { AnalyticsService };
