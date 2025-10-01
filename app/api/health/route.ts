import { NextRequest, NextResponse } from 'next/server'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

// GET /api/health - Health check endpoint
export async function GET(request: NextRequest) {
  try {
    // Check database connection
    await prisma.$queryRaw`SELECT 1`
    
    // Check system metrics
    const memoryUsage = process.memoryUsage()
    const uptime = process.uptime()
    
    // Get basic counts from database
    const botCount = await prisma.bot.count()
    const messageCount = await prisma.message.count()
    const conversationCount = await prisma.conversation.count()
    
    // Get active bots count
    const activeBotCount = await prisma.bot.count({
      where: { status: 'CONNECTED' }
    })
    
    return NextResponse.json({
      status: 'healthy',
      timestamp: new Date().toISOString(),
      uptime: Math.floor(uptime),
      system: {
        nodeVersion: process.version,
        platform: process.platform,
        memory: {
          used: Math.round(memoryUsage.heapUsed / 1024 / 1024),
          total: Math.round(memoryUsage.heapTotal / 1024 / 1024),
          external: Math.round(memoryUsage.heapExternal / 1024 / 1024)
        }
      },
      database: {
        status: 'connected',
        counts: {
          bots: botCount,
          messages: messageCount,
          conversations: conversationCount,
          activeBots: activeBotCount
        }
      },
      services: {
        api: 'running',
        dashboard: 'running'
      }
    })
  } catch (error) {
    console.error('Health check error:', error)
    
    return NextResponse.json({
      status: 'unhealthy',
      timestamp: new Date().toISOString(),
      error: error instanceof Error ? error.message : 'Unknown error',
      services: {
        api: 'running',
        dashboard: 'running',
        database: 'disconnected'
      }
    }, { status: 500 })
  }
}
