import { NextRequest, NextResponse } from 'next/server'
import { AnalyticsService } from '@/lib/analytics'
import { withAuth } from '@/lib/middleware'

// GET /api/analytics/timeseries - Get time series data
export async function GET(request: NextRequest) {
  return withAuth(request, async (userId) => {
    try {
      const { searchParams } = new URL(request.url)
      const metricType = searchParams.get('metric')
      const days = parseInt(searchParams.get('days') || '30')
      
      if (!metricType) {
        return NextResponse.json({
          success: false,
          error: 'Metric type is required'
        }, { status: 400 })
      }
      
      const data = await AnalyticsService.getTimeSeriesData(userId, metricType, days)
      
      return NextResponse.json({
        success: true,
        data: {
          metricType,
          days,
          series: data
        }
      })
    } catch (error) {
      console.error('Error fetching time series data:', error)
      return NextResponse.json({
        success: false,
        error: 'Failed to fetch time series data'
      }, { status: 500 })
    }
  })
}