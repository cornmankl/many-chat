import { NextRequest, NextResponse } from 'next/server'
import { MessageTemplateService } from '@/lib/messageTemplates'
import { withAuth } from '@/lib/middleware'

// POST /api/templates/[id]/render - Render template dengan variables
export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  return withAuth(request, async (userId) => {
    try {
      const body = await request.json()
      const { variables = {} } = body
      
      // Verify template ownership
      const template = await MessageTemplateService.getTemplate(params.id)
      if (!template) {
        return NextResponse.json({
          success: false,
          error: 'Template not found'
        }, { status: 404 })
      }
      
      if (template.userId !== userId) {
        return NextResponse.json({
          success: false,
          error: 'Access denied'
        }, { status: 403 })
      }
      
      const result = await MessageTemplateService.renderTemplate(params.id, variables)
      
      if (result.errors.length > 0) {
        return NextResponse.json({
          success: false,
          error: 'Template rendering failed',
          details: result.errors
        }, { status: 400 })
      }
      
      return NextResponse.json({
        success: true,
        data: {
          content: result.content,
          template: result.template,
          variables: Object.keys(variables)
        }
      })
    } catch (error) {
      console.error('Error rendering template:', error)
      return NextResponse.json({
        success: false,
        error: 'Failed to render template'
      }, { status: 500 })
    }
  })
}