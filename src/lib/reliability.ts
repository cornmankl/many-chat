// Circuit Breaker Pattern Implementation
export class CircuitBreaker {
  private state: 'CLOSED' | 'OPEN' | 'HALF_OPEN' = 'CLOSED';
  private failures = 0;
  private nextAttempt = Date.now();
  private successCount = 0;

  constructor(
    private options: {
      failureThreshold: number;
      resetTimeout: number;
      monitoringPeriod?: number;
      expectedFailureRate?: number;
      successThreshold?: number;
    }
  ) {}

  async execute<T>(fn: () => Promise<T>): Promise<T> {
    if (this.state === 'OPEN') {
      if (Date.now() < this.nextAttempt) {
        throw new Error(`Circuit breaker is OPEN. Next attempt in ${Math.ceil((this.nextAttempt - Date.now()) / 1000)}s`);
      }
      this.state = 'HALF_OPEN';
      this.successCount = 0;
    }

    try {
      const result = await fn();
      this.onSuccess();
      return result;
    } catch (error) {
      this.onFailure();
      throw error;
    }
  }

  private onSuccess() {
    this.failures = 0;
    
    if (this.state === 'HALF_OPEN') {
      this.successCount++;
      if (this.successCount >= (this.options.successThreshold || 3)) {
        this.state = 'CLOSED';
        console.log('[CIRCUIT_BREAKER] State changed to CLOSED after successful recovery');
      }
    } else {
      this.state = 'CLOSED';
    }
  }

  private onFailure() {
    this.failures++;
    
    if (this.failures >= this.options.failureThreshold) {
      this.state = 'OPEN';
      this.nextAttempt = Date.now() + this.options.resetTimeout;
      console.log(`[CIRCUIT_BREAKER] State changed to OPEN. Next attempt: ${new Date(this.nextAttempt)}`);
    }
  }

  getState() {
    return {
      state: this.state,
      failures: this.failures,
      nextAttempt: this.nextAttempt,
      successCount: this.successCount
    };
  }

  reset() {
    this.state = 'CLOSED';
    this.failures = 0;
    this.successCount = 0;
    this.nextAttempt = Date.now();
  }
}

// Retry Logic with Exponential Backoff
export class RetryHandler {
  static async retryWithBackoff<T>(
    fn: () => Promise<T>,
    options: {
      maxRetries?: number;
      baseDelay?: number;
      maxDelay?: number;
      jitter?: boolean;
      shouldRetry?: (error: Error, attempt: number) => boolean;
    } = {}
  ): Promise<T> {
    const {
      maxRetries = 3,
      baseDelay = 1000,
      maxDelay = 30000,
      jitter = true,
      shouldRetry = () => true
    } = options;

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        return await fn();
      } catch (error) {
        if (attempt === maxRetries || !shouldRetry(error as Error, attempt)) {
          throw error;
        }

        let delay = baseDelay * Math.pow(2, attempt - 1);
        delay = Math.min(delay, maxDelay);
        
        if (jitter) {
          delay += Math.random() * 1000;
        }

        console.log(`[RETRY] Attempt ${attempt} failed, retrying in ${Math.ceil(delay)}ms`);
        await new Promise(resolve => setTimeout(resolve, delay));
      }
    }

    throw new Error('Max retries exceeded');
  }

  static async retryWithLinearBackoff<T>(
    fn: () => Promise<T>,
    maxRetries = 3,
    delay = 1000
  ): Promise<T> {
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        return await fn();
      } catch (error) {
        if (attempt === maxRetries) throw error;
        
        const linearDelay = delay * attempt;
        console.log(`[RETRY_LINEAR] Attempt ${attempt} failed, retrying in ${linearDelay}ms`);
        await new Promise(resolve => setTimeout(resolve, linearDelay));
      }
    }

    throw new Error('Max retries exceeded');
  }
}

// Timeout Handler
export class TimeoutHandler {
  static async withTimeout<T>(
    promise: Promise<T>,
    timeoutMs: number,
    errorMessage = 'Operation timed out'
  ): Promise<T> {
    const timeoutPromise = new Promise<never>((_, reject) => {
      setTimeout(() => reject(new Error(errorMessage)), timeoutMs);
    });

    return Promise.race([promise, timeoutPromise]);
  }

  static async withRetryTimeout<T>(
    fn: () => Promise<T>,
    timeoutMs: number,
    maxRetries = 3
  ): Promise<T> {
    return RetryHandler.retryWithBackoff(
      () => this.withTimeout(fn(), timeoutMs),
      {
        maxRetries,
        shouldRetry: (error) => !error.message.includes('timed out')
      }
    );
  }
}

// Bulkhead Pattern - Resource Isolation
export class Bulkhead {
  private pools: Map<string, { active: number; queue: Array<() => void>; maxConcurrent: number }> = new Map();

  constructor(private defaultMaxConcurrent = 10) {}

  async execute<T>(
    poolName: string,
    fn: () => Promise<T>,
    maxConcurrent = this.defaultMaxConcurrent
  ): Promise<T> {
    if (!this.pools.has(poolName)) {
      this.pools.set(poolName, {
        active: 0,
        queue: [],
        maxConcurrent
      });
    }

    const pool = this.pools.get(poolName)!;

    return new Promise((resolve, reject) => {
      const execute = async () => {
        pool.active++;
        
        try {
          const result = await fn();
          resolve(result);
        } catch (error) {
          reject(error);
        } finally {
          pool.active--;
          
          // Process queue
          if (pool.queue.length > 0) {
            const next = pool.queue.shift();
            if (next) next();
          }
        }
      };

      if (pool.active < pool.maxConcurrent) {
        execute();
      } else {
        pool.queue.push(execute);
      }
    });
  }

  getPoolStats() {
    const stats: any = {};
    for (const [name, pool] of this.pools) {
      stats[name] = {
        active: pool.active,
        queued: pool.queue.length,
        maxConcurrent: pool.maxConcurrent
      };
    }
    return stats;
  }
}

// Rate Limiter (Token Bucket)
export class RateLimiter {
  private tokens: number;
  private lastRefill = Date.now();

  constructor(
    private capacity: number,
    private refillRate: number // tokens per second
  ) {
    this.tokens = capacity;
  }

  async acquire(tokensRequested = 1): Promise<boolean> {
    this.refill();

    if (this.tokens >= tokensRequested) {
      this.tokens -= tokensRequested;
      return true;
    }

    return false;
  }

  private refill() {
    const now = Date.now();
    const timeSinceRefill = (now - this.lastRefill) / 1000;
    const tokensToAdd = Math.floor(timeSinceRefill * this.refillRate);
    
    this.tokens = Math.min(this.capacity, this.tokens + tokensToAdd);
    this.lastRefill = now;
  }

  getStatus() {
    this.refill();
    return {
      tokens: this.tokens,
      capacity: this.capacity,
      refillRate: this.refillRate
    };
  }
}

// Service Health Monitor
export class HealthMonitor {
  private services = new Map<string, {
    isHealthy: boolean;
    lastCheck: number;
    consecutiveFailures: number;
    responseTime?: number;
  }>();

  constructor(private checkInterval = 30000) {}

  registerService(
    name: string,
    healthCheck: () => Promise<{ healthy: boolean; responseTime?: number }>
  ) {
    this.services.set(name, {
      isHealthy: true,
      lastCheck: 0,
      consecutiveFailures: 0
    });

    // Start periodic health checks
    setInterval(async () => {
      await this.checkServiceHealth(name, healthCheck);
    }, this.checkInterval);
  }

  private async checkServiceHealth(
    name: string,
    healthCheck: () => Promise<{ healthy: boolean; responseTime?: number }>
  ) {
    const service = this.services.get(name);
    if (!service) return;

    const startTime = Date.now();

    try {
      const result = await healthCheck();
      const responseTime = Date.now() - startTime;

      if (result.healthy) {
        service.isHealthy = true;
        service.consecutiveFailures = 0;
        service.responseTime = result.responseTime || responseTime;
        console.log(`[HEALTH] ${name} is healthy (${responseTime}ms)`);
      } else {
        service.consecutiveFailures++;
        service.isHealthy = service.consecutiveFailures < 3;
        console.warn(`[HEALTH] ${name} failed health check (${service.consecutiveFailures} consecutive)`);
      }
    } catch (error) {
      service.consecutiveFailures++;
      service.isHealthy = service.consecutiveFailures < 3;
      console.error(`[HEALTH] ${name} health check error:`, error);
    }

    service.lastCheck = Date.now();
  }

  isServiceHealthy(name: string): boolean {
    return this.services.get(name)?.isHealthy ?? false;
  }

  getHealthStatus() {
    const status: any = {};
    for (const [name, service] of this.services) {
      status[name] = {
        isHealthy: service.isHealthy,
        lastCheck: new Date(service.lastCheck),
        consecutiveFailures: service.consecutiveFailures,
        responseTime: service.responseTime
      };
    }
    return status;
  }
}

// Graceful Shutdown Handler
export class GracefulShutdown {
  private shutdownHandlers: Array<() => Promise<void>> = [];
  private isShuttingDown = false;

  constructor() {
    this.setupSignalHandlers();
  }

  addShutdownHandler(handler: () => Promise<void>) {
    this.shutdownHandlers.push(handler);
  }

  private setupSignalHandlers() {
    const signals = ['SIGTERM', 'SIGINT', 'SIGUSR2'];
    
    signals.forEach(signal => {
      process.on(signal, async () => {
        if (this.isShuttingDown) return;
        
        console.log(`[SHUTDOWN] Received ${signal}, starting graceful shutdown...`);
        this.isShuttingDown = true;

        try {
          // Run all shutdown handlers
          await Promise.all(
            this.shutdownHandlers.map(handler => 
              Promise.race([
                handler(),
                new Promise((_, reject) => 
                  setTimeout(() => reject(new Error('Shutdown handler timeout')), 10000)
                )
              ])
            )
          );

          console.log('[SHUTDOWN] Graceful shutdown completed');
          process.exit(0);
        } catch (error) {
          console.error('[SHUTDOWN] Error during shutdown:', error);
          process.exit(1);
        }
      });
    });
  }
}

// Pre-configured service instances
export const serviceReliability = {
  // Circuit breakers for different services
  whatsappBreaker: new CircuitBreaker({
    failureThreshold: 5,
    resetTimeout: 60000, // 1 minute
    successThreshold: 3
  }),

  aiServiceBreaker: new CircuitBreaker({
    failureThreshold: 3,
    resetTimeout: 30000, // 30 seconds
    successThreshold: 2
  }),

  databaseBreaker: new CircuitBreaker({
    failureThreshold: 5,
    resetTimeout: 120000, // 2 minutes
    successThreshold: 3
  }),

  // Bulkhead for resource isolation
  bulkhead: new Bulkhead(10),

  // Rate limiters
  aiRateLimiter: new RateLimiter(10, 1), // 10 requests, 1 per second refill
  webhookRateLimiter: new RateLimiter(100, 10), // 100 requests, 10 per second refill

  // Health monitor
  healthMonitor: new HealthMonitor(30000),

  // Graceful shutdown
  shutdown: new GracefulShutdown()
};

// Utility functions for common patterns
export const reliabilityUtils = {
  // Combine circuit breaker with retry
  async executeWithCircuitBreakerAndRetry<T>(
    circuitBreaker: CircuitBreaker,
    fn: () => Promise<T>,
    retryOptions?: Parameters<typeof RetryHandler.retryWithBackoff>[1]
  ): Promise<T> {
    return circuitBreaker.execute(() =>
      RetryHandler.retryWithBackoff(fn, retryOptions)
    );
  },

  // Execute with all reliability patterns
  async executeResilient<T>(
    poolName: string,
    fn: () => Promise<T>,
    options: {
      timeout?: number;
      circuitBreaker?: CircuitBreaker;
      retryOptions?: Parameters<typeof RetryHandler.retryWithBackoff>[1];
      rateLimiter?: RateLimiter;
    } = {}
  ): Promise<T> {
    const {
      timeout = 30000,
      circuitBreaker,
      retryOptions,
      rateLimiter
    } = options;

    // Check rate limiting
    if (rateLimiter && !(await rateLimiter.acquire())) {
      throw new Error('Rate limit exceeded');
    }

    const executeWithResilience = async () => {
      return serviceReliability.bulkhead.execute(poolName, async () => {
        const execution = async () => {
          const wrappedFn = circuitBreaker 
            ? () => circuitBreaker.execute(fn)
            : fn;

          return retryOptions
            ? RetryHandler.retryWithBackoff(wrappedFn, retryOptions)
            : wrappedFn();
        };

        return TimeoutHandler.withTimeout(execution(), timeout);
      });
    };

    return executeWithResilience();
  }
};

// Note: Classes are already exported individually above
