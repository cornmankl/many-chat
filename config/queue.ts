import Queue from 'bull';
import Redis from 'ioredis';
import path from 'path';
import { logger } from './logger';
import { createCircuitBreaker } from '../utils/circuitBreaker';

// Redis configuration for cluster
const redisConfig = {
    host: process.env.REDIS_HOST || 'localhost',
    port: parseInt(process.env.REDIS_PORT || '6379'),
    password: process.env.REDIS_PASSWORD || undefined,
    db: parseInt(process.env.REDIS_DB || '0'),
    retryDelayOnFailover: 100,
    maxRetriesPerRequest: 3,
    connectTimeout: 10000,
    commandTimeout: 5000,
    enableReadyCheck: true,
    lazyConnect: true,
    retryStrategy: (times: number) => {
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
                max: 5,
                duration: 60000, // 1 minute
            }
        }
    },
    high: {
        defaultJobOptions: {
            priority: 8,
            removeOnComplete: 100,
            removeOnFail: 50,
            attempts: 3,
            backoff: {
                type: 'exponential',
                delay: 2000,
            },
        },
        settings: {
            maxPriority: 8,
            concurrency: 3,
            rateLimit: {
                max: 20,
                duration: 60000, // 1 minute
            }
        }
    },
    normal: {
        defaultJobOptions: {
            priority: 5,
            removeOnComplete: 100,
            removeOnFail: 50,
            attempts: 3,
            backoff: {
                type: 'exponential',
                delay: 2000,
            },
        },
        settings: {
            maxPriority: 5,
            concurrency: 5,
            rateLimit: {
                max: 50,
                duration: 60000, // 1 minute
            }
        }
    },
    low: {
        defaultJobOptions: {
            priority: 1,
            removeOnComplete: 100,
            removeOnFail: 50,
            attempts: 2,
            backoff: {
                type: 'exponential',
                delay: 2000,
            },
        },
        settings: {
            maxPriority: 1,
            concurrency: 10,
            rateLimit: {
                max: 100,
                duration: 60000, // 1 minute
            }
        }
    },
    ai: {
        defaultJobOptions: {
            priority: 7,
            removeOnComplete: 50,
            removeOnFail: 25,
            attempts: 3,
            backoff: {
                type: 'exponential',
                delay: 1000,
            },
        },
        settings: {
            maxPriority: 7,
            concurrency: 15,
            rateLimit: {
                max: 30,
                duration: 60000, // 1 minute
            }
        }
    },
    session: {
        defaultJobOptions: {
            priority: 9,
            removeOnComplete: 200,
            removeOnFail: 100,
            attempts: 5,
            backoff: {
                type: 'exponential',
                delay: 1000,
            },
        },
        settings: {
            maxPriority: 9,
            concurrency: 20,
            rateLimit: {
                max: 200,
                duration: 60000, // 1 minute
            }
        }
    },
    analytics: {
        defaultJobOptions: {
            priority: 3,
            removeOnComplete: 50,
            removeOnFail: 25,
            attempts: 2,
            backoff: {
                type: 'exponential',
                delay: 5000,
            },
        },
        settings: {
            maxPriority: 3,
            concurrency: 5,
            rateLimit: {
                max: 100,
                duration: 60000, // 1 minute
            }
        }
    },
    maintenance: {
        defaultJobOptions: {
            priority: 2,
            removeOnComplete: 10,
            removeOnFail: 5,
            attempts: 1,
            backoff: {
                type: 'fixed',
                delay: 10000,
            },
        },
        settings: {
            maxPriority: 2,
            concurrency: 1,
            rateLimit: {
                max: 5,
                duration: 3600000, // 1 hour
            }
        }
    },
    media: {
        defaultJobOptions: {
            priority: 4,
            removeOnComplete: 20,
            removeOnFail: 10,
            attempts: 3,
            backoff: {
                type: 'exponential',
                delay: 3000,
            },
        },
        settings: {
            maxPriority: 4,
            concurrency: 3,
            rateLimit: {
                max: 20,
                duration: 60000, // 1 minute
            }
        }
    },
    notifications: {
        defaultJobOptions: {
            priority: 6,
            removeOnComplete: 100,
            removeOnFail: 50,
            attempts: 5,
            backoff: {
                type: 'exponential',
                delay: 1000,
            },
        },
        settings: {
            maxPriority: 6,
            concurrency: 10,
            rateLimit: {
                max: 50,
                duration: 60000, // 1 minute
            }
        }
    }
};

// Queue processor class
class QueueProcessor {
    private queues: Map<string, Queue.Queue> = new Map();
    private redis: Redis.Redis;
    private metrics: {
        totalProcessed: number;
        totalFailed: number;
        processingTimes: Map<string, number[]>;
        queueDepths: Map<string, number>;
        lastUpdated: number;
    };

    constructor() {
        this.redis = new Redis(redisConfig);
        this.metrics = {
            totalProcessed: 0,
            totalFailed: 0,
            processingTimes: new Map(),
            queueDepths: new Map(),
            lastUpdated: Date.now()
        };

        this.initializeQueues();
        this.startMonitoring();
    }

    private initializeQueues() {
        Object.keys(queueConfig).forEach(queueName => {
            const config = queueConfig[queueName as keyof typeof queueConfig];

            this.queues.set(queueName, new Queue(queueName, {
                redis: redisConfig,
                defaultJobOptions: config.defaultJobOptions,
                settings: {
                    stalledInterval: 30 * 1000, // 30 seconds
                    maxStalledCount: 1,
                }
            }));

            // Set up rate limiting if configured
            if (config.settings.rateLimit) {
                const queue = this.queues.get(queueName);
                if (queue) {
                    // Use circuit breaker for rate limiting
                    redisCircuitBreaker.execute(() => {
                        // Rate limiting logic would go here
                        return Promise.resolve();
                    }).catch(err => {
                        logger.error(`Rate limiting error for queue ${queueName}:`, err);
                    });
                }
            }
        });
    }

    private startMonitoring() {
        setInterval(async () => {
            await this.updateMetrics();
        }, 30000); // Update metrics every 30 seconds
    }

    private async updateMetrics() {
        try {
            for (const [queueName, queue] of this.queues.entries()) {
                const waiting = await queue.getWaiting();
                const active = await queue.getActive();
                const completed = await queue.getCompleted();
                const failed = await queue.getFailed();

                this.metrics.queueDepths.set(queueName, waiting.length);

                // Update total metrics
                this.metrics.totalProcessed = completed.length;
                this.metrics.totalFailed = failed.length;
            }

            this.metrics.lastUpdated = Date.now();
        } catch (error) {
            logger.error('Error updating queue metrics:', error);
        }
    }

    private recordProcessingTime(queueName: string, processingTime: number) {
        if (!this.metrics.processingTimes.has(queueName)) {
            this.metrics.processingTimes.set(queueName, []);
        }

        const times = this.metrics.processingTimes.get(queueName)!;
        times.push(processingTime);

        // Keep only the last 100 processing times
        if (times.length > 100) {
            times.shift();
        }
    }

    public async addJob(queueName: string, jobData: any, options?: Queue.JobOptions) {
        const queue = this.queues.get(queueName);
        if (!queue) {
            throw new Error(`Queue ${queueName} not found`);
        }

        const config = queueConfig[queueName as keyof typeof queueConfig];
        const jobOptions = {
            ...config.defaultJobOptions,
            ...options,
            priority: options?.priority || config.defaultJobOptions.priority
        };

        return queue.add(jobData, jobOptions);
    }

    public async processJob(queueName: string, processor: Queue.ProcessCallbackFunction<any>) {
        const queue = this.queues.get(queueName);
        if (!queue) {
            throw new Error(`Queue ${queueName} not found`);
        }

        const config = queueConfig[queueName as keyof typeof queueConfig];

        return queue.process(config.settings.concurrency, async (job) => {
            const startTime = Date.now();

            try {
                await processor(job);

                const processingTime = Date.now() - startTime;
                this.recordProcessingTime(queueName, processingTime);

                logger.info(`Job ${job.id} in queue ${queueName} processed successfully in ${processingTime}ms`);
                return job;
            } catch (error) {
                const processingTime = Date.now() - startTime;
                this.recordProcessingTime(queueName, processingTime);

                logger.error(`Job ${job.id} in queue ${queueName} failed after ${processingTime}ms:`, error);
                throw error;
            }
        });
    }

    public getQueue(queueName: string): Queue.Queue | undefined {
        return this.queues.get(queueName);
    }

    public async getQueueStats(queueName?: string) {
        if (queueName) {
            const queue = this.queues.get(queueName);
            if (!queue) {
                throw new Error(`Queue ${queueName} not found`);
            }

            const [waiting, active, completed, failed] = await Promise.all([
                queue.getWaiting(),
                queue.getActive(),
                queue.getCompleted(),
                queue.getFailed()
            ]);

            const processingTimes = this.metrics.processingTimes.get(queueName) || [];
            const avgProcessingTime = processingTimes.length > 0
                ? processingTimes.reduce((sum, time) => sum + time, 0) / processingTimes.length
                : 0;

            return {
                queueName,
                waiting: waiting.length,
                active: active.length,
                completed: completed.length,
                failed: failed.length,
                avgProcessingTime: Math.round(avgProcessingTime),
                totalProcessed: this.metrics.totalProcessed,
                totalFailed: this.metrics.totalFailed,
                successRate: this.metrics.totalProcessed > 0
                    ? Math.round((this.metrics.totalProcessed - this.metrics.totalFailed) / this.metrics.totalProcessed * 100)
                    : 0
            };
        } else {
            // Return stats for all queues
            const allStats: any[] = [];

            for (const name of this.queues.keys()) {
                try {
                    const stats = await this.getQueueStats(name);
                    allStats.push(stats);
                } catch (error) {
                    logger.error(`Error getting stats for queue ${name}:`, error);
                }
            }

            return allStats;
        }
    }

    public async healthCheck() {
        const health: any = {
            status: 'healthy',
            queues: {},
            redis: 'disconnected',
            metrics: this.metrics
        };

        try {
            // Check Redis connection
            await this.redis.ping();
            health.redis = 'connected';
        } catch (error) {
            health.redis = 'disconnected';
            health.status = 'degraded';
        }

        // Check each queue
        for (const [queueName, queue] of this.queues.entries()) {
            try {
                const waiting = await queue.getWaiting();
                health.queues[queueName] = {
                    status: 'active',
                    waiting: waiting.length
                };
            } catch (error) {
                health.queues[queueName] = {
                    status: 'error',
                    error: error instanceof Error ? error.message : 'Unknown error'
                };
                health.status = 'degraded';
            }
        }

        // Check circuit breaker status
        if (redisCircuitBreaker.getState() === 'OPEN') {
            health.status = 'degraded';
            health.circuitBreaker = 'open';
        }

        return health;
    }

    public async shutdown() {
        logger.info('Shutting down queue processor...');

        // Close all queues
        for (const [queueName, queue] of this.queues.entries()) {
            try {
                await queue.close();
                logger.info(`Queue ${queueName} closed`);
            } catch (error) {
                logger.error(`Error closing queue ${queueName}:`, error);
            }
        }

        // Close Redis connection
        try {
            await this.redis.quit();
            logger.info('Redis connection closed');
        } catch (error) {
            logger.error('Error closing Redis connection:', error);
        }

        logger.info('Queue processor shutdown complete');
    }
}

// Create and export a singleton instance
const queueProcessor = new QueueProcessor();

export default queueProcessor;
export { QueueProcessor, queueConfig, redisConfig };
