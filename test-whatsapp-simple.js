const axios = require('axios');

const testWhatsApp = async () => {
    console.log('📱 Testing WhatsApp API...\n');

    try {
        const response = await axios.post('http://localhost:3003/api/whatsapp/send', {
            to: '+60123456789',
            message: 'Hello from WhatsApp Bot!',
            useManyChat: true
        });

        console.log('✅ WhatsApp API Response:');
        console.log(JSON.stringify(response.data, null, 2));

    } catch (error) {
        console.log('❌ WhatsApp API Error:');
        console.log('Status:', error.response?.status);
        console.log('Error:', error.response?.data || error.message);
    }
};

testWhatsApp();
