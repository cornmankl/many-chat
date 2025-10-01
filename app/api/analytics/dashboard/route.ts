import { NextRequest, NextResponse } from 'next/server'
import { AnalyticsService } from '@/lib/analytics'
import { withAuth } from '@/lib/middleware'

// GET /api/analytics/dashboard - Get dashboard statistics
export async function GET(request: NextRequest) {
  return withAuth(request, async (userId) => {
    try {
      const stats = await AnalyticsService.getDashboardStats(userId)
      
      return NextResponse.json({
        success: true,
        data: stats
      })
    } catch (error) {
      console.error('Error fetching dashboard stats:', error)
      return NextResponse.json({
        success: false,
        error: 'Failed to fetch dashboard statistics'
      }, { status: 500 })
    }
  })
}