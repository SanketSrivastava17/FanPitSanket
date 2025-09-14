// Simple Razorpay Test with Node.js fetch
const https = require('https');
const http = require('http');

function makeRequest(options, postData = null) {
    return new Promise((resolve, reject) => {
        const protocol = options.protocol === 'https:' ? https : http;
        const req = protocol.request(options, (res) => {
            let data = '';
            res.on('data', (chunk) => data += chunk);
            res.on('end', () => {
                try {
                    const parsed = JSON.parse(data);
                    resolve({ status: res.statusCode, data: parsed });
                } catch (e) {
                    resolve({ status: res.statusCode, data: data });
                }
            });
        });

        req.on('error', reject);

        if (postData) {
            req.write(JSON.stringify(postData));
        }
        req.end();
    });
}

async function testRazorpayEndpoints() {
    console.log('🚀 Testing Razorpay Integration...\n');

    // Test 1: Config endpoint
    try {
        console.log('1. Testing /payments/config...');
        const configResult = await makeRequest({
            hostname: 'localhost',
            port: 4002,
            path: '/payments/config',
            method: 'GET',
            headers: { 'Content-Type': 'application/json' }
        });

        if (configResult.status === 200) {
            console.log('✅ Config endpoint working');
            console.log('   Key present:', !!configResult.data.key);
        } else {
            console.log('❌ Config endpoint failed:', configResult.status);
        }
    } catch (error) {
        console.log('❌ Config endpoint error:', error.code || error.message);
    }

    // Test 2: Create Order endpoint
    try {
        console.log('\n2. Testing /payments/create-order...');
        const orderResult = await makeRequest({
            hostname: 'localhost',
            port: 4002,
            path: '/payments/create-order',
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': 'Bearer test-token' // You might need a real token
            }
        }, {
            amount: 50000,
            bookingId: 'test-booking-123',
            userId: 'test-user-id'
        });

        if (orderResult.status === 201 || orderResult.status === 200) {
            console.log('✅ Create order endpoint working');
            console.log('   Order ID:', orderResult.data.orderId || 'Generated');
        } else {
            console.log('❌ Create order failed:', orderResult.status);
            console.log('   Response:', orderResult.data);
        }
    } catch (error) {
        console.log('❌ Create order error:', error.code || error.message);
    }

    console.log('\n📋 Manual Testing Steps:');
    console.log('1. Open http://localhost:3003 in browser');
    console.log('2. Go to booking flow');
    console.log('3. Try to make a payment');
    console.log('4. Check browser console for errors');
    console.log('5. Check backend terminal for logs');
}

testRazorpayEndpoints();
