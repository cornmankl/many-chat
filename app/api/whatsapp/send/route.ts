import { NextRequest, NextResponse } from 'next/server'
const WhatsAppService = require('../../../../lib/whatsappService')

// Initialize WhatsApp service
const whatsappService = new WhatsAppService()

interface WhatsAppMessage {
    to: string
    message: string
    messageType?: 'text' | 'image' | 'video' | 'audio' | 'file'
    mediaUrl?: string
    buttons?: Array<{
        type: string
        text: string
        payload?: string
        url?: string
        phone?: string
    }>
    useManyChat?: boolean
}

export async function POST(request: NextRequest) {
    try {
        const body: WhatsAppMessage = await request.json()
        const { to, message, messageType = 'text', mediaUrl, buttons, useManyChat = false } = body

        // Validate required fields
        if (!to || !message) {
            return NextResponse.json(
                { error: 'Missing required fields: to and message' },
                { status: 400 }
            )
        }

        // Prepare message data
        const messageData = {
            to,
            message,
            messageType,
            ...(mediaUrl && { mediaUrl }),
            ...(buttons && { buttons }),
            useManyChat,
            provider: useManyChat ? 'manychat' : 'whatsapp',
            timestamp: new Date().toISOString()
        }

        // Send message through WhatsApp service
        const result = await whatsappService.sendMessage(messageData)

        return NextResponse.json({
            success: true,
            messageId: result.messageId,
            provider: result.provider,
            status: 'sent'
        })

    } catch (error) {
        console.error('Error sending WhatsApp message:', error)
        return NextResponse.json(
            { error: 'Internal server error', details: error.message },
            { status: 500 }
        )
    }
}

// Helper function to send text messages
export async function sendTextMessage(to: string, message: string, useManyChat = false) {
    try {
        const response = await fetch('/api/whatsapp/send', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                to,
                message,
                messageType: 'text',
                useManyChat
            }),
        })

        return await response.json()
    } catch (error) {
        console.error('Error sending text message:', error)
        throw error
    }
}

// Helper function to send messages with buttons
export async function sendButtonMessage(
    to: string,
    message: string,
    buttons: Array<{
        type: string
        text: string
        payload?: string
        url?: string
        phone?: string
    }>,
    useManyChat = false
) {
    try {
        const response = await fetch('/api/whatsapp/send', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                to,
                message,
                messageType: 'text',
                buttons,
                useManyChat
            }),
        })

        return await response.json()
    } catch (error) {
        console.error('Error sending button message:', error)
        throw error
    }
}

// Helper function to send media messages
export async function sendMediaMessage(
    to: string,
    mediaUrl: string,
    mediaType: 'image' | 'video' | 'audio' | 'file',
    caption?: string,
    useManyChat = false
) {
    try {
        const response = await fetch('/api/whatsapp/send', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                to,
                message: caption || '',
                messageType: mediaType,
                mediaUrl,
                useManyChat
            }),
        })

        return await response.json()
    } catch (error) {
        console.error('Error sending media message:', error)
        throw error
    }
}
