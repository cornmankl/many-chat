import { NextRequest, NextResponse } from 'next/server'
import { MessageTemplateService, TEMPLATE_CATEGORIES } from '@/lib/messageTemplates'
import { withAuth } from '@/lib/middleware'

// GET /api/templates - List user templates
export async function GET(request: NextRequest) {
  return withAuth(request, async (userId) => {
    try {
      const { searchParams } = new URL(request.url)
      const category = searchParams.get('category') || undefined
      const language = searchParams.get('language') || undefined
      const isActive = searchParams.get('active') ? searchParams.get('active') === 'true' : undefined
      const search = searchParams.get('search') || undefined
      
      const templates = await MessageTemplateService.getUserTemplates(userId, {
        category,
        language,
        isActive,
        search
      })
      
      return NextResponse.json({
        success: true,
        data: templates
      })
    } catch (error) {
      console.error('Error fetching templates:', error)
      return NextResponse.json({
        success: false,
        error: 'Failed to fetch templates'
      }, { status: 500 })
    }
  })
}

// POST /api/templates - Create new template
export async function POST(request: NextRequest) {
  return withAuth(request, async (userId) => {
    try {
      const body = await request.json()
      const { name, content, category, language = 'en', isActive = true } = body
      
      if (!name || !content || !category) {
        return NextResponse.json({
          success: false,
          error: 'Name, content, and category are required'
        }, { status: 400 })
      }
      
      if (!TEMPLATE_CATEGORIES.includes(category)) {
        return NextResponse.json({
          success: false,
          error: `Invalid category. Must be one of: ${TEMPLATE_CATEGORIES.join(', ')}`
        }, { status: 400 })
      }
      
      const template = await MessageTemplateService.createTemplate(userId, {
        name,
        content,
        category,
        language,
        isActive
      })
      
      return NextResponse.json({
        success: true,
        data: template
      }, { status: 201 })
    } catch (error) {
      console.error('Error creating template:', error)
      return NextResponse.json({
        success: false,
        error: 'Failed to create template'
      }, { status: 500 })
    }
  })
}