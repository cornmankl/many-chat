import { PrismaClient } from '@prisma/client';
import { logger } from '../config/logger';
import { cache } from '../config/cache';
import { createCircuitBreaker } from '../utils/circuitBreaker';
import { retryWithBackoff } from '../utils/retry';

const prisma = new PrismaClient();

// Circuit breaker for database operations
const dbCircuitBreaker = createCircuitBreaker('message-template-db', {
    failureThreshold: 5,
    resetTimeout: 30000,
    monitoringPeriod: 10000
});

// Template categories
const TEMPLATE_CATEGORIES = [
    'greeting',
    'farewell',
    'promotion',
    'notification',
    'support',
    'feedback',
    'appointment',
    'reminder',
    'verification',
    'custom'
];

// Common template variables
const COMMON_VARIABLES = [
    'customerName',
    'businessName',
    'appointmentDate',
    'appointmentTime',
    'orderNumber',
    'trackingNumber',
    'supportPhone',
    'websiteUrl',
    'productName',
    'price',
    'discount',
    'expiryDate'
];

interface TemplateAnalytics {
    renderCount: number;
    errorCount: number;
    lastUsed: Date;
}

interface Template {
    id: string;
    name: string;
    content: string;
    variables: string;
    category: string;
    language: string;
    isActive: boolean;
    createdAt: Date;
    updatedAt: Date;
    userId: string;
}

class MessageTemplateService {
    private templateCache: Map<string, Template> = new Map();
    private analytics: Map<string, TemplateAnalytics> = new Map();

    constructor() {
        // Initialize analytics for existing templates
        this.initializeAnalytics();
    }

    private async initializeAnalytics() {
        try {
            const templates = await prisma.messageTemplate.findMany({
                select: { id: true }
            });

            templates.forEach(template => {
                this.analytics.set(template.id, {
                    renderCount: 0,
                    errorCount: 0,
                    lastUsed: new Date()
                });
            });
        } catch (error) {
            logger.error('Error initializing template analytics:', error);
        }
    }

    private replaceVariables(content: string, variables: Record<string, any>): string {
        let result = content;

        // Replace simple variables {{variableName}}
        Object.entries(variables).forEach(([key, value]) => {
            const regex = new RegExp(`{{\\s*${key}\\s*}}`, 'g');
            result = result.replace(regex, String(value));
        });

        // Handle conditional blocks {{#if variable}}content{{/if}}
        result = result.replace(/{{#if\s+(\w+)}}([\s\S]*?){{\/if}}/g, (match, variable, content) => {
            return variables[variable] ? content : '';
        });

        // Handle loops {{#each array}}content{{variable}}{{/each}}
        result = result.replace(/{{#each\s+(\w+)}}([\s\S]*?){{\/each}}/g, (match, arrayName, content) => {
            const array = variables[arrayName];
            if (!Array.isArray(array)) return '';

            return array.map(item => {
                let itemContent = content;
                if (typeof item === 'object' && item !== null) {
                    Object.entries(item).forEach(([key, value]) => {
                        const regex = new RegExp(`{{\\s*${key}\\s*}}`, 'g');
                        itemContent = itemContent.replace(regex, String(value));
                    });
                }
                return itemContent;
            }).join('');
        });

        return result;
    }

    private extractVariables(content: string): string[] {
        const variables: string[] = [];

        // Extract simple variables {{variableName}}
        const simpleVarRegex = /{{\s*(\w+)\s*}}/g;
        let match;
        while ((match = simpleVarRegex.exec(content)) !== null) {
            if (!variables.includes(match[1])) {
                variables.push(match[1]);
            }
        }

        // Extract variables from conditional blocks {{#if variable}}
        const conditionalVarRegex = /{{#if\s+(\w+)}}/g;
        while ((match = conditionalVarRegex.exec(content)) !== null) {
            if (!variables.includes(match[1])) {
                variables.push(match[1]);
            }
        }

        // Extract variables from loops {{#each array}}
        const loopVarRegex = /{{#each\s+(\w+)}}/g;
        while ((match = loopVarRegex.exec(content)) !== null) {
            if (!variables.includes(match[1])) {
                variables.push(match[1]);
            }
        }

        return variables;
    }

    private validateTemplate(content: string): { isValid: boolean; errors: string[] } {
        const errors: string[] = [];

        // Check for unclosed conditional blocks
        const ifBlocks = (content.match(/{{#if\s+\w+}}/g) || []).length;
        const endIfBlocks = (content.match(/{{\/if}}/g) || []).length;
        if (ifBlocks !== endIfBlocks) {
            errors.push('Unclosed conditional blocks detected');
        }

        // Check for unclosed loop blocks
        const eachBlocks = (content.match(/{{#each\s+\w+}}/g) || []).length;
        const endEachBlocks = (content.match(/{{\/each}}/g) || []).length;
        if (eachBlocks !== endEachBlocks) {
            errors.push('Unclosed loop blocks detected');
        }

        // Check template length
        if (content.length > 10000) {
            errors.push('Template content is too long (max 10000 characters)');
        }

        // Check number of variables
        const variables = this.extractVariables(content);
        if (variables.length > 20) {
            errors.push('Too many variables in template (max 20)');
        }

        return {
            isValid: errors.length === 0,
            errors
        };
    }

    public async createTemplate(userId: string, templateData: {
        name: string;
        content: string;
        category: string;
        language?: string;
    }) {
        try {
            // Validate template content
            const validation = this.validateTemplate(templateData.content);
            if (!validation.isValid) {
                throw new Error(`Invalid template: ${validation.errors.join(', ')}`);
            }

            // Extract variables from content
            const variables = this.extractVariables(templateData.content);

            return await dbCircuitBreaker.execute(async () => {
                const template = await prisma.messageTemplate.create({
                    data: {
                        name: templateData.name,
                        content: templateData.content,
                        variables: JSON.stringify(variables),
                        category: templateData.category,
                        language: templateData.language || 'en',
                        isActive: true,
                        userId
                    }
                });

                // Initialize analytics for the new template
                this.analytics.set(template.id, {
                    renderCount: 0,
                    errorCount: 0,
                    lastUsed: new Date()
                });

                // Cache the template
                this.templateCache.set(template.id, template);

                logger.info(`Created message template ${template.id} for user ${userId}`);
                return template;
            });
        } catch (error) {
            logger.error('Error creating message template:', error);
            throw error;
        }
    }

    public async updateTemplate(templateId: string, userId: string, updateData: {
        name?: string;
        content?: string;
        category?: string;
        language?: string;
        isActive?: boolean;
    }) {
        try {
            // Get existing template
            const existingTemplate = await this.getTemplate(templateId, userId);
            if (!existingTemplate) {
                throw new Error(`Template ${templateId} not found`);
            }

            // Validate new content if provided
            if (updateData.content) {
                const validation = this.validateTemplate(updateData.content);
                if (!validation.isValid) {
                    throw new Error(`Invalid template: ${validation.errors.join(', ')}`);
                }
            }

            // Extract variables if content is updated
            let variables = existingTemplate.variables;
            if (updateData.content) {
                variables = JSON.stringify(this.extractVariables(updateData.content));
            }

            return await dbCircuitBreaker.execute(async () => {
                const updatedTemplate = await prisma.messageTemplate.update({
                    where: { id: templateId },
                    data: {
                        ...updateData,
                        ...(updateData.content && { variables })
                    }
                });

                // Update cache
                this.templateCache.set(templateId, updatedTemplate);

                logger.info(`Updated message template ${templateId}`);
                return updatedTemplate;
            });
        } catch (error) {
            logger.error('Error updating message template:', error);
            throw error;
        }
    }

    public async getTemplate(templateId: string, userId?: string): Promise<Template | null> {
        try {
            // Check cache first
            const cachedTemplate = this.templateCache.get(templateId);
            if (cachedTemplate) {
                // If userId is provided, check if the user has access to this template
                if (userId && cachedTemplate.userId !== userId) {
                    return null;
                }
                return cachedTemplate;
            }

            return await dbCircuitBreaker.execute(async () => {
                const template = await prisma.messageTemplate.findUnique({
                    where: { id: templateId }
                });

                if (!template) {
                    return null;
                }

                // If userId is provided, check if the user has access to this template
                if (userId && template.userId !== userId) {
                    return null;
                }

                // Cache the template
                this.templateCache.set(templateId, template);

                return template;
            });
        } catch (error) {
            logger.error('Error getting message template:', error);
            throw error;
        }
    }

    public async getUserTemplates(userId: string, options: {
        category?: string;
        language?: string;
        isActive?: boolean;
        page?: number;
        limit?: number;
    } = {}) {
        try {
            const {
                category,
                language,
                isActive,
                page = 1,
                limit = 20
            } = options;

            const where: any = { userId };
            if (category) where.category = category;
            if (language) where.language = language;
            if (isActive !== undefined) where.isActive = isActive;

            const skip = (page - 1) * limit;

            return await dbCircuitBreaker.execute(async () => {
                const [templates, total] = await Promise.all([
                    prisma.messageTemplate.findMany({
                        where,
                        skip,
                        take: limit,
                        orderBy: { updatedAt: 'desc' }
                    }),
                    prisma.messageTemplate.count({ where })
                ]);

                // Cache templates
                templates.forEach(template => {
                    this.templateCache.set(template.id, template);
                });

                return {
                    templates,
                    pagination: {
                        page,
                        limit,
                        total,
                        pages: Math.ceil(total / limit)
                    }
                };
            });
        } catch (error) {
            logger.error('Error getting user templates:', error);
            throw error;
        }
    }

    public async deleteTemplate(templateId: string, userId: string) {
        try {
            // Check if template exists and belongs to user
            const template = await this.getTemplate(templateId, userId);
            if (!template) {
                throw new Error(`Template ${templateId} not found`);
            }

            return await dbCircuitBreaker.execute(async () => {
                await prisma.messageTemplate.delete({
                    where: { id: templateId }
                });

                // Remove from cache
                this.templateCache.delete(templateId);
                this.analytics.delete(templateId);

                logger.info(`Deleted message template ${templateId}`);
                return true;
            });
        } catch (error) {
            logger.error('Error deleting message template:', error);
            throw error;
        }
    }

    public async renderTemplate(templateId: string, variables: Record<string, any>, userId?: string) {
        try {
            // Get template with retry logic
            const template = await retryWithBackoff(
                () => this.getTemplate(templateId, userId),
                { maxAttempts: 3, baseDelay: 1000 }
            );

            if (!template) {
                throw new Error(`Template ${templateId} not found`);
            }

            if (!template.isActive) {
                throw new Error(`Template ${templateId} is not active`);
            }

            // Validate template content
            const validation = this.validateTemplate(template.content);
            if (!validation.isValid) {
                throw new Error(`Invalid template: ${validation.errors.join(', ')}`);
            }

            // Check for missing variables
            const templateVariables = JSON.parse(template.variables);
            const missingVariables = templateVariables.filter(
                (variable: string) => !variables.hasOwnProperty(variable)
            );

            if (missingVariables.length > 0) {
                logger.warn(`Missing variables for template ${templateId}: ${missingVariables.join(', ')}`);
            }

            // Render template
            const renderedContent = this.replaceVariables(template.content, variables);

            // Track usage
            this.trackTemplateUsage(templateId);

            logger.info(`Rendered template ${templateId} with ${Object.keys(variables).length} variables`);
            return renderedContent;
        } catch (error) {
            // Track error
            this.trackTemplateError(templateId);
            logger.error('Error rendering template:', error);
            throw error;
        }
    }

    private trackTemplateUsage(templateId: string) {
        const analytics = this.analytics.get(templateId);
        if (analytics) {
            analytics.renderCount++;
            analytics.lastUsed = new Date();
        }
    }

    private trackTemplateError(templateId: string) {
        const analytics = this.analytics.get(templateId);
        if (analytics) {
            analytics.errorCount++;
        }
    }

    private async persistAnalytics() {
        try {
            // In a real implementation, you would persist analytics to the database
            // For now, we'll just log them
            const analyticsData = Array.from(this.analytics.entries()).map(([templateId, analytics]) => ({
                templateId,
                ...analytics
            }));

            logger.info(`Persisting analytics for ${analyticsData.length} templates`);
        } catch (error) {
            logger.error('Error persisting template analytics:', error);
        }
    }

    public async getCategories() {
        try {
            // Try to get from cache first
            const cacheKey = 'template:categories';
            let categories = await cache.get(cacheKey);

            if (!categories) {
                categories = TEMPLATE_CATEGORIES;

                // Cache for 1 hour
                await cache.set(cacheKey, categories, 3600);
            }

            return categories;
        } catch (error) {
            logger.error('Error getting template categories:', error);
            return TEMPLATE_CATEGORIES;
        }
    }

    public async getTemplateStats(templateId: string, userId?: string) {
        try {
            // Check if template exists and belongs to user
            const template = await this.getTemplate(templateId, userId);
            if (!template) {
                throw new Error(`Template ${templateId} not found`);
            }

            // Get analytics
            const analytics = this.analytics.get(templateId) || {
                renderCount: 0,
                errorCount: 0,
                lastUsed: new Date()
            };

            return {
                template: {
                    id: template.id,
                    name: template.name,
                    category: template.category,
                    language: template.language,
                    isActive: template.isActive,
                    createdAt: template.createdAt,
                    updatedAt: template.updatedAt
                },
                analytics,
                variables: JSON.parse(template.variables)
            };
        } catch (error) {
            logger.error('Error getting template stats:', error);
            throw error;
        }
    }

    public async importTemplates(userId: string, templates: Array<{
        name: string;
        content: string;
        category: string;
        language?: string;
    }>) {
        try {
            const results = {
                imported: 0,
                failed: 0,
                errors: [] as string[]
            };

            for (const templateData of templates) {
                try {
                    await this.createTemplate(userId, templateData);
                    results.imported++;
                } catch (error) {
                    results.failed++;
                    results.errors.push(
                        `Failed to import template "${templateData.name}": ${error instanceof Error ? error.message : 'Unknown error'
                        }`
                    );
                }
            }

            logger.info(`Imported ${results.imported} templates for user ${userId}, ${results.failed} failed`);
            return results;
        } catch (error) {
            logger.error('Error importing templates:', error);
            throw error;
        }
    }

    public async exportTemplates(userId: string, options: {
        category?: string;
        language?: string;
        isActive?: boolean;
    } = {}) {
        try {
            const { templates } = await this.getUserTemplates(userId, options);

            return templates.map(template => ({
                name: template.name,
                content: template.content,
                category: template.category,
                language: template.language,
                variables: JSON.parse(template.variables)
            }));
        } catch (error) {
            logger.error('Error exporting templates:', error);
            throw error;
        }
    }

    public async clearUserCache(userId: string) {
        try {
            // Remove user's templates from cache
            for (const [templateId, template] of this.templateCache.entries()) {
                if (template.userId === userId) {
                    this.templateCache.delete(templateId);
                }
            }

            logger.info(`Cleared cache for user ${userId}`);
        } catch (error) {
            logger.error('Error clearing user cache:', error);
        }
    }

    public async healthCheck() {
        try {
            // Check database connection
            await prisma.$queryRaw`SELECT 1`;

            // Check cache connection
            await cache.healthCheck();

            return {
                status: 'healthy',
                database: 'connected',
                cache: 'connected',
                templates: this.templateCache.size,
                analytics: this.analytics.size
            };
        } catch (error) {
            logger.error('Message template service health check failed:', error);
            return {
                status: 'unhealthy',
                error: error instanceof Error ? error.message : 'Unknown error'
            };
        }
    }
}

// Create and export a singleton instance
const messageTemplateService = new MessageTemplateService();

export default messageTemplateService;
export { MessageTemplateService, TEMPLATE_CATEGORIES, COMMON_VARIABLES };
