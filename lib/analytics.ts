import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

export interface AnalyticsMetric {
  id: string
  botId: string
  metricType: string
  value: number
  metadata?: any
  date: Date
}

export interface DashboardStats {
  totalBots: number
  activeBots: number
  totalMessages: number
  totalConversations: number
  activeConversations: number
  avgResponseTime: number
  messagesByDirection: {
    incoming: number
    outgoing: number
  }
  messagesByStatus: {
    [status: string]: number
  }
  botStatusCounts: {
    [status: string]: number
  }
  aiServiceUsage: {
    totalRequests: number
    totalTokens: number
    averageResponseTime: number
    successRate: number
  }
}

export interface TimeSeriesData {
  date: string
  value: number
  metadata?: any
}

export interface ConversationMetrics {
  totalConversations: number
  activeConversations: number
  avgMessagesPerConversation: number
  engagementRate: number
  responseRate: number
}

export class AnalyticsService {
  /**
   * Record a metric
   */
  static async recordMetric(
    botId: string,
    metricType: string,
    value: number,
    metadata?: any
  ): Promise<void> {
    await prisma.analytics.create({
      data: {
        botId,
        metricType,
        value,
        metadata: metadata ? JSON.stringify(metadata) : null
      }
    })
  }

  /**
   * Get dashboard statistics for a user
   */
  static async getDashboardStats(userId: string): Promise<DashboardStats> {
    // Get user's bots
    const userBots = await prisma.bot.findMany({
      where: { userId },
      select: { id: true }
    })
    const botIds = userBots.map(bot => bot.id)

    if (botIds.length === 0) {
      return {
        totalBots: 0,
        activeBots: 0,
        totalMessages: 0,
        totalConversations: 0,
        activeConversations: 0,
        avgResponseTime: 0,
        messagesByDirection: { incoming: 0, outgoing: 0 },
        messagesByStatus: {},
        botStatusCounts: {},
        aiServiceUsage: {
          totalRequests: 0,
          totalTokens: 0,
          averageResponseTime: 0,
          successRate: 0
        }
      }
    }

    // Bot statistics
    const botStats = await prisma.bot.groupBy({
      by: ['status'],
      where: { userId },
      _count: true
    })

    const botStatusCounts: { [status: string]: number } = {}
    let activeBots = 0
    let totalBots = 0

    botStats.forEach(stat => {
      botStatusCounts[stat.status] = stat._count
      totalBots += stat._count
      if (stat.status === 'CONNECTED') {
        activeBots = stat._count
      }
    })

    // Message statistics
    const messageStats = await prisma.message.groupBy({
      by: ['direction', 'status'],
      where: { botId: { in: botIds } },
      _count: true
    })

    let totalMessages = 0
    const messagesByDirection = { incoming: 0, outgoing: 0 }
    const messagesByStatus: { [status: string]: number } = {}

    messageStats.forEach(stat => {
      totalMessages += stat._count
      messagesByDirection[stat.direction.toLowerCase() as 'incoming' | 'outgoing'] += stat._count
      messagesByStatus[stat.status] = (messagesByStatus[stat.status] || 0) + stat._count
    })

    // Conversation statistics
    const conversationStats = await prisma.conversation.aggregate({
      where: { botId: { in: botIds } },
      _count: true
    })

    const activeConversationStats = await prisma.conversation.aggregate({
      where: { 
        botId: { in: botIds },
        isActive: true
      },
      _count: true
    })

    // AI Service statistics
    const aiStats = await prisma.aIService.aggregate({
      where: { userId },
      _sum: {
        requests: true,
        tokens: true
      },
      _avg: {
        requests: true
      }
    })

    // Calculate average response time (mock calculation)
    const avgResponseTime = await this.calculateAverageResponseTime(botIds)

    return {
      totalBots,
      activeBots,
      totalMessages,
      totalConversations: conversationStats._count || 0,
      activeConversations: activeConversationStats._count || 0,
      avgResponseTime,
      messagesByDirection,
      messagesByStatus,
      botStatusCounts,
      aiServiceUsage: {
        totalRequests: aiStats._sum.requests || 0,
        totalTokens: aiStats._sum.tokens || 0,
        averageResponseTime: 0, // Will be calculated from AILog
        successRate: 0 // Will be calculated from AILog
      }
    }
  }

  /**
   * Get time series data for a specific metric
   */
  static async getTimeSeriesData(
    userId: string,
    metricType: string,
    days: number = 30
  ): Promise<TimeSeriesData[]> {
    const startDate = new Date()
    startDate.setDate(startDate.getDate() - days)

    const userBots = await prisma.bot.findMany({
      where: { userId },
      select: { id: true }
    })
    const botIds = userBots.map(bot => bot.id)

    if (botIds.length === 0) return []

    const metrics = await prisma.analytics.findMany({
      where: {
        botId: { in: botIds },
        metricType,
        date: { gte: startDate }
      },
      orderBy: { date: 'asc' }
    })

    // Group by date
    const groupedData: { [date: string]: { total: number; count: number; metadata?: any } } = {}

    metrics.forEach(metric => {
      const dateKey = metric.date.toISOString().split('T')[0]
      if (!groupedData[dateKey]) {
        groupedData[dateKey] = { total: 0, count: 0 }
      }
      groupedData[dateKey].total += metric.value
      groupedData[dateKey].count += 1
      if (metric.metadata) {
        groupedData[dateKey].metadata = JSON.parse(metric.metadata)
      }
    })

    return Object.entries(groupedData).map(([date, data]) => ({
      date,
      value: data.total / data.count, // Average value
      metadata: data.metadata
    }))
  }

  /**
   * Get conversation metrics
   */
  static async getConversationMetrics(userId: string): Promise<ConversationMetrics> {
    const userBots = await prisma.bot.findMany({
      where: { userId },
      select: { id: true }
    })
    const botIds = userBots.map(bot => bot.id)

    if (botIds.length === 0) {
      return {
        totalConversations: 0,
        activeConversations: 0,
        avgMessagesPerConversation: 0,
        engagementRate: 0,
        responseRate: 0
      }
    }

    const conversationStats = await prisma.conversation.aggregate({
      where: { botId: { in: botIds } },
      _count: true,
      _avg: { messageCount: true }
    })

    const activeConversationStats = await prisma.conversation.aggregate({
      where: { 
        botId: { in: botIds },
        isActive: true
      },
      _count: true
    })

    // Calculate engagement and response rates (simplified)
    const totalMessages = await prisma.message.count({
      where: { botId: { in: botIds } }
    })

    const incomingMessages = await prisma.message.count({
      where: { 
        botId: { in: botIds },
        direction: 'INCOMING'
      }
    })

    const outgoingMessages = await prisma.message.count({
      where: { 
        botId: { in: botIds },
        direction: 'OUTGOING'
      }
    })

    return {
      totalConversations: conversationStats._count || 0,
      activeConversations: activeConversationStats._count || 0,
      avgMessagesPerConversation: conversationStats._avg.messageCount || 0,
      engagementRate: totalMessages > 0 ? (incomingMessages / totalMessages) * 100 : 0,
      responseRate: incomingMessages > 0 ? (outgoingMessages / incomingMessages) * 100 : 0
    }
  }

  /**
   * Get bot performance metrics
   */
  static async getBotPerformance(botId: string, days: number = 30): Promise<{
    messageCount: number
    conversationCount: number
    avgResponseTime: number
    uptime: number
    errorRate: number
  }> {
    const startDate = new Date()
    startDate.setDate(startDate.getDate() - days)

    const messageCount = await prisma.message.count({
      where: { 
        botId,
        timestamp: { gte: startDate }
      }
    })

    const conversationCount = await prisma.conversation.count({
      where: { 
        botId,
        createdAt: { gte: startDate }
      }
    })

    const avgResponseTime = await this.calculateAverageResponseTime([botId])

    // Calculate uptime (simplified - based on session data)
    const sessions = await prisma.session.findMany({
      where: { 
        botId,
        createdAt: { gte: startDate }
      },
      select: {
        connectedAt: true,
        disconnectedAt: true,
        status: true
      }
    })

    let totalUptime = 0
    let totalTime = days * 24 * 60 * 60 * 1000 // Total time in milliseconds

    sessions.forEach(session => {
      if (session.connectedAt) {
        const endTime = session.disconnectedAt || new Date()
        const uptime = endTime.getTime() - session.connectedAt.getTime()
        totalUptime += uptime
      }
    })

    const uptimePercentage = totalTime > 0 ? (totalUptime / totalTime) * 100 : 0

    // Calculate error rate
    const totalMessages = await prisma.message.count({
      where: { botId }
    })

    const failedMessages = await prisma.message.count({
      where: { 
        botId,
        status: 'FAILED'
      }
    })

    const errorRate = totalMessages > 0 ? (failedMessages / totalMessages) * 100 : 0

    return {
      messageCount,
      conversationCount,
      avgResponseTime,
      uptime: Math.min(uptimePercentage, 100),
      errorRate
    }
  }

  /**
   * Get AI service analytics
   */
  static async getAIServiceAnalytics(userId: string): Promise<{
    totalRequests: number
    totalTokens: number
    averageResponseTime: number
    successRate: number
    topModels: Array<{ model: string; requests: number; tokens: number }>
    errorBreakdown: { [error: string]: number }
  }> {
    const userAIServices = await prisma.aIService.findMany({
      where: { userId },
      select: { id: true, model: true }
    })

    if (userAIServices.length === 0) {
      return {
        totalRequests: 0,
        totalTokens: 0,
        averageResponseTime: 0,
        successRate: 0,
        topModels: [],
        errorBreakdown: {}
      }
    }

    const serviceIds = userAIServices.map(service => service.id)

    // Get logs data
    const logs = await prisma.aILog.findMany({
      where: { aiServiceId: { in: serviceIds } },
      include: { aiService: true }
    })

    const totalRequests = logs.length
    const successfulRequests = logs.filter(log => log.status === 'success').length
    const totalTokens = logs.reduce((sum, log) => sum + log.tokensUsed, 0)
    const totalResponseTime = logs
      .filter(log => log.responseTime > 0)
      .reduce((sum, log) => sum + log.responseTime, 0)

    const averageResponseTime = totalResponseTime > 0 ? 
      totalResponseTime / logs.filter(log => log.responseTime > 0).length : 0

    const successRate = totalRequests > 0 ? (successfulRequests / totalRequests) * 100 : 0

    // Top models
    const modelStats: { [model: string]: { requests: number; tokens: number } } = {}
    logs.forEach(log => {
      const model = log.aiService.model
      if (!modelStats[model]) {
        modelStats[model] = { requests: 0, tokens: 0 }
      }
      modelStats[model].requests += 1
      modelStats[model].tokens += log.tokensUsed
    })

    const topModels = Object.entries(modelStats)
      .map(([model, stats]) => ({ model, ...stats }))
      .sort((a, b) => b.requests - a.requests)
      .slice(0, 5)

    // Error breakdown
    const errorBreakdown: { [error: string]: number } = {}
    logs
      .filter(log => log.status === 'error' && log.errorMessage)
      .forEach(log => {
        const error = log.errorMessage!
        errorBreakdown[error] = (errorBreakdown[error] || 0) + 1
      })

    return {
      totalRequests,
      totalTokens,
      averageResponseTime,
      successRate,
      topModels,
      errorBreakdown
    }
  }

  /**
   * Record message analytics
   */
  static async recordMessageAnalytics(
    botId: string,
    direction: 'incoming' | 'outgoing',
    metadata?: any
  ): Promise<void> {
    await this.recordMetric(
      botId,
      `messages_${direction}`,
      1,
      metadata
    )
  }

  /**
   * Record conversation analytics
   */
  static async recordConversationAnalytics(
    botId: string,
    action: 'started' | 'ended',
    metadata?: any
  ): Promise<void> {
    await this.recordMetric(
      botId,
      `conversation_${action}`,
      1,
      metadata
    )
  }

  /**
   * Record AI request analytics
   */
  static async recordAIAnalytics(
    botId: string,
    responseTime: number,
    tokensUsed: number,
    status: 'success' | 'error'
  ): Promise<void> {
    await this.recordMetric(botId, 'ai_requests', 1, {
      responseTime,
      tokensUsed,
      status
    })

    await this.recordMetric(botId, 'ai_tokens', tokensUsed)
    await this.recordMetric(botId, 'ai_response_time', responseTime)
  }

  /**
   * Calculate average response time (simplified)
   */
  private static async calculateAverageResponseTime(botIds: string[]): Promise<number> {
    // This is a simplified calculation
    // In real implementation, you'd track response times between incoming and outgoing messages
    
    const recentMetrics = await prisma.analytics.findMany({
      where: {
        botId: { in: botIds },
        metricType: 'ai_response_time',
        date: {
          gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) // Last 7 days
        }
      }
    })

    if (recentMetrics.length === 0) return 0

    const totalTime = recentMetrics.reduce((sum, metric) => sum + metric.value, 0)
    return totalTime / recentMetrics.length
  }

  /**
   * Export analytics data
   */
  static async exportAnalyticsData(
    userId: string,
    startDate: Date,
    endDate: Date
  ): Promise<{
    dashboardStats: DashboardStats
    conversationMetrics: ConversationMetrics
    timeSeriesData: { [metricType: string]: TimeSeriesData[] }
    aiAnalytics: any
  }> {
    const dashboardStats = await this.getDashboardStats(userId)
    const conversationMetrics = await this.getConversationMetrics(userId)
    const aiAnalytics = await this.getAIServiceAnalytics(userId)

    // Get time series for common metrics
    const metricTypes = ['messages_incoming', 'messages_outgoing', 'ai_requests', 'conversation_started']
    const timeSeriesData: { [metricType: string]: TimeSeriesData[] } = {}

    const daysDiff = Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24))

    for (const metricType of metricTypes) {
      timeSeriesData[metricType] = await this.getTimeSeriesData(userId, metricType, daysDiff)
    }

    return {
      dashboardStats,
      conversationMetrics,
      timeSeriesData,
      aiAnalytics
    }
  }
}