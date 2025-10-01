import { NextRequest, NextResponse } from 'next/server'
import { AnalyticsService } from '@/lib/analytics'
import { withAuth } from '@/lib/middleware'

// GET /api/analytics/conversations - Get conversation metrics
export async function GET(request: NextRequest) {
  return withAuth(request, async (userId) => {
    try {
      const metrics = await AnalyticsService.getConversationMetrics(userId)
      
      return NextResponse.json({
        success: true,
        data: metrics
      })
    } catch (error) {
      console.error('Error fetching conversation metrics:', error)
      return NextResponse.json({
        success: false,
        error: 'Failed to fetch conversation metrics'
      }, { status: 500 })
    }
  })
}