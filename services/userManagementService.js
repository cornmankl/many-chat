const { PrismaClient } = require('@prisma/client');
const logger = require('../config/logger');
const cache = require('../config/cache');
const encryption = require('../config/encryption');
const { createCircuitBreaker } = require('../utils/circuitBreaker');
const { retryWithBackoff } = require('../utils/retry');

const prisma = new PrismaClient();

// Circuit breaker for database operations
const dbCircuitBreaker = createCircuitBreaker('user-management-db', {
  failureThreshold: 3,
  resetTimeout: 30000
});

// User roles and permissions
const USER_ROLES = {
  USER: 'user',
  ADMIN: 'admin',
  MODERATOR: 'moderator',
  VIEWER: 'viewer'
};

const PERMISSIONS = {
  // Bot permissions
  BOT_CREATE: 'bot:create',
  BOT_READ: 'bot:read',
  BOT_UPDATE: 'bot:update',
  BOT_DELETE: 'bot:delete',
  
  // Template permissions
  TEMPLATE_CREATE: 'template:create',
  TEMPLATE_READ: 'template:read',
  TEMPLATE_UPDATE: 'template:update',
  TEMPLATE_DELETE: 'template:delete',
  
  // Analytics permissions
  ANALYTICS_VIEW: 'analytics:view',
  ANALYTICS_EXPORT: 'analytics:export',
  
  // User management permissions
  USER_CREATE: 'user:create',
  USER_READ: 'user:read',
  USER_UPDATE: 'user:update',
  USER_DELETE: 'user:delete',
  
  // System permissions
  SYSTEM_ADMIN: 'system:admin',
  SYSTEM_MONITOR: 'system:monitor'
};

// Role permissions mapping
const ROLE_PERMISSIONS = {
  [USER_ROLES.USER]: [
    PERMISSIONS.BOT_CREATE,
    PERMISSIONS.BOT_READ,
    PERMISSIONS.BOT_UPDATE,
    PERMISSIONS.BOT_DELETE,
    PERMISSIONS.TEMPLATE_CREATE,
    PERMISSIONS.TEMPLATE_READ,
    PERMISSIONS.TEMPLATE_UPDATE,
    PERMISSIONS.TEMPLATE_DELETE,
    PERMISSIONS.ANALYTICS_VIEW
  ],
  [USER_ROLES.MODERATOR]: [
    PERMISSIONS.BOT_CREATE,
    PERMISSIONS.BOT_READ,
    PERMISSIONS.BOT_UPDATE,
    PERMISSIONS.BOT_DELETE,
    PERMISSIONS.TEMPLATE_CREATE,
    PERMISSIONS.TEMPLATE_READ,
    PERMISSIONS.TEMPLATE_UPDATE,
    PERMISSIONS.TEMPLATE_DELETE,
    PERMISSIONS.ANALYTICS_VIEW,
    PERMISSIONS.ANALYTICS_EXPORT,
    PERMISSIONS.USER_READ
  ],
  [USER_ROLES.ADMIN]: [
    PERMISSIONS.BOT_CREATE,
    PERMISSIONS.BOT_READ,
    PERMISSIONS.BOT_UPDATE,
    PERMISSIONS.BOT_DELETE,
    PERMISSIONS.TEMPLATE_CREATE,
    PERMISSIONS.TEMPLATE_READ,
    PERMISSIONS.TEMPLATE_UPDATE,
    PERMISSIONS.TEMPLATE_DELETE,
    PERMISSIONS.ANALYTICS_VIEW,
    PERMISSIONS.ANALYTICS_EXPORT,
    PERMISSIONS.USER_CREATE,
    PERMISSIONS.USER_READ,
    PERMISSIONS.USER_UPDATE,
    PERMISSIONS.SYSTEM_MONITOR
  ],
  [USER_ROLES.VIEWER]: [
    PERMISSIONS.BOT_READ,
    PERMISSIONS.TEMPLATE_READ,
    PERMISSIONS.ANALYTICS_VIEW
  ]
};

class UserManagementService {
  constructor() {
    this.sessionCache = new Map();
    this.failedLoginAttempts = new Map();
    this.maxLoginAttempts = 5;
    this.lockoutDuration = 15 * 60 * 1000; // 15 minutes
  }

  /**
   * Create a new user
   */
  async createUser(userData, createdBy = null) {
    try {
      // Validate input
      this.validateUserData(userData);
      
      // Check if user already exists
      const existingUser = await dbCircuitBreaker.execute(async () => {
        return await prisma.user.findFirst({
          where: {
            OR: [
              { email: userData.email },
              { username: userData.username }
            ]
          }
        });
      });
      
      if (existingUser) {
        if (existingUser.email === userData.email) {
          throw new Error('User with this email already exists');
        }
        if (existingUser.username === userData.username) {
          throw new Error('User with this username already exists');
        }
      }
      
      // Hash password
      const passwordHash = encryption.hashPassword(userData.password);
      
      // Set default role if not provided
      const role = userData.role || USER_ROLES.USER;
      
      // Get permissions for role
      const permissions = ROLE_PERMISSIONS[role] || [];
      
      // Create user
      const user = await dbCircuitBreaker.execute(async () => {
        return await prisma.user.create({
          data: {
            username: userData.username,
            email: userData.email,
            password: passwordHash.hash,
            salt: passwordHash.salt,
            role,
            permissions,
            isActive: userData.isActive !== undefined ? userData.isActive : true,
            profile: userData.profile || {},
            preferences: userData.preferences || {},
            createdBy
          },
          select: {
            id: true,
            username: true,
            email: true,
            role: true,
            permissions: true,
            isActive: true,
            profile: true,
            preferences: true,
            createdAt: true,
            lastLogin: true
          }
        });
      });
      
      // Clear user cache
      await this.clearUserCache(user.id);
      
      logger.info(`Created new user: ${user.username} (${user.email})`);
      return user;
    } catch (error) {
      logger.error('Failed to create user:', error);
      throw error;
    }
  }

  /**
   * Authenticate user
   */
  async authenticateUser(email, password, ipAddress = null) {
    try {
      // Check if user is locked out
      const lockoutKey = `login_lockout:${email}`;
      const lockoutInfo = await cache.get(lockoutKey);
      
      if (lockoutInfo && lockoutInfo.lockedUntil > Date.now()) {
        throw new Error('Account temporarily locked due to multiple failed login attempts');
      }
      
      // Get user
      const user = await dbCircuitBreaker.execute(async () => {
        return await prisma.user.findUnique({
          where: { email },
          select: {
            id: true,
            username: true,
            email: true,
            password: true,
            salt: true,
            role: true,
            permissions: true,
            isActive: true,
            profile: true,
            preferences: true,
            lastLogin: true,
            failedLoginAttempts: true,
            lockedUntil: true
          }
        });
      });
      
      if (!user) {
        await this.recordFailedLogin(email, ipAddress);
        throw new Error('Invalid email or password');
      }
      
      if (!user.isActive) {
        throw new Error('Account is deactivated');
      }
      
      if (user.lockedUntil && user.lockedUntil > Date.now()) {
        throw new Error('Account is temporarily locked');
      }
      
      // Verify password
      const isValidPassword = encryption.verifyPassword(password, user.password, user.salt);
      
      if (!isValidPassword) {
        await this.recordFailedLogin(email, ipAddress, user.id);
        throw new Error('Invalid email or password');
      }
      
      // Reset failed login attempts
      await this.resetFailedLoginAttempts(user.id);
      
      // Update last login
      await dbCircuitBreaker.execute(async () => {
        return await prisma.user.update({
          where: { id: user.id },
          data: {
            lastLogin: new Date(),
            failedLoginAttempts: 0,
            lockedUntil: null
          }
        });
      });
      
      // Clear login lockout cache
      await cache.del(lockoutKey);
      
      // Return user without password
      const { password: _, salt: __, ...userWithoutPassword } = user;
      
      logger.info(`User authenticated: ${user.username} (${user.email}) from IP: ${ipAddress}`);
      return userWithoutPassword;
    } catch (error) {
      logger.error(`Authentication failed for ${email}:`, error);
      throw error;
    }
  }

  /**
   * Record failed login attempt
   */
  async recordFailedLogin(email, ipAddress, userId = null) {
    try {
      const attemptsKey = `login_attempts:${email}`;
      const attempts = await cache.get(attemptsKey) || 0;
      const newAttempts = attempts + 1;
      
      // Update cache
      await cache.set(attemptsKey, newAttempts, this.lockoutDuration);
      
      // Lock account if max attempts reached
      if (newAttempts >= this.maxLoginAttempts) {
        const lockoutKey = `login_lockout:${email}`;
        await cache.set(lockoutKey, {
          lockedUntil: Date.now() + this.lockoutDuration,
          attempts: newAttempts,
          ipAddress
        }, this.lockoutDuration);
        
        // Update database if user ID is available
        if (userId) {
          await dbCircuitBreaker.execute(async () => {
            return await prisma.user.update({
              where: { id: userId },
              data: {
                failedLoginAttempts: newAttempts,
                lockedUntil: new Date(Date.now() + this.lockoutDuration)
              }
            });
          });
        }
        
        logger.warn(`Account locked for ${email} after ${newAttempts} failed attempts from IP: ${ipAddress}`);
      } else if (userId) {
        // Update failed attempts in database
        await dbCircuitBreaker.execute(async () => {
          return await prisma.user.update({
            where: { id: userId },
            data: { failedLoginAttempts: newAttempts }
          });
        });
      }
    } catch (error) {
      logger.error('Failed to record failed login attempt:', error);
    }
  }

  /**
   * Reset failed login attempts
   */
  async resetFailedLoginAttempts(userId) {
    try {
      const user = await dbCircuitBreaker.execute(async () => {
        return await prisma.user.findUnique({
          where: { id: userId },
          select: { email: true }
        });
      });
      
      if (user) {
        const attemptsKey = `login_attempts:${user.email}`;
        const lockoutKey = `login_lockout:${user.email}`;
        
        await cache.del(attemptsKey);
        await cache.del(lockoutKey);
      }
    } catch (error) {
      logger.error('Failed to reset failed login attempts:', error);
    }
  }

  /**
   * Get user by ID
   */
  async getUserById(userId, includeSensitive = false) {
    try {
      const cacheKey = `user:${userId}`;
      let user = await cache.get(cacheKey);
      
      if (!user) {
        user = await dbCircuitBreaker.execute(async () => {
          return await prisma.user.findUnique({
            where: { id: userId },
            select: {
              id: true,
              username: true,
              email: true,
              role: true,
              permissions: true,
              isActive: true,
              profile: true,
              preferences: true,
              createdAt: true,
              updatedAt: true,
              lastLogin: true,
              ...(includeSensitive && {
                password: true,
                salt: true,
                failedLoginAttempts: true,
                lockedUntil: true
              })
            }
          });
        });
        
        if (user) {
          // Cache for 10 minutes
          await cache.set(cacheKey, user, 600);
        }
      }
      
      return user;
    } catch (error) {
      logger.error(`Failed to get user ${userId}:`, error);
      throw error;
    }
  }

  /**
   * Update user
   */
  async updateUser(userId, updateData, updatedBy = null) {
    try {
      // Validate update data
      if (updateData.email || updateData.username) {
        // Check if email or username is already taken by another user
        const existingUser = await dbCircuitBreaker.execute(async () => {
          return await prisma.user.findFirst({
            where: {
              AND: [
                { id: { not: userId } },
                {
                  OR: [
                    updateData.email ? { email: updateData.email } : {},
                    updateData.username ? { username: updateData.username } : {}
                  ].filter(condition => Object.keys(condition).length > 0)
                }
              ]
            }
          });
        });
        
        if (existingUser) {
          if (existingUser.email === updateData.email) {
            throw new Error('User with this email already exists');
          }
          if (existingUser.username === updateData.username) {
            throw new Error('User with this username already exists');
          }
        }
      }
      
      // Hash password if provided
      if (updateData.password) {
        const passwordHash = encryption.hashPassword(updateData.password);
        updateData.password = passwordHash.hash;
        updateData.salt = passwordHash.salt;
      }
      
      // Update permissions if role is changed
      if (updateData.role) {
        updateData.permissions = ROLE_PERMISSIONS[updateData.role] || [];
      }
      
      // Add audit info
      updateData.updatedBy = updatedBy;
      updateData.updatedAt = new Date();
      
      const user = await dbCircuitBreaker.execute(async () => {
        return await prisma.user.update({
          where: { id: userId },
          data: updateData,
          select: {
            id: true,
            username: true,
            email: true,
            role: true,
            permissions: true,
            isActive: true,
            profile: true,
            preferences: true,
            createdAt: true,
            updatedAt: true,
            lastLogin: true
          }
        });
      });
      
      // Clear cache
      await this.clearUserCache(userId);
      
      logger.info(`Updated user: ${user.username} (${user.email})`);
      return user;
    } catch (error) {
      logger.error(`Failed to update user ${userId}:`, error);
      throw error;
    }
  }

  /**
   * Delete user
   */
  async deleteUser(userId, deletedBy = null) {
    try {
      // Get user for logging
      const user = await this.getUserById(userId);
      
      if (!user) {
        throw new Error('User not found');
      }
      
      // Soft delete by deactivating
      await dbCircuitBreaker.execute(async () => {
        return await prisma.user.update({
          where: { id: userId },
          data: {
            isActive: false,
            deletedAt: new Date(),
            deletedBy
          }
        });
      });
      
      // Clear cache
      await this.clearUserCache(userId);
      
      logger.info(`Deleted user: ${user.username} (${user.email})`);
      return true;
    } catch (error) {
      logger.error(`Failed to delete user ${userId}:`, error);
      throw error;
    }
  }

  /**
   * Block user
   */
  async blockUser(userId, reason, blockedBy = null) {
    try {
      const user = await dbCircuitBreaker.execute(async () => {
        return await prisma.user.update({
          where: { id: userId },
          data: {
            isActive: false,
            blockedAt: new Date(),
            blockedReason: reason,
            blockedBy
          }
        });
      });
      
      // Clear cache
      await this.clearUserCache(userId);
      
      logger.info(`Blocked user: ${user.username} (${user.email}) - Reason: ${reason}`);
      return user;
    } catch (error) {
      logger.error(`Failed to block user ${userId}:`, error);
      throw error;
    }
  }

  /**
   * Unblock user
   */
  async unblockUser(userId, unblockedBy = null) {
    try {
      const user = await dbCircuitBreaker.execute(async () => {
        return await prisma.user.update({
          where: { id: userId },
          data: {
            isActive: true,
            blockedAt: null,
            blockedReason: null,
            blockedBy: null,
            unblockedAt: new Date(),
            unblockedBy
          }
        });
      });
      
      // Clear cache
      await this.clearUserCache(userId);
      
      logger.info(`Unblocked user: ${user.username} (${user.email})`);
      return user;
    } catch (error) {
      logger.error(`Failed to unblock user ${userId}:`, error);
      throw error;
    }
  }

  /**
   * Update user preferences
   */
  async updateUserPreferences(userId, preferences) {
    try {
      const user = await dbCircuitBreaker.execute(async () => {
        return await prisma.user.update({
          where: { id: userId },
          data: {
            preferences: {
              ...preferences,
              updatedAt: new Date()
            }
          },
          select: {
            id: true,
            username: true,
            email: true,
            preferences: true
          }
        });
      });
      
      // Clear cache
      await this.clearUserCache(userId);
      
      return user;
    } catch (error) {
      logger.error(`Failed to update preferences for user ${userId}:`, error);
      throw error;
    }
  }

  /**
   * Check if user has permission
   */
  async hasPermission(userId, permission) {
    try {
      const user = await this.getUserById(userId);
      
      if (!user || !user.isActive) {
        return false;
      }
      
      return user.permissions.includes(permission);
    } catch (error) {
      logger.error(`Failed to check permission for user ${userId}:`, error);
      return false;
    }
  }

  /**
   * Check if user has any of the specified permissions
   */
  async hasAnyPermission(userId, permissions) {
    try {
      const user = await this.getUserById(userId);
      
      if (!user || !user.isActive) {
        return false;
      }
      
      return permissions.some(permission => user.permissions.includes(permission));
    } catch (error) {
      logger.error(`Failed to check permissions for user ${userId}:`, error);
      return false;
    }
  }

  /**
   * Check if user has all specified permissions
   */
  async hasAllPermissions(userId, permissions) {
    try {
      const user = await this.getUserById(userId);
      
      if (!user || !user.isActive) {
        return false;
      }
      
      return permissions.every(permission => user.permissions.includes(permission));
    } catch (error) {
      logger.error(`Failed to check permissions for user ${userId}:`, error);
      return false;
    }
  }

  /**
   * Get users with pagination and filtering
   */
  async getUsers(options = {}) {
    try {
      const {
        page = 1,
        limit = 20,
        search,
        role,
        isActive,
        sortBy = 'createdAt',
        sortOrder = 'desc'
      } = options;
      
      const where = {};
      
      if (search) {
        where.OR = [
          { username: { contains: search, mode: 'insensitive' } },
          { email: { contains: search, mode: 'insensitive' } }
        ];
      }
      
      if (role) {
        where.role = role;
      }
      
      if (isActive !== undefined) {
        where.isActive = isActive;
      }
      
      const skip = (page - 1) * limit;
      
      const [users, total] = await Promise.all([
        dbCircuitBreaker.execute(async () => {
          return await prisma.user.findMany({
            where,
            select: {
              id: true,
              username: true,
              email: true,
              role: true,
              permissions: true,
              isActive: true,
              profile: true,
              createdAt: true,
              updatedAt: true,
              lastLogin: true,
              failedLoginAttempts: true,
              lockedUntil: true
            },
            orderBy: { [sortBy]: sortOrder },
            skip,
            take: limit
          });
        }),
        dbCircuitBreaker.execute(async () => {
          return await prisma.user.count({ where });
        })
      ]);
      
      return {
        users,
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit)
        }
      };
    } catch (error) {
      logger.error('Failed to get users:', error);
      throw error;
    }
  }

  /**
   * Change user password
   */
  async changePassword(userId, currentPassword, newPassword) {
    try {
      // Get user with password
      const user = await this.getUserById(userId, true);
      
      if (!user) {
        throw new Error('User not found');
      }
      
      // Verify current password
      const isValidPassword = encryption.verifyPassword(currentPassword, user.password, user.salt);
      
      if (!isValidPassword) {
        throw new Error('Current password is incorrect');
      }
      
      // Hash new password
      const passwordHash = encryption.hashPassword(newPassword);
      
      // Update password
      await dbCircuitBreaker.execute(async () => {
        return await prisma.user.update({
          where: { id: userId },
          data: {
            password: passwordHash.hash,
            salt: passwordHash.salt,
            passwordChangedAt: new Date()
          }
        });
      });
      
      // Clear cache
      await this.clearUserCache(userId);
      
      logger.info(`Password changed for user: ${user.username} (${user.email})`);
      return true;
    } catch (error) {
      logger.error(`Failed to change password for user ${userId}:`, error);
      throw error;
    }
  }

  /**
   * Reset user password
   */
  async resetPassword(userId, newPassword, resetBy = null) {
    try {
      // Hash new password
      const passwordHash = encryption.hashPassword(newPassword);
      
      // Update password
      await dbCircuitBreaker.execute(async () => {
        return await prisma.user.update({
          where: { id: userId },
          data: {
            password: passwordHash.hash,
            salt: passwordHash.salt,
            passwordChangedAt: new Date(),
            passwordResetAt: new Date(),
            resetBy
          }
        });
      });
      
      // Clear cache
      await this.clearUserCache(userId);
      
      logger.info(`Password reset for user ${userId} by ${resetBy}`);
      return true;
    } catch (error) {
      logger.error(`Failed to reset password for user ${userId}:`, error);
      throw error;
    }
  }

  /**
   * Validate user data
   */
  validateUserData(userData) {
    if (!userData.username || userData.username.trim().length < 3) {
      throw new Error('Username must be at least 3 characters long');
    }
    
    if (!userData.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(userData.email)) {
      throw new Error('Valid email is required');
    }
    
    if (userData.password && userData.password.length < 8) {
      throw new Error('Password must be at least 8 characters long');
    }
    
    if (userData.role && !Object.values(USER_ROLES).includes(userData.role)) {
      throw new Error('Invalid user role');
    }
  }

  /**
   * Clear user cache
   */
  async clearUserCache(userId) {
    try {
      await cache.del(`user:${userId}`);
      logger.debug(`Cleared cache for user ${userId}`);
    } catch (error) {
      logger.error(`Failed to clear cache for user ${userId}:`, error);
    }
  }

  /**
   * Get user statistics
   */
  async getUserStatistics() {
    try {
      const cacheKey = 'user_statistics';
      let stats = await cache.get(cacheKey);
      
      if (!stats) {
        const [
          totalUsers,
          activeUsers,
          usersByRole,
          recentLogins
        ] = await Promise.all([
          // Total users
          dbCircuitBreaker.execute(async () => {
            return await prisma.user.count();
          }),
          
          // Active users
          dbCircuitBreaker.execute(async () => {
            return await prisma.user.count({
              where: { isActive: true }
            });
          }),
          
          // Users by role
          dbCircuitBreaker.execute(async () => {
            return await prisma.user.groupBy({
              by: ['role'],
              _count: true
            });
          }),
          
          // Recent logins (last 7 days)
          dbCircuitBreaker.execute(async () => {
            const sevenDaysAgo = new Date();
            sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
            
            return await prisma.user.count({
              where: {
                lastLogin: {
                  gte: sevenDaysAgo
                }
              }
            });
          })
        ]);
        
        const roleCounts = {};
        usersByRole.forEach(stat => {
          roleCounts[stat.role] = stat._count;
        });
        
        stats = {
          totalUsers,
          activeUsers,
          inactiveUsers: totalUsers - activeUsers,
          usersByRole: roleCounts,
          recentLogins
        };
        
        // Cache for 5 minutes
        await cache.set(cacheKey, stats, 300);
      }
      
      return stats;
    } catch (error) {
      logger.error('Failed to get user statistics:', error);
      throw error;
    }
  }

  /**
   * Health check
   */
  async healthCheck() {
    try {
      // Test database connection
      await dbCircuitBreaker.execute(async () => {
        return await prisma.$queryRaw`SELECT 1`;
      });
      
      // Test cache
      await cache.healthCheck();
      
      return {
        status: 'healthy',
        database: 'connected',
        cache: 'connected',
        roles: Object.keys(USER_ROLES).length,
        permissions: Object.keys(PERMISSIONS).length
      };
    } catch (error) {
      logger.error('User management service health check failed:', error);
      return {
        status: 'unhealthy',
        error: error.message
      };
    }
  }
}

module.exports = {
  UserManagementService: new UserManagementService(),
  USER_ROLES,
  PERMISSIONS,
  ROLE_PERMISSIONS
};
