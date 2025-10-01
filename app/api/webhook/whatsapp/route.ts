import { NextRequest, NextResponse } from 'next/server'
import crypto from 'crypto'

// Import WhatsApp service using require
const WhatsAppService = require('../../../../lib/whatsappService')

// Initialize WhatsApp service
const whatsappService = new WhatsAppService()

// Verify webhook signature from ManyChat
function verifyWebhookSignature(body: string, signature: string, secret: string): boolean {
    const expectedSignature = crypto
        .createHmac('sha256', secret)
        .update(body)
        .digest('hex')

    return `sha256=${expectedSignature}` === signature
}

export async function POST(request: NextRequest) {
    try {
        const body = await request.text()
        const signature = request.headers.get('x-manychat-signature') || request.headers.get('x-hub-signature-256') || ''

        // Verify webhook signature (optional but recommended)
        const webhookSecret = process.env.MANYCHAT_WEBHOOK_SECRET
        if (webhookSecret && !verifyWebhookSignature(body, signature, webhookSecret)) {
            return NextResponse.json({ error: 'Invalid signature' }, { status: 401 })
        }

        const data = JSON.parse(body)

        // Check if this is a ManyChat webhook
        if (data.event || data.sender || data.conversation) {
            // Process through ManyChat integration
            const result = await whatsappService.processManyChatWebhook(data)
            return NextResponse.json(result)
        }

        // Process regular WhatsApp webhook
        // Add your regular WhatsApp webhook logic here

        return NextResponse.json({ status: 'success' })
    } catch (error) {
        console.error('Webhook error:', error)
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
    }
}

// GET endpoint for webhook verification
export async function GET(request: NextRequest) {
    const searchParams = request.nextUrl.searchParams
    const mode = searchParams.get('hub.mode')
    const token = searchParams.get('hub.verify_token')
    const challenge = searchParams.get('hub.challenge')

    // Verify webhook for ManyChat/Facebook
    if (mode === 'subscribe' && token === process.env.WEBHOOK_VERIFY_TOKEN) {
        return new Response(challenge)
    }

    return NextResponse.json({ error: 'Verification failed' }, { status: 403 })
}
