const logger = require('../config/logger');

class RetryManager {
  constructor(options = {}) {
    this.maxRetries = options.maxRetries || 3;
    this.baseDelay = options.baseDelay || 1000;
    this.maxDelay = options.maxDelay || 30000;
    this.jitter = options.jitter || true;
    this.retryableErrors = options.retryableErrors || [
      'ECONNRESET',
      'ECONNREFUSED',
      'ETIMEDOUT',
      'ENOTFOUND',
      'EAI_AGAIN',
      'EHOSTUNREACH',
      'ECONNABORTED',
      'EPIPE',
      'ERR_NETWORK_ERROR',
      'ERR_SOCKET_TIMEOUT',
      'RATE_LIMIT_EXCEEDED',
      'TIMEOUT',
      'CIRCUIT_OPEN'
    ];
    
    // Metrics
    this.metrics = {
      totalRetries: 0,
      successfulRetries: 0,
      failedRetries: 0,
      averageRetryDelay: 0,
      retryAttempts: []
    };
    
    logger.info('RetryManager initialized', {
      maxRetries: this.maxRetries,
      baseDelay: this.baseDelay,
      maxDelay: this.maxDelay,
      jitter: this.jitter
    });
  }

  // Calculate delay with exponential backoff and jitter
  calculateDelay(attempt) {
    let delay = Math.min(this.baseDelay * Math.pow(2, attempt), this.maxDelay);
    
    if (this.jitter) {
      // Add random jitter (±25% of delay)
      const jitterAmount = delay * 0.25;
      delay = delay + (Math.random() * jitterAmount * 2) - jitterAmount;
    }
    
    return Math.max(0, Math.floor(delay));
  }

  // Check if error is retryable
  isRetryableError(error) {
    if (!error) return false;
    
    // Check error code
    if (error.code && this.retryableErrors.includes(error.code)) {
      return true;
    }
    
    // Check error message
    if (error.message) {
      return this.retryableErrors.some(retryableError => 
        error.message.includes(retryableError)
      );
    }
    
    // Check HTTP status codes
    if (error.status) {
      const retryableStatusCodes = [408, 429, 500, 502, 503, 504];
      return retryableStatusCodes.includes(error.status);
    }
    
    // Check for network errors
    if (error.networkError || error.request) {
      return true;
    }
    
    return false;
  }

  // Execute function with retry logic
  async execute(fn, options = {}) {
    const maxRetries = options.maxRetries || this.maxRetries;
    const baseDelay = options.baseDelay || this.baseDelay;
    const maxDelay = options.maxDelay || this.maxDelay;
    const retryCondition = options.retryCondition || this.isRetryableError.bind(this);
    const onRetry = options.onRetry || (() => {});
    const onSuccess = options.onSuccess || (() => {});
    const onFailure = options.onFailure || (() => {});
    
    let lastError = null;
    let attempt = 0;
    
    while (attempt <= maxRetries) {
      try {
        const result = await fn();
        
        // Success
        if (attempt > 0) {
          this.metrics.successfulRetries++;
          onSuccess({ attempt, result });
        }
        
        return result;
      } catch (error) {
        lastError = error;
        
        // Check if we should retry
        if (attempt === maxRetries || !retryCondition(error)) {
          this.metrics.failedRetries++;
          onFailure({ attempt, error, maxRetriesReached: attempt === maxRetries });
          throw error;
        }
        
        // Calculate delay
        const delay = this.calculateDelay(attempt);
        
        // Log retry attempt
        logger.warn(`Retry attempt ${attempt + 1}/${maxRetries + 1}`, {
          error: error.message,
          delay,
          attempt: attempt + 1,
          maxRetries: maxRetries + 1
        });
        
        // Update metrics
        this.metrics.totalRetries++;
        this.metrics.retryAttempts.push({
          attempt: attempt + 1,
          delay,
          error: error.message,
          timestamp: Date.now()
        });
        
        // Call retry callback
        onRetry({ attempt: attempt + 1, error, delay, nextAttempt: attempt + 2 });
        
        // Wait before retry
        await this.sleep(delay);
        
        attempt++;
      }
    }
    
    // This should never be reached, but just in case
    throw lastError;
  }

  // Execute with custom retry strategy
  async executeWithStrategy(fn, strategy) {
    const {
      maxRetries = this.maxRetries,
      delays = [], // Custom delay array
      condition = this.isRetryableError.bind(this),
      backoff = 'exponential' // exponential, linear, fixed, custom
    } = strategy;
    
    let lastError = null;
    let attempt = 0;
    
    while (attempt <= maxRetries) {
      try {
        const result = await fn();
        return result;
      } catch (error) {
        lastError = error;
        
        if (attempt === maxRetries || !condition(error)) {
          throw error;
        }
        
        // Calculate delay based on strategy
        let delay;
        switch (backoff) {
          case 'linear':
            delay = Math.min(this.baseDelay * (attempt + 1), this.maxDelay);
            break;
          case 'fixed':
            delay = this.baseDelay;
            break;
          case 'custom':
            delay = delays[attempt] || this.baseDelay;
            break;
          case 'exponential':
          default:
            delay = this.calculateDelay(attempt);
            break;
        }
        
        logger.warn(`Retry attempt ${attempt + 1}/${maxRetries + 1} (${backoff} backoff)`, {
          error: error.message,
          delay,
          strategy: backoff
        });
        
        await this.sleep(delay);
        attempt++;
      }
    }
    
    throw lastError;
  }

  // HTTP request with retry
  async fetchWithRetry(url, options = {}, retryOptions = {}) {
    const fetchFn = async () => {
      const response = await fetch(url, options);
      
      // Handle HTTP errors
      if (!response.ok) {
        const error = new Error(`HTTP ${response.status}: ${response.statusText}`);
        error.status = response.status;
        error.response = response;
        throw error;
      }
      
      return response;
    };
    
    return this.execute(fetchFn, retryOptions);
  }

  // Multiple operations with retry
  async executeAll(operations, options = {}) {
    const {
      concurrency = 1,
      maxRetries = this.maxRetries,
      stopOnFirstError = false
    } = options;
    
    const results = [];
    const errors = [];
    
    // Execute operations with controlled concurrency
    for (let i = 0; i < operations.length; i += concurrency) {
      const batch = operations.slice(i, i + concurrency);
      
      const batchPromises = batch.map(async (operation, index) => {
        try {
          const result = await this.execute(operation.fn, {
            maxRetries,
            ...operation.options
          });
          
          results[i + index] = {
            success: true,
            result,
            operation: operation.name || `Operation ${i + index}`
          };
        } catch (error) {
          errors.push({
            error,
            operation: operation.name || `Operation ${i + index}`,
            index: i + index
          });
          
          results[i + index] = {
            success: false,
            error,
            operation: operation.name || `Operation ${i + index}`
          };
          
          if (stopOnFirstError) {
            throw error;
          }
        }
      });
      
      await Promise.all(batchPromises);
    }
    
    return { results, errors };
  }

  // Retry with timeout
  async executeWithTimeout(fn, timeout = 30000, retryOptions = {}) {
    const timeoutFn = async () => {
      return new Promise((resolve, reject) => {
        const timer = setTimeout(() => {
          reject(new Error(`Operation timeout after ${timeout}ms`));
        }, timeout);

        fn()
          .then(result => {
            clearTimeout(timer);
            resolve(result);
          })
          .catch(error => {
            clearTimeout(timer);
            reject(error);
          });
      });
    };
    
    return this.execute(timeoutFn, retryOptions);
  }

  // Circuit breaker integration
  async executeWithCircuitBreaker(fn, circuitBreaker, options = {}) {
    const circuitFn = async () => {
      return circuitBreaker.execute(fn, options.timeout || 30000);
    };
    
    return this.execute(circuitFn, {
      ...options,
      retryCondition: (error) => {
        // Don't retry if circuit is open
        if (error.code === 'CIRCUIT_OPEN') {
          return false;
        }
        return options.retryCondition ? options.retryCondition(error) : this.isRetryableError(error);
      }
    });
  }

  // Sleep utility
  sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  // Get metrics
  getMetrics() {
    const averageRetryDelay = this.metrics.retryAttempts.length > 0
      ? this.metrics.retryAttempts.reduce((sum, attempt) => sum + attempt.delay, 0) / this.metrics.retryAttempts.length
      : 0;
    
    const successRate = this.metrics.totalRetries > 0
      ? (this.metrics.successfulRetries / this.metrics.totalRetries) * 100
      : 0;
    
    return {
      ...this.metrics,
      averageRetryDelay: parseFloat(averageRetryDelay.toFixed(2)),
      successRate: parseFloat(successRate.toFixed(2)),
      recentAttempts: this.metrics.retryAttempts.slice(-10) // Last 10 attempts
    };
  }

  // Reset metrics
  resetMetrics() {
    this.metrics = {
      totalRetries: 0,
      successfulRetries: 0,
      failedRetries: 0,
      averageRetryDelay: 0,
      retryAttempts: []
    };
    
    logger.info('RetryManager metrics reset');
  }

  // Health check
  healthCheck() {
    const metrics = this.getMetrics();
    const isHealthy = metrics.successRate > 50; // More than 50% success rate
    
    return {
      healthy: isHealthy,
      metrics,
      config: {
        maxRetries: this.maxRetries,
        baseDelay: this.baseDelay,
        maxDelay: this.maxDelay,
        jitter: this.jitter
      }
    };
  }

  // Add custom retryable error
  addRetryableError(error) {
    if (!this.retryableErrors.includes(error)) {
      this.retryableErrors.push(error);
      logger.info(`Added retryable error: ${error}`);
    }
  }

  // Remove retryable error
  removeRetryableError(error) {
    const index = this.retryableErrors.indexOf(error);
    if (index > -1) {
      this.retryableErrors.splice(index, 1);
      logger.info(`Removed retryable error: ${error}`);
    }
  }

  // Get retryable errors
  getRetryableErrors() {
    return [...this.retryableErrors];
  }

  // Configure retry settings
  configure(options = {}) {
    if (options.maxRetries !== undefined) {
      this.maxRetries = options.maxRetries;
    }
    if (options.baseDelay !== undefined) {
      this.baseDelay = options.baseDelay;
    }
    if (options.maxDelay !== undefined) {
      this.maxDelay = options.maxDelay;
    }
    if (options.jitter !== undefined) {
      this.jitter = options.jitter;
    }
    if (options.retryableErrors !== undefined) {
      this.retryableErrors = options.retryableErrors;
    }
    
    logger.info('RetryManager configured', options);
  }
}

// Create default instance
const retryManager = new RetryManager();

// Convenience functions
async function retryWithBackoff(fn, maxRetries = 3, baseDelay = 1000) {
  return retryManager.execute(fn, { maxRetries, baseDelay });
}

async function retryWithStrategy(fn, strategy) {
  return retryManager.executeWithStrategy(fn, strategy);
}

async function fetchWithRetry(url, options = {}, retryOptions = {}) {
  return retryManager.fetchWithRetry(url, options, retryOptions);
}

async function executeAllWithRetry(operations, options = {}) {
  return retryManager.executeAll(operations, options);
}

module.exports = {
  RetryManager,
  retryManager,
  retryWithBackoff,
  retryWithStrategy,
  fetchWithRetry,
  executeAllWithRetry
};