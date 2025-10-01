const axios = require('axios');

async function testWhatsAppBot() {
    try {
        console.log('🚀 Testing WhatsApp Bot...\n');
        
        // Test 1: Health Check
        console.log('1. Testing Health Endpoint...');
        const healthResponse = await axios.get('http://localhost:3003/api/health');
        console.log('✅ Health Status:', healthResponse.data.status);
        
        // Test 2: Send WhatsApp Message via ManyChat
        console.log('\n2. Testing WhatsApp Send via ManyChat...');
        const messageData = {
            to: '+60123456789',
            message: 'Hello from WhatsApp Bot! This is a test message.',
            useManyChat: true
        };
        
        const whatsappResponse = await axios.post('http://localhost:3003/api/whatsapp/send', messageData);
        console.log('✅ WhatsApp Send Response:', whatsappResponse.data);
        
        // Test 3: Send via ManyChat API directly
        console.log('\n3. Testing ManyChat API directly...');
        const manychatData = {
            subscriberId: 'demo_user_123',
            message: 'Hello from ManyChat API!'
        };
        
        const manychatResponse = await axios.post('http://localhost:3003/api/manychat/send', manychatResponse);
        console.log('✅ ManyChat Response:', manychatResponse.data);
        
        // Test 4: Test GLM-4.6 AI
        console.log('\n4. Testing GLM-4.6 AI...');
        const aiData = {
            prompt: 'Hello, how are you?'
        };
        
        const aiResponse = await axios.post('http://localhost:3003/api/ai/glm', aiData);
        console.log('✅ AI Response:', aiResponse.data);
        
        console.log('\n🎉 All tests completed successfully!');
        
    } catch (error) {
        console.error('❌ Test failed:', error.response?.data || error.message);
    }
}

testWhatsAppBot();
