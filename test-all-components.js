const axios = require('axios');

async function testAllComponents() {
    console.log('🔍 Testing All WhatsApp Bot Components...\n');

    const results = {
        health: false,
        dashboard: false,
        demo: false,
        whatsappApi: false,
        manychatApi: false,
        aiApi: false,
        webhookApi: false
    };

    try {
        // Test 1: Health Check
        console.log('1. 🏥 Testing Health Endpoint...');
        try {
            const healthResponse = await axios.get('http://localhost:3003/api/health');
            console.log('   ✅ Health Status:', healthResponse.data.status);
            console.log('   📊 Database:', healthResponse.data.database?.status || 'N/A');
            console.log('   🔧 Services:', Object.keys(healthResponse.data.services || {}).join(', '));
            results.health = true;
        } catch (error) {
            console.log('   ❌ Health Check Failed:', error.message);
        }

        // Test 2: Dashboard Page
        console.log('\n2. 🏠 Testing Dashboard Page...');
        try {
            const dashboardResponse = await axios.get('http://localhost:3003/');
            if (dashboardResponse.data.includes('WhatsApp Bot')) {
                console.log('   ✅ Dashboard Page OK - Contains WhatsApp Bot content');
                results.dashboard = true;
            } else {
                console.log('   ⚠️ Dashboard Page - Content not as expected');
            }
        } catch (error) {
            console.log('   ❌ Dashboard Page Failed:', error.message);
        }

        // Test 3: Demo Page
        console.log('\n3. 🎮 Testing Demo Page...');
        try {
            const demoResponse = await axios.get('http://localhost:3003/demo');
            if (demoResponse.data.includes('WhatsApp Bot Demo') || demoResponse.data.includes('Live Chat Demo')) {
                console.log('   ✅ Demo Page OK - Contains WhatsApp Bot Demo content');
                results.demo = true;
            } else {
                console.log('   ⚠️ Demo Page - Content not as expected');
            }
        } catch (error) {
            console.log('   ❌ Demo Page Failed:', error.message);
        }

        // Test 4: WhatsApp API
        console.log('\n4. 📱 Testing WhatsApp Send API...');
        try {
            const whatsappData = {
                to: '+60123456789',
                message: 'Test message from WhatsApp API',
                useManyChat: true
            };
            const whatsappResponse = await axios.post('http://localhost:3003/api/whatsapp/send', whatsappData);
            console.log('   ✅ WhatsApp API OK - Response:', whatsappResponse.data);
            results.whatsappApi = true;
        } catch (error) {
            console.log('   ❌ WhatsApp API Failed:', error.response?.data?.error || error.message);
        }

        // Test 5: ManyChat API
        console.log('\n5. 💬 Testing ManyChat Send API...');
        try {
            const manychatData = {
                subscriber_id: 'demo_user_123',
                data: {
                    version: 'v2.0',
                    content: {
                        type: 'text',
                        text: 'Test message from ManyChat API'
                    }
                }
            };
            const manychatResponse = await axios.post('http://localhost:3003/api/manychat/send', manychatData);
            console.log('   ✅ ManyChat API OK - Response:', manychatResponse.data);
            results.manychatApi = true;
        } catch (error) {
            console.log('   ❌ ManyChat API Failed:', error.response?.data?.error || error.message);
        }

        // Test 6: AI/GLM API
        console.log('\n6. 🤖 Testing GLM-4.6 AI API...');
        try {
            const aiData = {
                prompt: 'Hello, how are you?'
            };
            const aiResponse = await axios.post('http://localhost:3003/api/ai/glm', aiData);
            console.log('   ✅ AI API OK - Response:', aiResponse.data);
            results.aiApi = true;
        } catch (error) {
            console.log('   ❌ AI API Failed:', error.response?.data?.error || error.message);
        }

        // Test 7: Webhook API
        console.log('\n7. 🔗 Testing Webhook API...');
        try {
            const webhookResponse = await axios.get('http://localhost:3003/api/webhook/whatsapp');
            console.log('   ✅ Webhook API OK - Response:', webhookResponse.status);
            results.webhookApi = true;
        } catch (error) {
            if (error.response?.status === 403) {
                console.log('   ✅ Webhook API OK - Expected 403 for verification');
                results.webhookApi = true;
            } else {
                console.log('   ❌ Webhook API Failed:', error.response?.data?.error || error.message);
            }
        }

    } catch (error) {
        console.error('❌ Test suite failed:', error.message);
    }

    // Summary
    console.log('\n📋 TEST RESULTS SUMMARY:');
    console.log('========================');
    console.log(`🏥 Health Check: ${results.health ? '✅ OK' : '❌ FAILED'}`);
    console.log(`🏠 Dashboard: ${results.dashboard ? '✅ OK' : '❌ FAILED'}`);
    console.log(`🎮 Demo Page: ${results.demo ? '✅ OK' : '❌ FAILED'}`);
    console.log(`📱 WhatsApp API: ${results.whatsappApi ? '✅ OK' : '❌ FAILED'}`);
    console.log(`💬 ManyChat API: ${results.manychatApi ? '✅ OK' : '❌ FAILED'}`);
    console.log(`🤖 AI API: ${results.aiApi ? '✅ OK' : '❌ FAILED'}`);
    console.log(`🔗 Webhook API: ${results.webhookApi ? '✅ OK' : '❌ FAILED'}`);

    const passedCount = Object.values(results).filter(Boolean).length;
    const totalCount = Object.keys(results).length;
    console.log(`\n🎯 Overall: ${passedCount}/${totalCount} components working`);

    if (passedCount === totalCount) {
        console.log('🎉 All components are working perfectly!');
    } else if (passedCount >= totalCount * 0.7) {
        console.log('👍 Most components are working well!');
    } else {
        console.log('⚠️ Several components need attention.');
    }

    return results;
}

testAllComponents();
