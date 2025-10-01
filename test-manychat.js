const axios = require('axios');

const testManyChat = async () => {
    console.log('💬 Testing ManyChat API...\n');

    try {
        const response = await axios.post('http://localhost:3003/api/manychat/send', {
            subscriber_id: 'demo_user_123',
            data: {
                version: 'v2.0',
                content: {
                    type: 'text',
                    text: 'Test message from ManyChat API'
                }
            }
        });

        console.log('✅ ManyChat API Response:');
        console.log(JSON.stringify(response.data, null, 2));

    } catch (error) {
        console.log('❌ ManyChat API Error:');
        console.log('Status:', error.response?.status);
        console.log('Error:', error.response?.data || error.message);
    }
};

testManyChat();
