const { logger } = require('../config/logger');

// Circuit Breaker States
const STATES = {
    CLOSED: 'CLOSED',
    OPEN: 'OPEN',
    HALF_OPEN: 'HALF_OPEN'
};

// Circuit Breaker Class
class CircuitBreaker {
    constructor(operation, options = {}) {
        this.operation = operation;
        this.failureThreshold = options.failureThreshold || 5;
        this.resetTimeout = options.resetTimeout || 60000;
        this.monitoringPeriod = options.monitoringPeriod || 10000;
        this.expectedExceptionPredicate = options.expectedExceptionPredicate || (() => false);
        this.name = options.name || 'CircuitBreaker';
        
        this.state = STATES.CLOSED;
        this.failureCount = 0;
        this.lastFailureTime = null;
        this.nextAttempt = null;
        
        // Metrics
        this.totalRequests = 0;
        this.totalFailures = 0;
        this.consecutiveSuccesses = 0;
        this.metrics = {
            requests: 0,
            failures: 0,
            successes: 0,
            timeouts: 0,
            lastResetTime: Date.now()
        };
        
        // Event handlers
        this.eventHandlers = {
            onOpen: null,
            onClose: null,
            onHalfOpen: null,
            onSuccess: null,
            onFailure: null,
            onTimeout: null
        };
        
        // Start monitoring
        this.startMonitoring();
        
        logger.info(`Circuit breaker ${this.name} initialized`, {
            failureThreshold: this.failureThreshold,
            resetTimeout: this.resetTimeout
        });
    }
    
    async execute(...args) {
        this.totalRequests++;
        this.metrics.requests++;
        
        if (this.state === STATES.OPEN) {
            if (Date.now() < this.nextAttempt) {
                throw new Error(`Circuit breaker ${this.name} is OPEN`);
            }
            this.transitionToHalfOpen();
        }
        
        try {
            const result = await this.executeWithTimeout(this.operation, args);
            this.onSuccess();
            return result;
        } catch (error) {
            this.onFailure(error);
            throw error;
        }
    }
    
    async executeWithTimeout(operation, args) {
        return new Promise((resolve, reject) => {
            const timeout = setTimeout(() => {
                this.onTimeout();
                reject(new Error(`Circuit breaker ${this.name} timeout`));
            }, this.monitoringPeriod);
            
            operation(...args)
                .then(result => {
                    clearTimeout(timeout);
                    resolve(result);
                })
                .catch(error => {
                    clearTimeout(timeout);
                    reject(error);
                });
        });
    }
    
    onSuccess() {
        this.consecutiveSuccesses++;
        this.metrics.successes++;
        
        if (this.state === STATES.HALF_OPEN) {
            this.transitionToClosed();
        }
        
        if (this.eventHandlers.onSuccess) {
            this.eventHandlers.onSuccess();
        }
        
        logger.debug(`Circuit breaker ${this.name} success`, {
            consecutiveSuccesses: this.consecutiveSuccesses,
            state: this.state
        });
    }
    
    onFailure(error) {
        this.failureCount++;
        this.totalFailures++;
        this.metrics.failures++;
        this.lastFailureTime = Date.now();
        this.consecutiveSuccesses = 0;
        
        if (this.state === STATES.HALF_OPEN) {
            this.transitionToOpen();
        } else if (this.failureCount >= this.failureThreshold) {
            this.transitionToOpen();
        }
        
        if (this.eventHandlers.onFailure) {
            this.eventHandlers.onFailure(error);
        }
        
        logger.warn(`Circuit breaker ${this.name} failure`, {
            failureCount: this.failureCount,
            error: error.message,
            state: this.state
        });
    }
    
    onTimeout() {
        this.metrics.timeouts++;
        
        if (this.eventHandlers.onTimeout) {
            this.eventHandlers.onTimeout();
        }
        
        logger.warn(`Circuit breaker ${this.name} timeout`);
    }
    
    transitionToOpen() {
        this.state = STATES.OPEN;
        this.nextAttempt = Date.now() + this.resetTimeout;
        
        if (this.eventHandlers.onOpen) {
            this.eventHandlers.onOpen();
        }
        
        logger.warn(`Circuit breaker ${this.name} opened`, {
            nextAttempt: new Date(this.nextAttempt).toISOString()
        });
    }
    
    transitionToClosed() {
        this.state = STATES.CLOSED;
        this.failureCount = 0;
        this.consecutiveSuccesses = 0;
        this.metrics.lastResetTime = Date.now();
        
        if (this.eventHandlers.onClose) {
            this.eventHandlers.onClose();
        }
        
        logger.info(`Circuit breaker ${this.name} closed`);
    }
    
    transitionToHalfOpen() {
        this.state = STATES.HALF_OPEN;
        
        if (this.eventHandlers.onHalfOpen) {
            this.eventHandlers.onHalfOpen();
        }
        
        logger.info(`Circuit breaker ${this.name} half-open`);
    }
    
    getState() {
        return this.state;
    }
    
    getMetrics() {
        return {
            ...this.metrics,
            state: this.state,
            failureCount: this.failureCount,
            consecutiveSuccesses: this.consecutiveSuccesses,
            uptime: this.calculateUptime()
        };
    }
    
    calculateUptime() {
        const now = Date.now();
        const uptime = now - this.metrics.lastResetTime;
        return Math.round(uptime / 1000); // seconds
    }
    
    forceOpen() {
        this.transitionToOpen();
    }
    
    forceClose() {
        this.transitionToClosed();
    }
    
    reset() {
        this.failureCount = 0;
        this.consecutiveSuccesses = 0;
        this.lastFailureTime = null;
        this.nextAttempt = null;
        this.state = STATES.CLOSED;
        this.metrics.lastResetTime = Date.now();
        
        logger.info(`Circuit breaker ${this.name} reset`);
    }
    
    isAvailable() {
        return this.state !== STATES.OPEN;
    }
    
    getTimeUntilNextAttempt() {
        if (this.state !== STATES.OPEN) {
            return 0;
        }
        return Math.max(0, this.nextAttempt - Date.now());
    }
    
    on(event, handler) {
        if (this.eventHandlers.hasOwnProperty(`on${event.charAt(0).toUpperCase() + event.slice(1)}`)) {
            this.eventHandlers[`on${event.charAt(0).toUpperCase() + event.slice(1)}`] = handler;
        }
    }
    
    startMonitoring() {
        setInterval(() => {
            this.monitor();
        }, this.monitoringPeriod);
    }
    
    monitor() {
        logger.debug(`Circuit breaker ${this.name} monitoring`, {
            state: this.state,
            failureCount: this.failureCount,
            consecutiveSuccesses: this.consecutiveSuccesses
        });
    }
    
    healthCheck() {
        return {
            name: this.name,
            state: this.state,
            isAvailable: this.isAvailable(),
            metrics: this.getMetrics(),
            timestamp: new Date().toISOString()
        };
    }
}

// Circuit Breaker Registry
class CircuitBreakerRegistry {
    constructor() {
        this.breakers = new Map();
    }
    
    create(name, operation, options = {}) {
        if (this.breakers.has(name)) {
            logger.warn(`Circuit breaker ${name} already exists, replacing`);
        }
        
        const breaker = new CircuitBreaker(operation, { ...options, name });
        this.breakers.set(name, breaker);
        
        logger.info(`Circuit breaker ${name} created`);
        return breaker;
    }
    
    get(name) {
        return this.breakers.get(name);
    }
    
    remove(name) {
        const breaker = this.breakers.get(name);
        if (breaker) {
            this.breakers.delete(name);
            logger.info(`Circuit breaker ${name} removed`);
            return true;
        }
        return false;
    }
    
    getAll() {
        return Array.from(this.breakers.values());
    }
    
    getAllMetrics() {
        const metrics = {};
        for (const [name, breaker] of this.breakers) {
            metrics[name] = breaker.getMetrics();
        }
        return metrics;
    }
    
    healthCheck() {
        const health = {
            status: 'healthy',
            breakers: {},
            timestamp: new Date().toISOString()
        };
        
        for (const [name, breaker] of this.breakers) {
            health.breakers[name] = breaker.healthCheck();
        }
        
        return health;
    }
    
    resetAll() {
        for (const breaker of this.breakers.values()) {
            breaker.reset();
        }
        logger.info('All circuit breakers reset');
    }
}

// Create registry instance
const registry = new CircuitBreakerRegistry();

// Factory function
function createCircuitBreaker(operation, options = {}) {
    const name = options.name || `breaker_${Date.now()}`;
    return registry.create(name, operation, options);
}

module.exports = {
    CircuitBreaker,
    CircuitBreakerRegistry,
    createCircuitBreaker,
    registry,
    STATES
};