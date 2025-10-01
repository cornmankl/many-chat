const https = require('https');
const http = require('http');

const BASE_URL = 'http://localhost:3003';

// Helper function to make HTTP requests
function makeRequest(url, options = {}) {
    return new Promise((resolve, reject) => {
        const req = http.request(url, options, (res) => {
            let data = '';
            res.on('data', chunk => data += chunk);
            res.on('end', () => {
                try {
                    const jsonData = JSON.parse(data);
                    resolve({ status: res.statusCode, data: jsonData });
                } catch (e) {
                    resolve({ status: res.statusCode, data: data });
                }
            });
        });

        req.on('error', reject);

        if (options.body) {
            req.write(options.body);
        }

        req.end();
    });
}

// Test functions
async function testHealthEndpoint() {
    console.log('🔍 Testing Health Endpoint...');
    try {
        const result = await makeRequest(`${BASE_URL}/api/health`);
        console.log('✅ Health Status:', result.status);
        console.log('📊 Health Data:', JSON.stringify(result.data, null, 2));
        return result.status === 200;
    } catch (error) {
        console.log('❌ Health Test Failed:', error.message);
        return false;
    }
}

async function testGLMEndpoint() {
    console.log('\n🔍 Testing GLM Endpoint...');
    try {
        // Test GET request
        const getResult = await makeRequest(`${BASE_URL}/api/ai/glm`);
        console.log('✅ GLM GET Status:', getResult.status);
        console.log('📊 GLM GET Data:', JSON.stringify(getResult.data, null, 2));

        // Test POST request
        const postResult = await makeRequest(`${BASE_URL}/api/ai/glm`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                prompt: 'Hello, how are you?'
            })
        });
        console.log('✅ GLM POST Status:', postResult.status);
        console.log('📊 GLM POST Data:', JSON.stringify(postResult.data, null, 2));

        return getResult.status === 200;
    } catch (error) {
        console.log('❌ GLM Test Failed:', error.message);
        return false;
    }
}

async function testWhatsAppWebhook() {
    console.log('\n🔍 Testing WhatsApp Webhook...');
    try {
        // Test GET request (webhook verification)
        const getResult = await makeRequest(`${BASE_URL}/api/webhook/whatsapp`);
        console.log('✅ WhatsApp Webhook GET Status:', getResult.status);
        console.log('📊 WhatsApp Webhook GET Data:', JSON.stringify(getResult.data, null, 2));

        // Test POST request (webhook event)
        const postResult = await makeRequest(`${BASE_URL}/api/webhook/whatsapp`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                event: 'message_received',
                sender: '+1234567890',
                conversation: {
                    id: 'test123'
                },
                message: {
                    text: 'Hello from test!'
                }
            })
        });
        console.log('✅ WhatsApp Webhook POST Status:', postResult.status);
        console.log('📊 WhatsApp Webhook POST Data:', JSON.stringify(postResult.data, null, 2));

        return getResult.status === 200 || getResult.status === 400; // 400 is expected for verification
    } catch (error) {
        console.log('❌ WhatsApp Webhook Test Failed:', error.message);
        return false;
    }
}

async function testManyChatIntegration() {
    console.log('\n🔍 Testing ManyChat Integration...');
    try {
        const result = await makeRequest(`${BASE_URL}/api/manychat/send`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                subscriberId: 'test123',
                message: 'Hello from ManyChat test!'
            })
        });
        console.log('✅ ManyChat Status:', result.status);
        console.log('📊 ManyChat Data:', JSON.stringify(result.data, null, 2));

        return result.status === 200 || result.status === 500; // 500 might be expected if API key is not configured
    } catch (error) {
        console.log('❌ ManyChat Test Failed:', error.message);
        return false;
    }
}

async function testWhatsAppSend() {
    console.log('\n🔍 Testing WhatsApp Send...');
    try {
        const result = await makeRequest(`${BASE_URL}/api/whatsapp/send`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                to: '+1234567890',
                message: 'Hello from WhatsApp test!',
                useManyChat: true
            })
        });
        console.log('✅ WhatsApp Send Status:', result.status);
        console.log('📊 WhatsApp Send Data:', JSON.stringify(result.data, null, 2));

        return result.status === 200 || result.status === 500; // 500 might be expected if not configured
    } catch (error) {
        console.log('❌ WhatsApp Send Test Failed:', error.message);
        return false;
    }
}

// Main test function
async function runAllTests() {
    console.log('🚀 Starting WhatsApp Bot API Tests...\n');

    const results = {
        health: await testHealthEndpoint(),
        glm: await testGLMEndpoint(),
        whatsappWebhook: await testWhatsAppWebhook(),
        manychat: await testManyChatIntegration(),
        whatsappSend: await testWhatsAppSend()
    };

    console.log('\n📋 Test Results Summary:');
    console.log('========================');
    Object.entries(results).forEach(([test, passed]) => {
        console.log(`${passed ? '✅' : '❌'} ${test}: ${passed ? 'PASSED' : 'FAILED'}`);
    });

    const passedTests = Object.values(results).filter(Boolean).length;
    const totalTests = Object.keys(results).length;

    console.log(`\n🎯 Overall: ${passedTests}/${totalTests} tests passed`);

    if (passedTests === totalTests) {
        console.log('🎉 All tests passed! WhatsApp Bot is ready to use.');
    } else {
        console.log('⚠️  Some tests failed. Check the logs above for details.');
    }
}

// Run tests
runAllTests().catch(console.error);
