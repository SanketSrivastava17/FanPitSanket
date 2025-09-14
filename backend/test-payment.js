// Test Razorpay payment order creation
const fetch = require('node-fetch');

async function testPaymentOrder() {
    try {
        // First, let's test if the backend is running
        const configResponse = await fetch('http://localhost:4009/payments/config');
        const config = await configResponse.json();
        console.log('✅ Backend is responding');
        console.log('Razorpay Config:', config);

        // Test payload for payment order
        const testPayload = {
            amount: 100, // ₹100
            spaceId: '650b9c123456789012345678', // dummy space ID
            bookingDates: ['2024-09-15', '2024-09-16'],
            notes: {
                spaceName: 'Test Space',
                bookingCount: 2
            }
        };

        console.log('\n🔄 Testing payment order creation...');
        console.log('Payload:', JSON.stringify(testPayload, null, 2));

        // This will fail without a valid JWT token, but we can see the error
        const orderResponse = await fetch('http://localhost:4009/payments/create-order', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': 'Bearer invalid_token_for_test'
            },
            body: JSON.stringify(testPayload)
        });

        const responseText = await orderResponse.text();
        console.log('Response Status:', orderResponse.status);
        console.log('Response:', responseText);

    } catch (error) {
        console.error('❌ Test failed:', error.message);
    }
}

testPaymentOrder();