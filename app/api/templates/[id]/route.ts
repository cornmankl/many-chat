import { NextRequest, NextResponse } from 'next/server'
import { MessageTemplateService } from '@/lib/messageTemplates'
import { withAuth } from '@/lib/middleware'

// GET /api/templates/[id] - Get template by ID
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  return withAuth(request, async (userId) => {
    try {
      const template = await MessageTemplateService.getTemplate(params.id)
      
      if (!template) {
        return NextResponse.json({
          success: false,
          error: 'Template not found'
        }, { status: 404 })
      }
      
      // Verify ownership
      if (template.userId !== userId) {
        return NextResponse.json({
          success: false,
          error: 'Access denied'
        }, { status: 403 })
      }
      
      return NextResponse.json({
        success: true,
        data: template
      })
    } catch (error) {
      console.error('Error fetching template:', error)
      return NextResponse.json({
        success: false,
        error: 'Failed to fetch template'
      }, { status: 500 })
    }
  })
}

// PUT /api/templates/[id] - Update template
export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  return withAuth(request, async (userId) => {
    try {
      // Verify ownership first
      const existingTemplate = await MessageTemplateService.getTemplate(params.id)
      if (!existingTemplate) {
        return NextResponse.json({
          success: false,
          error: 'Template not found'
        }, { status: 404 })
      }
      
      if (existingTemplate.userId !== userId) {
        return NextResponse.json({
          success: false,
          error: 'Access denied'
        }, { status: 403 })
      }
      
      const body = await request.json()
      const { name, content, category, language, isActive } = body
      
      const updateData: any = {}
      if (name !== undefined) updateData.name = name
      if (content !== undefined) updateData.content = content
      if (category !== undefined) updateData.category = category
      if (language !== undefined) updateData.language = language
      if (isActive !== undefined) updateData.isActive = isActive
      
      const template = await MessageTemplateService.updateTemplate(params.id, updateData)
      
      return NextResponse.json({
        success: true,
        data: template
      })
    } catch (error) {
      console.error('Error updating template:', error)
      return NextResponse.json({
        success: false,
        error: 'Failed to update template'
      }, { status: 500 })
    }
  })
}

// DELETE /api/templates/[id] - Delete template
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  return withAuth(request, async (userId) => {
    try {
      // Verify ownership first
      const existingTemplate = await MessageTemplateService.getTemplate(params.id)
      if (!existingTemplate) {
        return NextResponse.json({
          success: false,
          error: 'Template not found'
        }, { status: 404 })
      }
      
      if (existingTemplate.userId !== userId) {
        return NextResponse.json({
          success: false,
          error: 'Access denied'
        }, { status: 403 })
      }
      
      const success = await MessageTemplateService.deleteTemplate(params.id)
      
      if (!success) {
        return NextResponse.json({
          success: false,
          error: 'Failed to delete template'
        }, { status: 500 })
      }
      
      return NextResponse.json({
        success: true,
        message: 'Template deleted successfully'
      })
    } catch (error) {
      console.error('Error deleting template:', error)
      return NextResponse.json({
        success: false,
        error: 'Failed to delete template'
      }, { status: 500 })
    }
  })
}