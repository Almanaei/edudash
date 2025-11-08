/**
 * Payment API Test Script
 * Tests all payment-related API endpoints to ensure functionality
 */

import http from 'http'
import { URL } from 'url'

interface APITestResult {
  endpoint: string;
  method: string;
  status: number;
  success: boolean;
  data?: any;
  error?: string;
}

async function testAPI(endpoint: string, options: { method?: string, body?: string } = {}): Promise<APITestResult> {
  return new Promise((resolve) => {
    const url = new URL(`http://localhost:3000${endpoint}`)
    const method = options.method || 'GET'
    
    const req = http.request({
      hostname: url.hostname,
      port: url.port || 3000,
      path: url.pathname + url.search,
      method: method,
      headers: {
        'Content-Type': 'application/json',
      }
    }, (res) => {
      let data = ''
      
      res.on('data', (chunk) => {
        data += chunk
      })
      
      res.on('end', () => {
        try {
          const parsedData = JSON.parse(data)
          resolve({
            endpoint,
            method,
            status: res.statusCode || 0,
            success: (res.statusCode || 0) >= 200 && (res.statusCode || 0) < 300,
            data: (res.statusCode || 0) >= 200 && (res.statusCode || 0) < 300 ? parsedData : undefined,
            error: (res.statusCode || 0) >= 400 ? parsedData.error || `HTTP ${res.statusCode}` : undefined,
          })
        } catch (parseError) {
          resolve({
            endpoint,
            method,
            status: res.statusCode || 0,
            success: false,
            error: 'Invalid JSON response',
          })
        }
      })
    })
    
    req.on('error', (error) => {
      resolve({
        endpoint,
        method,
        status: 0,
        success: false,
        error: error.message,
      })
    })
    
    if (options.body && method !== 'GET') {
      req.write(options.body)
    }
    
    req.end()
  })
}

async function runPaymentTests() {
  console.log('🧪 Starting Payment API Tests...\n');

  const tests: APITestResult[] = [];

  // Test 1: Get all payments
  console.log('1️⃣ Testing GET /api/payments');
  const allPayments = await testAPI('/api/payments');
  tests.push(allPayments);
  
  if (allPayments.success) {
    console.log(`   ✅ SUCCESS: Found ${allPayments.data.payments?.length || 0} payments`);
    console.log(`   📊 Pagination: Page ${allPayments.data.pagination?.currentPage} of ${allPayments.data.pagination?.totalPages}`);
  } else {
    console.log(`   ❌ FAILED: ${allPayments.error}`);
  }

  // Test 2: Get payments with filters
  console.log('\n2️⃣ Testing GET /api/payments with status filter');
  const pendingPayments = await testAPI('/api/payments?status=PENDING&limit=5');
  tests.push(pendingPayments);
  
  if (pendingPayments.success) {
    console.log(`   ✅ SUCCESS: Found ${pendingPayments.data.payments?.length || 0} pending payments`);
  } else {
    console.log(`   ❌ FAILED: ${pendingPayments.error}`);
  }

  // Test 3: Get payments with search
  console.log('\n3️⃣ Testing GET /api/payments with search');
  const searchPayments = await testAPI('/api/payments?search=Ahmad&limit=5');
  tests.push(searchPayments);
  
  if (searchPayments.success) {
    console.log(`   ✅ SUCCESS: Search returned ${searchPayments.data.payments?.length || 0} results`);
  } else {
    console.log(`   ❌ FAILED: ${searchPayments.error}`);
  }

  // Test 4: Get specific payment
  if (allPayments.success && allPayments.data.payments?.length > 0) {
    const paymentId = allPayments.data.payments[0].id;
    console.log(`\n4️⃣ Testing GET /api/payments/${paymentId}`);
    const specificPayment = await testAPI(`/api/payments/${paymentId}`);
    tests.push(specificPayment);
    
    if (specificPayment.success) {
      console.log(`   ✅ SUCCESS: Retrieved payment with amount ${specificPayment.data.amount}`);
    } else {
      console.log(`   ❌ FAILED: ${specificPayment.error}`);
    }
  }

  // Test 5: Create new payment
  console.log('\n5️⃣ Testing POST /api/payments');
  const createPayment = await testAPI('/api/payments', {
    method: 'POST',
    body: JSON.stringify({
      studentId: 'cmfivz9ef0007v11k0kx8qlrj', // Sarah Johnson's ID from our seed data
      amount: 250,
      method: 'CREDIT_CARD',
      description: 'Test payment from API test script',
    }),
  });
  tests.push(createPayment);
  
  if (createPayment.success) {
    console.log(`   ✅ SUCCESS: Created payment with ID ${createPayment.data.id}`);
    
    // Test 6: Update the created payment
    console.log('\n6️⃣ Testing PUT /api/payments/{id}');
    const updatePayment = await testAPI(`/api/payments/${createPayment.data.id}`, {
      method: 'PUT',
      body: JSON.stringify({
        status: 'COMPLETED',
        description: 'Updated test payment',
      }),
    });
    tests.push(updatePayment);
    
    if (updatePayment.success) {
      console.log(`   ✅ SUCCESS: Updated payment status to ${updatePayment.data.status}`);
    } else {
      console.log(`   ❌ FAILED: ${updatePayment.error}`);
    }

    // Test 7: Delete the created payment
    console.log('\n7️⃣ Testing DELETE /api/payments/{id}');
    const deletePayment = await testAPI(`/api/payments/${createPayment.data.id}`, {
      method: 'DELETE',
    });
    tests.push(deletePayment);
    
    if (deletePayment.success) {
      console.log(`   ✅ SUCCESS: Deleted payment`);
    } else {
      console.log(`   ❌ FAILED: ${deletePayment.error}`);
    }
  } else {
    console.log(`   ❌ FAILED: ${createPayment.error}`);
  }

  // Test 8: Get students for payment form
  console.log('\n8️⃣ Testing GET /api/students/for-payments (for payment form)');
  const students = await testAPI('/api/students/for-payments?include=enrollments');
  tests.push(students);
  
  if (students.success) {
    console.log(`   ✅ SUCCESS: Found ${students.data?.length || 0} students`);
  } else {
    console.log(`   ❌ FAILED: ${students.error}`);
  }

  // Summary
  console.log('\n📋 TEST SUMMARY');
  console.log('================');
  
  const successCount = tests.filter(t => t.success).length;
  const totalCount = tests.length;
  
  console.log(`✅ Successful: ${successCount}/${totalCount}`);
  console.log(`❌ Failed: ${totalCount - successCount}/${totalCount}`);
  
  if (successCount === totalCount) {
    console.log('\n🎉 ALL TESTS PASSED! Payment API is fully functional.');
  } else {
    console.log('\n⚠️  Some tests failed. Check the details above.');
    
    // Show failed tests
    const failedTests = tests.filter(t => !t.success);
    if (failedTests.length > 0) {
      console.log('\n❌ FAILED TESTS:');
      failedTests.forEach(test => {
        console.log(`   - ${test.method} ${test.endpoint}: ${test.error}`);
      });
    }
  }

  console.log('\n🔍 Individual test results:');
  tests.forEach((test, index) => {
    const status = test.success ? '✅' : '❌';
    console.log(`   ${index + 1}. ${status} ${test.method} ${test.endpoint} (${test.status})`);
  });
}

// Run the tests
runPaymentTests().catch(console.error);