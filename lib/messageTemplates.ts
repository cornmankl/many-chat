import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

export interface MessageTemplate {
  id: string
  name: string
  content: string
  variables: string[]
  category: string
  language: string
  isActive: boolean
  createdAt: Date
  updatedAt: Date
}

export interface TemplateVariables {
  [key: string]: string | number | boolean
}

export class MessageTemplateService {
  /**
   * Mengganti placeholder variables dalam template dengan nilai actual
   */
  static replaceVariables(template: string, variables: TemplateVariables): string {
    let result = template
    
    Object.entries(variables).forEach(([key, value]) => {
      const regex = new RegExp(`{{\s*${key}\s*}}`, 'g')
      result = result.replace(regex, String(value))
    })
    
    return result
  }

  /**
   * Ekstrak variable names dari template content
   */
  static extractVariables(template: string): string[] {
    const variableRegex = /{{\s*(\w+)\s*}}/g
    const variables: string[] = []
    let match
    
    while ((match = variableRegex.exec(template)) !== null) {
      if (!variables.includes(match[1])) {
        variables.push(match[1])
      }
    }
    
    return variables
  }

  /**
   * Validasi template variables
   */
  static validateTemplate(template: string, requiredVars: string[] = []): {
    isValid: boolean
    errors: string[]
    extractedVars: string[]
  } {
    const errors: string[] = []
    const extractedVars = this.extractVariables(template)
    
    // Check for missing required variables
    requiredVars.forEach(reqVar => {
      if (!extractedVars.includes(reqVar)) {
        errors.push(`Required variable '${reqVar}' is missing`)
      }
    })
    
    // Check for malformed placeholders
    const malformedRegex = /{[^}]*}|{[^{]*}/g
    const malformed = template.match(malformedRegex)
    if (malformed) {
      malformed.forEach(m => {
        if (!m.startsWith('{{') || !m.endsWith('}}')) {
          errors.push(`Malformed placeholder: ${m}`)
        }
      })
    }
    
    return {
      isValid: errors.length === 0,
      errors,
      extractedVars
    }
  }

  /**
   * Buat template baru
   */
  static async createTemplate(
    userId: string,
    templateData: Omit<MessageTemplate, 'id' | 'createdAt' | 'updatedAt' | 'variables'>
  ): Promise<MessageTemplate> {
    const variables = this.extractVariables(templateData.content)
    
    const template = await prisma.messageTemplate.create({
      data: {
        ...templateData,
        variables,
        userId
      }
    })
    
    return template
  }

  /**
   * Update template
   */
  static async updateTemplate(
    templateId: string,
    updateData: Partial<Omit<MessageTemplate, 'id' | 'createdAt' | 'updatedAt' | 'variables'>>
  ): Promise<MessageTemplate> {
    const variables = updateData.content ? this.extractVariables(updateData.content) : undefined
    
    const template = await prisma.messageTemplate.update({
      where: { id: templateId },
      data: {
        ...updateData,
        ...(variables && { variables })
      }
    })
    
    return template
  }

  /**
   * Get template by ID
   */
  static async getTemplate(templateId: string): Promise<MessageTemplate | null> {
    return await prisma.messageTemplate.findUnique({
      where: { id: templateId }
    })
  }

  /**
   * Get templates by user with filtering
   */
  static async getUserTemplates(
    userId: string,
    filters: {
      category?: string
      language?: string
      isActive?: boolean
      search?: string
    } = {}
  ): Promise<MessageTemplate[]> {
    const where: any = { userId }
    
    if (filters.category) where.category = filters.category
    if (filters.language) where.language = filters.language
    if (filters.isActive !== undefined) where.isActive = filters.isActive
    if (filters.search) {
      where.OR = [
        { name: { contains: filters.search } },
        { content: { contains: filters.search } }
      ]
    }
    
    return await prisma.messageTemplate.findMany({
      where,
      orderBy: [
        { isActive: 'desc' },
        { updatedAt: 'desc' }
      ]
    })
  }

  /**
   * Get template categories
   */
  static async getCategories(userId: string): Promise<string[]> {
    const templates = await prisma.messageTemplate.findMany({
      where: { userId },
      select: { category: true },
      distinct: ['category']
    })
    
    return templates.map(t => t.category)
  }

  /**
   * Delete template
   */
  static async deleteTemplate(templateId: string): Promise<boolean> {
    try {
      await prisma.messageTemplate.delete({
        where: { id: templateId }
      })
      return true
    } catch {
      return false
    }
  }

  /**
   * Render template dengan variables
   */
  static async renderTemplate(
    templateId: string,
    variables: TemplateVariables
  ): Promise<{
    content: string
    template: MessageTemplate | null
    errors: string[]
  }> {
    const template = await this.getTemplate(templateId)
    
    if (!template) {
      return {
        content: '',
        template: null,
        errors: ['Template not found']
      }
    }
    
    if (!template.isActive) {
      return {
        content: '',
        template,
        errors: ['Template is not active']
      }
    }
    
    const validation = this.validateTemplate(template.content, template.variables)
    
    if (!validation.isValid) {
      return {
        content: '',
        template,
        errors: validation.errors
      }
    }
    
    // Check for missing variables
    const missingVars = template.variables.filter(varName => 
      variables[varName] === undefined || variables[varName] === null
    )
    
    if (missingVars.length > 0) {
      return {
        content: '',
        template,
        errors: [`Missing variables: ${missingVars.join(', ')}`]
      }
    }
    
    const content = this.replaceVariables(template.content, variables)
    
    return {
      content,
      template,
      errors: []
    }
  }

  /**
   * Bulk import templates dari JSON
   */
  static async importTemplates(
    userId: string,
    templates: Array<Omit<MessageTemplate, 'id' | 'createdAt' | 'updatedAt' | 'variables'>>
  ): Promise<{ success: number; errors: string[] }> {
    const errors: string[] = []
    let success = 0
    
    for (const templateData of templates) {
      try {
        const validation = this.validateTemplate(templateData.content)
        if (!validation.isValid) {
          errors.push(`Template '${templateData.name}': ${validation.errors.join(', ')}`)
          continue
        }
        
        await this.createTemplate(userId, templateData)
        success++
      } catch (error) {
        errors.push(`Template '${templateData.name}': ${error instanceof Error ? error.message : 'Unknown error'}`)
      }
    }
    
    return { success, errors }
  }

  /**
   * Get template usage statistics
   */
  static async getTemplateStats(userId: string): Promise<{
    totalTemplates: number
    activeTemplates: number
    categoryCounts: { [category: string]: number }
    languageCounts: { [language: string]: number }
  }> {
    const templates = await prisma.messageTemplate.findMany({
      where: { userId },
      select: { isActive: true, category: true, language: true }
    })
    
    const categoryCounts: { [category: string]: number } = {}
    const languageCounts: { [language: string]: number } = {}
    
    templates.forEach(template => {
      categoryCounts[template.category] = (categoryCounts[template.category] || 0) + 1
      languageCounts[template.language] = (languageCounts[template.language] || 0) + 1
    })
    
    return {
      totalTemplates: templates.length,
      activeTemplates: templates.filter(t => t.isActive).length,
      categoryCounts,
      languageCounts
    }
  }
}

// Predefined template categories
export const TEMPLATE_CATEGORIES = [
  'greeting',
  'support',
  'sales',
  'notification',
  'confirmation',
  'reminder',
  'promotional',
  'farewell',
  'error',
  'custom'
] as const

// Common template variables
export const COMMON_VARIABLES = [
  'name',
  'first_name',
  'last_name',
  'email',
  'phone',
  'date',
  'time',
  'company',
  'product',
  'price',
  'order_id',
  'status',
  'url',
  'amount'
] as const

export type TemplateCategory = typeof TEMPLATE_CATEGORIES[number]
export type CommonVariable = typeof COMMON_VARIABLES[number]