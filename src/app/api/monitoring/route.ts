import { NextRequest, NextResponse } from "next/server"
import { db } from "@/lib/db"

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const timeRange = searchParams.get("timeRange") || "1h"

    // Get system metrics
    const botCount = await db.bot.count()
    const activeBotCount = await db.bot.count({
      where: { status: "CONNECTED" }
    })
    const conversationCount = await db.conversation.count()
    const activeConversationCount = await db.conversation.count({
      where: { isActive: true }
    })
    const messageCount = await db.message.count()
    const webhookLogCount = await db.webhook.count()

    // Get recent webhook logs (simplified)
    const recentWebhookLogs = await db.webhook.findMany({
      include: {
        bot: {
          select: {
            id: true,
            name: true
          }
        }
      },
      orderBy: { createdAt: "desc" },
      take: 20
    })

    // Get recent conversations with activity
    const recentConversations = await db.conversation.findMany({
      include: {
        bot: {
          select: {
            id: true,
            name: true
          }
        },
        _count: {
          select: {
            messages: true
          }
        }
      },
      orderBy: { updatedAt: "desc" },
      take: 10
    })

    // Calculate uptime (simplified - in real app would track actual downtime)
    const uptime = 98.5 // Mock data

    // Calculate requests per minute (simplified)
    const requestsPerMinute = Math.floor(messageCount / (24 * 60)) // Mock calculation

    // Calculate average response time (simplified)
    const avgResponseTime = 45 // Mock data in ms

    // Get error count (simplified)
    const errorCount = await db.webhook.count({
      where: { 
        isActive: false
      }
    })

    const metrics = {
      uptime,
      requestsPerMinute,
      avgResponseTime,
      errorCount,
      system: {
        botCount,
        activeBotCount,
        conversationCount,
        activeConversationCount,
        messageCount,
        webhookLogCount
      },
      recentWebhookLogs,
      recentConversations,
      timeRange
    }

    return NextResponse.json(metrics)
  } catch (error) {
    console.error("Error fetching monitoring data:", error)
    return NextResponse.json(
      { error: "Failed to fetch monitoring data" },
      { status: 500 }
    )
  }
}