// Demo file for ManyChat integration
// This file demonstrates how to use the ManyChat integration with WhatsApp Bot

const { sendTextMessage, sendButtonMessage, sendMediaMessage } = require('../app/api/manychat/send/route');

// Example subscriber ID (replace with actual subscriber ID)
const SUBSCRIBER_ID = '123456789';

// Example 1: Send a simple text message
async function sendWelcomeMessage() {
    try {
        const result = await sendTextMessage(SUBSCRIBER_ID, 'Welcome to our WhatsApp Bot! How can I help you today?');
        console.log('Welcome message sent:', result);
        return result;
    } catch (error) {
        console.error('Error sending welcome message:', error);
    }
}

// Example 2: Send a message with buttons
async function sendMenuMessage() {
    try {
        const result = await sendButtonMessage(
            SUBSCRIBER_ID,
            'Please choose an option:',
            [
                {
                    type: 'postback',
                    text: 'Products',
                    payload: 'MENU_PRODUCTS'
                },
                {
                    type: 'postback',
                    text: 'Support',
                    payload: 'MENU_SUPPORT'
                },
                {
                    type: 'postback',
                    text: 'About Us',
                    payload: 'MENU_ABOUT'
                }
            ]
        );
        console.log('Menu message sent:', result);
        return result;
    } catch (error) {
        console.error('Error sending menu message:', error);
    }
}

// Example 3: Send a media message
async function sendProductImage() {
    try {
        const result = await sendMediaMessage(
            SUBSCRIBER_ID,
            'https://example.com/product-image.jpg',
            'image',
            'Check out our latest product!'
        );
        console.log('Product image sent:', result);
        return result;
    } catch (error) {
        console.error('Error sending product image:', error);
    }
}

// Example 4: Handle webhook events
async function handleWebhookEvent(webhookData) {
    const { event, sender, message } = webhookData;
    
    console.log(`Received ${event} from ${sender.name}: ${message.text}`);
    
    switch (event) {
        case 'message_received':
            // Process incoming message
            await processIncomingMessage(sender.id, message.text);
            break;
        case 'message_delivered':
            console.log(`Message delivered to ${sender.name}`);
            break;
        case 'message_read':
            console.log(`Message read by ${sender.name}`);
            break;
        default:
            console.log(`Unhandled event: ${event}`);
    }
}

// Example 5: Process incoming message
async function processIncomingMessage(senderId, messageText) {
    const lowerMessage = messageText.toLowerCase();
    
    if (lowerMessage.includes('hello') || lowerMessage.includes('hi')) {
        await sendTextMessage(senderId, 'Hello! How can I assist you today?');
    } else if (lowerMessage.includes('product')) {
        await sendTextMessage(senderId, 'Our products include:\n1. Product A - $10\n2. Product B - $20\n3. Product C - $30');
    } else if (lowerMessage.includes('help')) {
        await sendTextMessage(senderId, 'I can help you with:\n- Product information\n- Order status\n- Customer support\nType "menu" to see all options.');
    } else if (lowerMessage.includes('menu')) {
        await sendMenuMessage();
    } else {
        await sendTextMessage(senderId, 'I\'m not sure how to help with that. Type "help" to see available options.');
    }
}

// Example 6: Send order confirmation
async function sendOrderConfirmation(orderId) {
    try {
        const result = await sendButtonMessage(
            SUBSCRIBER_ID,
            `Your order #${orderId} has been confirmed!`,
            [
                {
                    type: 'postback',
                    text: 'Track Order',
                    payload: `TRACK_ORDER_${orderId}`
                },
                {
                    type: 'postback',
                    text: 'Contact Support',
                    payload: 'CONTACT_SUPPORT'
                }
            ]
        );
        console.log('Order confirmation sent:', result);
        return result;
    } catch (error) {
        console.error('Error sending order confirmation:', error);
    }
}

// Example 7: Send promotional message
async function sendPromotionalMessage() {
    try {
        const result = await sendMediaMessage(
            SUBSCRIBER_ID,
            'https://example.com/promotion-banner.jpg',
            'image',
            'Special offer! Get 20% off on all products this weekend. Use code: WEEKEND20'
        );
        console.log('Promotional message sent:', result);
        return result;
    } catch (error) {
        console.error('Error sending promotional message:', error);
    }
}

// Example 8: Send appointment reminder
async function sendAppointmentReminder(appointmentDetails) {
    try {
        const { date, time, service } = appointmentDetails;
        const result = await sendButtonMessage(
            SUBSCRIBER_ID,
            `Reminder: You have an appointment for ${service} on ${date} at ${time}`,
            [
                {
                    type: 'postback',
                    text: 'Confirm',
                    payload: 'CONFIRM_APPOINTMENT'
                },
                {
                    type: 'postback',
                    text: 'Reschedule',
                    payload: 'RESCHEDULE_APPOINTMENT'
                },
                {
                    type: 'postback',
                    text: 'Cancel',
                    payload: 'CANCEL_APPOINTMENT'
                }
            ]
        );
        console.log('Appointment reminder sent:', result);
        return result;
    } catch (error) {
        console.error('Error sending appointment reminder:', error);
    }
}

// Export functions for use in other files
module.exports = {
    sendWelcomeMessage,
    sendMenuMessage,
    sendProductImage,
    handleWebhookEvent,
    processIncomingMessage,
    sendOrderConfirmation,
    sendPromotionalMessage,
    sendAppointmentReminder
};

// Run demo functions if this file is executed directly
if (require.main === module) {
    console.log('Running ManyChat integration demo...');
    
    // Uncomment the functions you want to test
    // sendWelcomeMessage();
    // sendMenuMessage();
    // sendProductImage();
    // sendOrderConfirmation('12345');
    // sendPromotionalMessage();
    // sendAppointmentReminder({
    //     date: '2024-01-15',
    //     time: '14:30',
    //     service: 'Haircut'
    // });
}
