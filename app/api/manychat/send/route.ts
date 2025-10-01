import { NextRequest, NextResponse } from 'next/server'

interface ManyChatMessage {
    subscriber_id: string
    data: {
        version?: string
        content?: {
            type: string
            text?: string
            media_url?: string
            buttons?: Array<{
                type: string
                text: string
                url?: string
                phone?: string
                action?: {
                    type: string
                    url?: string
                    block_name?: string
                }
            }>
        }
    }
}

export async function POST(request: NextRequest) {
    try {
        const body: ManyChatMessage = await request.json()
        const { subscriber_id, data } = body

        // Validate required fields
        if (!subscriber_id || !data) {
            return NextResponse.json(
                { error: 'Missing required fields: subscriber_id and data' },
                { status: 400 }
            )
        }

        // Get ManyChat API token from environment variables
        const manychatApiToken = process.env.MANYCHAT_API_TOKEN
        if (!manychatApiToken) {
            return NextResponse.json(
                { error: 'ManyChat API token not configured' },
                { status: 500 }
            )
        }

        // Send message to ManyChat API
        const response = await fetch(`https://api.manychat.com/fb/sending/send?subscriber_id=${subscriber_id}`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${manychatApiToken}`,
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                ...data,
                version: data.version || 'v2',
            }),
        })

        if (!response.ok) {
            const errorData = await response.json()
            return NextResponse.json(
                { error: 'Failed to send message via ManyChat', details: errorData },
                { status: response.status }
            )
        }

        const result = await response.json()

        // Log the message for tracking
        console.log('Message sent via ManyChat:', {
            subscriber_id,
            message_id: result.message_id,
            timestamp: new Date().toISOString()
        })

        return NextResponse.json({
            success: true,
            message_id: result.message_id,
            status: result.status
        })

    } catch (error) {
        console.error('Error sending message via ManyChat:', error)
        return NextResponse.json(
            { error: 'Internal server error' },
            { status: 500 }
        )
    }
}

// Helper function to send text messages
export async function sendTextMessage(subscriberId: string, text: string) {
    try {
        const manychatApiToken = process.env.MANYCHAT_API_TOKEN;
        if (!manychatApiToken) {
            throw new Error('ManyChat API token not configured');
        }

        const response = await fetch(`https://api.manychat.com/fb/sending/send?subscriber_id=${subscriberId}`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${manychatApiToken}`,
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                data: {
                    version: 'v2',
                    content: {
                        messages: [{
                            type: 'text',
                            text: text
                        }]
                    }
                }
            }),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(`Failed to send text message: ${JSON.stringify(errorData)}`);
        }

        return await response.json();
    } catch (error) {
        console.error('Error sending text message:', error);
        throw error;
    }
}

// Helper function to send messages with buttons
export async function sendButtonMessage(
    subscriberId: string,
    text: string,
    buttons: Array<{
        type: string
        text: string
        payload?: string
        url?: string
        phone?: string
    }>
) {
    try {
        const manychatApiToken = process.env.MANYCHAT_API_TOKEN;
        if (!manychatApiToken) {
            throw new Error('ManyChat API token not configured');
        }

        const response = await fetch(`https://api.manychat.com/fb/sending/send?subscriber_id=${subscriberId}`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${manychatApiToken}`,
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                data: {
                    version: 'v2',
                    content: {
                        messages: [{
                            type: 'text',
                            text: text,
                            buttons: buttons.map(button => ({
                                type: 'postback',
                                text: button.text,
                                payload: button.payload || button.text
                            }))
                        }]
                    }
                }
            }),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(`Failed to send button message: ${JSON.stringify(errorData)}`);
        }

        return await response.json();
    } catch (error) {
        console.error('Error sending button message:', error);
        throw error;
    }
}

// Helper function to send media messages
export async function sendMediaMessage(
    subscriberId: string,
    mediaUrl: string,
    mediaType: 'image' | 'video' | 'audio' | 'file',
    caption?: string
) {
    try {
        const manychatApiToken = process.env.MANYCHAT_API_TOKEN;
        if (!manychatApiToken) {
            throw new Error('ManyChat API token not configured');
        }

        const response = await fetch(`https://api.manychat.com/fb/sending/send?subscriber_id=${subscriberId}`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${manychatApiToken}`,
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                data: {
                    version: 'v2',
                    content: {
                        messages: [{
                            type: mediaType,
                            [`${mediaType}_url`]: mediaUrl,
                            ...(caption && { caption })
                        }]
                    }
                }
            }),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(`Failed to send media message: ${JSON.stringify(errorData)}`);
        }

        return await response.json();
    } catch (error) {
        console.error('Error sending media message:', error);
        throw error;
    }
}

// Helper function to send template messages
export async function sendTemplateMessage(
    subscriberId: string,
    templateName: string,
    templateData?: Record<string, any>
) {
    try {
        const manychatApiToken = process.env.MANYCHAT_API_TOKEN;
        if (!manychatApiToken) {
            throw new Error('ManyChat API token not configured');
        }

        const response = await fetch(`https://api.manychat.com/fb/sending/send?subscriber_id=${subscriberId}`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${manychatApiToken}`,
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                data: {
                    version: 'v2',
                    content: {
                        messages: [{
                            type: 'template',
                            template_name: templateName,
                            ...(templateData && { template_data: templateData })
                        }]
                    }
                }
            }),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(`Failed to send template message: ${JSON.stringify(errorData)}`);
        }

        return await response.json();
    } catch (error) {
        console.error('Error sending template message:', error);
        throw error;
    }
}

// Helper function to get subscriber info
export async function getSubscriberInfo(subscriberId: string) {
    try {
        const manychatApiToken = process.env.MANYCHAT_API_TOKEN;
        if (!manychatApiToken) {
            throw new Error('ManyChat API token not configured');
        }

        const response = await fetch(`https://api.manychat.com/fb/subscriber/getInfo?subscriber_id=${subscriberId}`, {
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${manychatApiToken}`,
                'Content-Type': 'application/json',
            },
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(`Failed to get subscriber info: ${JSON.stringify(errorData)}`);
        }

        return await response.json();
    } catch (error) {
        console.error('Error getting subscriber info:', error);
        throw error;
    }
}

// Helper function to set custom field
export async function setCustomField(
    subscriberId: string,
    fieldId: string,
    fieldValue: string
) {
    try {
        const manychatApiToken = process.env.MANYCHAT_API_TOKEN;
        if (!manychatApiToken) {
            throw new Error('ManyChat API token not configured');
        }

        const response = await fetch(`https://api.manychat.com/fb/subscriber/setCustomField`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${manychatApiToken}`,
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                subscriber_id: subscriberId,
                field_id: fieldId,
                value: fieldValue
            }),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(`Failed to set custom field: ${JSON.stringify(errorData)}`);
        }

        return await response.json();
    } catch (error) {
        console.error('Error setting custom field:', error);
        throw error;
    }
}

// Helper function to add tag
export async function addTag(subscriberId: string, tagName: string) {
    try {
        const manychatApiToken = process.env.MANYCHAT_API_TOKEN;
        if (!manychatApiToken) {
            throw new Error('ManyChat API token not configured');
        }

        const response = await fetch(`https://api.manychat.com/fb/subscriber/addTag`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${manychatApiToken}`,
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                subscriber_id: subscriberId,
                tag_name: tagName
            }),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(`Failed to add tag: ${JSON.stringify(errorData)}`);
        }

        return await response.json();
    } catch (error) {
        console.error('Error adding tag:', error);
        throw error;
    }
}
