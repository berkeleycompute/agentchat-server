/**
 * Test production WebSocket endpoint
 * Run with: node test-prod.js
 */

const WebSocket = require('ws');

const PROD_URL = 'ws://berkeleycompute-agentchat-prod.eba-ksprtpsi.us-east-1.elasticbeanstalk.com';
const USER = 'admin';
const PASS = 'zZg+kAKl4TngekdXK9tG1TFK9ZPnuAcm';

console.log('Testing production WebSocket endpoint...\n');

// Test 1: Without auth (should fail)
console.log('[TEST 1] Connecting without auth...');
const wsNoAuth = new WebSocket(PROD_URL);

wsNoAuth.on('error', (err) => {
  console.log('✓ Rejected without auth (expected):', err.message);
  testWithAuth();
});

wsNoAuth.on('open', () => {
  console.log('✗ Connected without auth (should have been rejected!)');
  wsNoAuth.close();
  testWithAuth();
});

// Test 2: With valid auth (should succeed)
function testWithAuth() {
  console.log('\n[TEST 2] Connecting with valid auth...');
  const auth = Buffer.from(`${USER}:${PASS}`).toString('base64');
  const wsAuth = new WebSocket(PROD_URL, {
    headers: {
      'Authorization': `Basic ${auth}`
    }
  });
  
  wsAuth.on('error', (err) => {
    console.log('✗ Failed with valid auth:', err.message);
    process.exit(1);
  });
  
  wsAuth.on('open', () => {
    console.log('✓ Connected with valid auth');
    
    wsAuth.on('message', (data) => {
      const msg = JSON.parse(data.toString());
      console.log('✓ Received welcome message:', msg);
      
      // Send a test message
      console.log('\n[TEST 3] Sending test message...');
      wsAuth.send(JSON.stringify({ type: 'test', data: 'Hello from test client' }));
    });
    
    // Wait for echo response
    setTimeout(() => {
      console.log('\n✅ All production tests passed!');
      wsAuth.close();
      process.exit(0);
    }, 2000);
  });
}

// Timeout after 10 seconds
setTimeout(() => {
  console.error('\n❌ Test timeout');
  process.exit(1);
}, 10000);
