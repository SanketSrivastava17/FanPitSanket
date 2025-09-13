import axios from 'axios';

const API_BASE = 'http://localhost:3000';

async function testAuth() {
    try {
        console.log('🚀 Testing Authentication API...\n');

        // Test 1: Register a new user
        console.log('1️⃣ Testing user registration...');
        const registerData = {
            email: 'test@example.com',
            password: 'password123',
            firstName: 'John',
            lastName: 'Doe',
            phone: '+1234567890',
            role: 'consumer'
        };

        const registerResponse = await axios.post(`${API_BASE}/auth/register`, registerData);
        console.log('✅ Registration successful!');
        console.log('User:', registerResponse.data.user);

        const token = registerResponse.data.access_token;
        console.log('🔑 Token received:', token.substring(0, 20) + '...\n');

        // Test 2: Login with the same user
        console.log('2️⃣ Testing user login...');
        const loginData = {
            email: 'test@example.com',
            password: 'password123'
        };

        const loginResponse = await axios.post(`${API_BASE}/auth/login`, loginData);
        console.log('✅ Login successful!');
        console.log('User:', loginResponse.data.user);

        const loginToken = loginResponse.data.access_token;
        console.log('🔑 Login token received:', loginToken.substring(0, 20) + '...\n');

        // Test 3: Get user profile (protected route)
        console.log('3️⃣ Testing protected profile route...');
        const profileResponse = await axios.get(`${API_BASE}/auth/profile`, {
            headers: {
                Authorization: `Bearer ${loginToken}`
            }
        });
        console.log('✅ Profile retrieved successfully!');
        console.log('Profile:', profileResponse.data);

        console.log('\n🎉 All tests passed! Authentication system is working correctly.');

    } catch (error: any) {
        console.error('❌ Test failed:', error.response?.data || error.message);
    }
}

testAuth();
