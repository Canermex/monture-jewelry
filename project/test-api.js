// Simple API test script
import axios from 'axios';

const API_URL = 'http://localhost:3001/api';

console.log('🧪 Testing Jewelry Analysis API\n');

async function testAPI() {
  try {
    // Test 1: Health Check
    console.log('1️⃣ Testing health endpoint...');
    const healthResponse = await axios.get(`${API_URL}/health`);
    console.log('✅ Health check:', healthResponse.data.status);
    console.log('');

    // Test 2: Get Statistics
    console.log('2️⃣ Testing stats endpoint...');
    const statsResponse = await axios.get(`${API_URL}/stats`);
    console.log('✅ Statistics:');
    console.log('   Total Models:', statsResponse.data.stats.totalModels);
    console.log('   Total Stones:', statsResponse.data.stats.totalStones);
    console.log('   Avg Confidence:', (statsResponse.data.stats.averageConfidence * 100).toFixed(1) + '%');
    console.log('');

    // Test 3: Get Models
    console.log('3️⃣ Testing models list endpoint...');
    const modelsResponse = await axios.get(`${API_URL}/models?limit=3`);
    console.log('✅ Models found:', modelsResponse.data.models?.length || 0);
    if (modelsResponse.data.models?.length > 0) {
      console.log('   First model:', modelsResponse.data.models[0].title);
    }
    console.log('');

    // Test 4: Search
    console.log('4️⃣ Testing search endpoint...');
    const searchResponse = await axios.post(`${API_URL}/search`, {
      query: 'ring',
      filters: {},
      limit: 3
    });
    console.log('✅ Search results:', searchResponse.data.results?.length || 0);
    console.log('');

    console.log('🎉 All tests passed!\n');
    console.log('Your API is working correctly.');
    console.log('You can now integrate it into your Bolt app.');
    console.log('\nNext steps:');
    console.log('1. Check BOLT_INTEGRATION.md for integration guide');
    console.log('2. Start building your frontend components');
    console.log('3. Test scraping with a real CGTrader URL\n');

  } catch (error) {
    if (error.code === 'ECONNREFUSED') {
      console.error('❌ Error: Cannot connect to API server');
      console.error('\nMake sure the API is running:');
      console.error('   npm run api\n');
    } else {
      console.error('❌ Test failed:', error.message);
      if (error.response) {
        console.error('   Status:', error.response.status);
        console.error('   Data:', error.response.data);
      }
    }
    process.exit(1);
  }
}

testAPI();
