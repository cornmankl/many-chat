const axios = require('axios');

const testAI = async () => {
    console.log('🤖 Testing GLM-4.6 AI API...\n');

    try {
        const response = await axios.post('http://localhost:3003/api/ai/glm', {
            prompt: 'Hello, how are you?',
            options: {
                model: 'glm-4.6',
                temperature: 0.7,
                maxTokens: 100
            }
        });

        console.log('✅ AI API Response:');
        console.log(JSON.stringify(response.data, null, 2));

    } catch (error) {
        console.log('❌ AI API Error:');
        console.log('Status:', error.response?.status);
        console.log('Error:', error.response?.data || error.message);
    }
};

testAI();
