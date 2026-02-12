/**
 * Unit tests for auth.js
 * Run with: node auth.test.js
 */

const assert = require('assert');
const { parseBasicAuth, validateCredentials, loadCredentials } = require('./auth');

function testParseBasicAuth() {
  console.log('Testing parseBasicAuth...');
  
  // Valid auth header
  const validHeader = 'Basic ' + Buffer.from('admin:password123').toString('base64');
  const parsed = parseBasicAuth(validHeader);
  assert.strictEqual(parsed.username, 'admin');
  assert.strictEqual(parsed.password, 'password123');
  
  // Missing header
  assert.strictEqual(parseBasicAuth(null), null);
  assert.strictEqual(parseBasicAuth(undefined), null);
  
  // Malformed header (not starting with 'Basic ')
  assert.strictEqual(parseBasicAuth('Bearer token'), null);
  
  // Invalid base64
  assert.strictEqual(parseBasicAuth('Basic !!!invalid'), null);
  
  console.log('✓ parseBasicAuth tests passed');
}

function testValidateCredentials() {
  console.log('Testing validateCredentials...');
  
  const validCreds = [
    { username: 'admin', password: 'secret' },
    { username: 'bot1', password: 'bot1pass' },
    { username: 'bot2', password: 'bot2pass' }
  ];
  
  // Valid credentials
  assert.strictEqual(validateCredentials('admin', 'secret', validCreds), true);
  assert.strictEqual(validateCredentials('bot1', 'bot1pass', validCreds), true);
  assert.strictEqual(validateCredentials('bot2', 'bot2pass', validCreds), true);
  
  // Invalid username
  assert.strictEqual(validateCredentials('invalid', 'secret', validCreds), false);
  
  // Invalid password
  assert.strictEqual(validateCredentials('admin', 'wrongpassword', validCreds), false);
  
  // Empty credentials
  assert.strictEqual(validateCredentials('admin', 'secret', []), false);
  
  console.log('✓ validateCredentials tests passed');
}

function testLoadCredentials() {
  console.log('Testing loadCredentials...');
  
  // Single credential pair
  process.env.BASIC_AUTH_USER = 'admin';
  process.env.BASIC_AUTH_PASS = 'secret';
  let creds = loadCredentials();
  assert.strictEqual(creds.length, 1);
  assert.strictEqual(creds[0].username, 'admin');
  assert.strictEqual(creds[0].password, 'secret');
  
  // Multiple credential pairs
  process.env.BASIC_AUTH_USER = 'admin,bot1,bot2';
  process.env.BASIC_AUTH_PASS = 'secret,bot1pass,bot2pass';
  creds = loadCredentials();
  assert.strictEqual(creds.length, 3);
  assert.strictEqual(creds[1].username, 'bot1');
  assert.strictEqual(creds[1].password, 'bot1pass');
  
  // Whitespace trimming
  process.env.BASIC_AUTH_USER = ' admin , bot1 ';
  process.env.BASIC_AUTH_PASS = ' secret , bot1pass ';
  creds = loadCredentials();
  assert.strictEqual(creds.length, 2);
  assert.strictEqual(creds[0].username, 'admin');
  assert.strictEqual(creds[0].password, 'secret');
  
  // Empty env vars
  process.env.BASIC_AUTH_USER = '';
  process.env.BASIC_AUTH_PASS = '';
  creds = loadCredentials();
  assert.strictEqual(creds.length, 0);
  
  console.log('✓ loadCredentials tests passed');
}

// Run all tests
try {
  testParseBasicAuth();
  testValidateCredentials();
  testLoadCredentials();
  console.log('\n✅ All unit tests passed!');
} catch (err) {
  console.error('\n❌ Test failed:', err.message);
  process.exit(1);
}
