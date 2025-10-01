import { NextRequest, NextResponse } from 'next/server'

// Import GLM service using require
const GLMService = require('../../../../lib/glmService')

// Initialize GLM service
const glmService = new GLMService()

interface GLMRequest {
    prompt: string
    options?: {
        model?: string
        temperature?: number
        maxTokens?: number
        topP?: number
        stream?: boolean
        messages?: Array<{
            role: string
            content: string
        }>
    }
}

export async function POST(request: NextRequest) {
    try {
        const body: GLMRequest = await request.json()
        const { prompt, options = {} } = body

        // Validate required fields
        if (!prompt) {
            return NextResponse.json(
                { error: 'Missing required field: prompt' },
                { status: 400 }
            )
        }

        // Generate response using GLM-4.6
        const result = await glmService.generateResponse(prompt, options)

        return NextResponse.json({
            success: true,
            response: result.text,
            usage: result.usage,
            model: result.model
        })

    } catch (error) {
        console.error('Error generating GLM response:', error)
        return NextResponse.json(
            { error: 'Internal server error', details: error.message },
            { status: 500 }
        )
    }
}

// Helper function to analyze message
export async function analyzeMessage(message: string, context: any = {}) {
    try {
        const response = await fetch('/api/ai/glm', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                prompt: `Analyze the following message: "${message}"\n\nContext: ${JSON.stringify(context)}\n\nProvide intent, sentiment, and suggested response type.`,
                options: {
                    temperature: 0.3,
                    maxTokens: 300
                }
            }),
        })

        return await response.json()
    } catch (error) {
        console.error('Error analyzing message:', error)
        throw error
    }
}

// Helper function to generate bot response
export async function generateBotResponse(
    userMessage: string,
    conversationHistory: Array<{ role: string; content: string }> = [],
    botPersonality: string = ''
) {
    try {
        const response = await fetch('/api/ai/glm', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                prompt: userMessage,
                options: {
                    messages: [
                        {
                            role: 'system',
                            content: `You are a helpful WhatsApp bot assistant. ${botPersonality ? `Personality: ${botPersonality}` : ''} Be friendly, concise, and helpful. Keep responses under 160 characters.`
                        },
                        ...conversationHistory.slice(-5)
                    ],
                    temperature: 0.7,
                    maxTokens: 150
                }
            }),
        })

        return await response.json()
    } catch (error) {
        console.error('Error generating bot response:', error)
        throw error
    }
}

// Helper function to generate product recommendation
export async function generateProductRecommendation(
    userQuery: string,
    products: Array<{ name: string; description: string; price: number }> = []
) {
    try {
        const productsContext = products.length > 0
            ? `Available products:\n${products.map(p => `- ${p.name}: ${p.description} (Price: $${p.price})`).join('\n')}`
            : ''

        const response = await fetch('/api/ai/glm', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                prompt: `${productsContext}\n\nUser query: "${userQuery}"\n\nRecommend the most suitable product based on the query.`,
                options: {
                    temperature: 0.3,
                    maxTokens: 300
                }
            }),
        })

        return await response.json()
    } catch (error) {
        console.error('Error generating product recommendation:', error)
        throw error
    }
}

// Health check endpoint
export async function GET() {
    try {
        const health = await glmService.healthCheck()

        return NextResponse.json({
            status: health.status,
            model: health.model,
            apiKeyConfigured: health.apiKeyConfigured,
            timestamp: new Date().toISOString()
        })
    } catch (error) {
        return NextResponse.json(
            {
                status: 'unhealthy',
                error: error.message,
                timestamp: new Date().toISOString()
            },
            { status: 500 }
        )
    }
}
