const axios = require('axios');
const BASE_URL = 'http://localhost:5001/api/v1';

async function testEndpoints() {
    try {
        // Test root endpoint
        console.log('Testing root endpoint...');
        const rootResponse = await axios.get(`${BASE_URL}`);
        console.log('Root endpoint response:', rootResponse.data);

        // Test activities endpoint
        console.log('\nTesting activities endpoint...');
        const activitiesResponse = await axios.get(`${BASE_URL}/activities`);
        console.log('Activities endpoint response:', activitiesResponse.data);

        // Test auth register endpoint
        console.log('\nTesting registration...');
        const registerResponse = await axios.post(`${BASE_URL}/auth/register`, {
            name: 'Test User',
            email: 'test@example.com',
            password: 'password123',
            role: 'user'
        });
        console.log('Registration response:', registerResponse.data);

        // Test auth login endpoint
        console.log('\nTesting login...');
        const loginResponse = await axios.post(`${BASE_URL}/auth/login`, {
            email: 'test@example.com',
            password: 'password123'
        });
        console.log('Login response:', loginResponse.data);

        const token = loginResponse.data.token;
        const config = {
            headers: { Authorization: `Bearer ${token}` }
        };

        // Test getting user profile
        console.log('\nTesting get user profile...');
        const profileResponse = await axios.get(`${BASE_URL}/users/me`, config);
        console.log('User profile:', profileResponse.data);

    } catch (error) {
        console.error('Error:', error.response ? error.response.data : error.message);
    }
}

testEndpoints();
