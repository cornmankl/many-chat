const axios = require('axios');

const testAllAPIs = async () => {
    console.log('🚀 Testing All WhatsApp Bot APIs...\n');

    const results = {};

    // Test 1: Health Check
    try {
        const healthResponse = await axios.get('http://localhost:3003/api/health');
        results.health = healthResponse.status === 200;
        console.log('✅ Health Check: PASSED');
    } catch (error) {
        results.health = false;
        console.log('❌ Health Check: FAILED');
    }

    // Test 2: AI/GLM API
    try {
        const aiResponse = await axios.post('http://localhost:3003/api/ai/glm', {
            prompt: 'Hello, how are you?',
            options: {
                model: 'glm-4.6',
                temperature: 0.7,
                maxTokens: 50
            }
        });
        results.ai = aiResponse.status === 200;
        console.log('✅ AI/GLM API: PASSED');
        console.log('   Response:', aiResponse.data.response || 'Empty response');
    } catch (error) {
        results.ai = false;
        console.log('❌ AI/GLM API: FAILED');
        console.log('   Error:', error.response?.data?.error || error.message);
    }

    // Test 3: ManyChat API
    try {
        const manychatResponse = await axios.post('http://localhost:3003/api/manychat/send', {
            subscriber_id: 'demo_user_123',
            data: {
                version: 'v2.0',
                content: {
                    type: 'text',
                    text: 'Test message from ManyChat API'
                }
            }
        });
        results.manychat = manychatResponse.status === 200;
        console.log('✅ ManyChat API: PASSED');
    } catch (error) {
        results.manychat = false;
        console.log('❌ ManyChat API: FAILED');
        console.log('   Error:', error.response?.data?.error || error.message);
    }

    // Test 4: WhatsApp API
    try {
        const whatsappResponse = await axios.post('http://localhost:3003/api/whatsapp/send', {
            to: '+60123456789',
            message: 'Hello from WhatsApp Bot!',
            useManyChat: true
        });
        results.whatsapp = whatsappResponse.status === 200;
        console.log('✅ WhatsApp API: PASSED');
    } catch (error) {
        results.whatsapp = false;
        console.log('❌ WhatsApp API: FAILED');
        console.log('   Error:', error.response?.data?.error || error.message);
    }

    // Test 5: Webhook
    try {
        const webhookResponse = await axios.get('http://localhost:3003/api/webhook/whatsapp');
        results.webhook = webhookResponse.status === 403; // Expected 403 for verification
        console.log('✅ Webhook API: PASSED (403 expected)');
    } catch (error) {
        results.webhook = false;
        console.log('❌ Webhook API: FAILED');
        console.log('   Error:', error.response?.data?.error || error.message);
    }

    // Summary
    console.log('\n📊 Test Results Summary:');
    console.log('========================');
    console.log(`Health Check: ${results.health ? '✅ PASS' : '❌ FAIL'}`);
    console.log(`AI/GLM API: ${results.ai ? '✅ PASS' : '❌ FAIL'}`);
    console.log(`ManyChat API: ${results.manychat ? '✅ PASS' : '❌ FAIL'}`);
    console.log(`WhatsApp API: ${results.whatsapp ? '✅ PASS' : '❌ FAIL'}`);
    console.log(`Webhook API: ${results.webhook ? '✅ PASS' : '❌ FAIL'}`);

    const passedCount = Object.values(results).filter(Boolean).length;
    const totalCount = Object.keys(results).length;
    console.log(`\n🎯 Overall: ${passedCount}/${totalCount} tests passed`);

    if (passedCount === totalCount) {
        console.log('🎉 All tests passed successfully!');
    } else {
        console.log('⚠️  Some tests failed. Check the logs above for details.');
    }
};

testAllAPIs();
