// Razorpay Integration Test Script
const axios = require('axios');

const BASE_URL = 'http://localhost:4002';

// Test functions
async function testRazorpayConfig() {
    try {
        console.log('🔧 Testing Razorpay Config...');
        const response = await axios.get(`${BASE_URL}/payments/config`);
        console.log('✅ Config Success:', response.data);
        return response.data;
    } catch (error) {
        console.error('❌ Config Failed:', error.response?.data || error.message);
        return null;
    }
}

async function testCreateOrder() {
    try {
        console.log('\n💰 Testing Create Order...');
        const orderData = {
            amount: 50000, // ₹500 in paise
            bookingId: 'test-booking-' + Date.now(),
            userId: 'test-user-id'
        };

        const response = await axios.post(`${BASE_URL}/payments/create-order`, orderData);
        console.log('✅ Order Created:', response.data);
        return response.data;
    } catch (error) {
        console.error('❌ Order Creation Failed:', error.response?.data || error.message);
        return null;
    }
}

async function testPaymentVerification() {
    try {
        console.log('\n🔐 Testing Payment Verification...');
        // This would normally come from Razorpay callback
        const verificationData = {
            razorpay_order_id: 'order_test_123',
            razorpay_payment_id: 'pay_test_123',
            razorpay_signature: 'test_signature',
            bookingId: 'test-booking-123'
        };

        const response = await axios.post(`${BASE_URL}/payments/verify-payment`, verificationData);
        console.log('✅ Verification Success:', response.data);
        return response.data;
    } catch (error) {
        console.error('❌ Verification Failed:', error.response?.data || error.message);
        return null;
    }
}

// Main test runner
async function runTests() {
    console.log('🚀 Starting Razorpay Integration Tests\n');

    // Test 1: Config
    const config = await testRazorpayConfig();
    if (!config) {
        console.log('❌ Cannot proceed without config');
        return;
    }

    // Test 2: Create Order
    const order = await testCreateOrder();
    if (!order) {
        console.log('❌ Cannot proceed without order creation');
        return;
    }

    // Test 3: Payment Verification (will fail with test data, but should show endpoint works)
    await testPaymentVerification();

    console.log('\n✅ All tests completed!');
    console.log('\n📋 Next Steps:');
    console.log('1. Test with real Razorpay credentials');
    console.log('2. Test full frontend payment flow');
    console.log('3. Test with actual booking data');
}

// Run the tests
runTests().catch(console.error);
