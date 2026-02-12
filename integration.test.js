/**
 * Integration test for WebSocket Basic Auth
 * Tests the full server with auth middleware
 * Run with: node integration.test.js
 */

const WebSocket = require('ws');
const http = require('http');
const { spawn } = require('child_process');

const TEST_PORT = 9999;
const TEST_USER = 'testuser';
const TEST_PASS = 'testpass123';
const INVALID_USER = 'invalid';
const INVALID_PASS = 'wrong';

let serverProcess;

function startTestServer() {
  return new Promise((resolve, reject) => {
    console.log('Starting test server...');
    
    // Use the WebSocket-enabled server
    serverProcess = spawn('node', ['server-ws.js'], {
      env: {
        ...process.env,
        AGENTCHAT_PORT: TEST_PORT,
        BASIC_AUTH_USER: TEST_USER,
        BASIC_AUTH_PASS: TEST_PASS
      },
      stdio: ['ignore', 'pipe', 'pipe']
    });
    
    serverProcess.stdout.on('data', (data) => {
      console.log(`[SERVER] ${data.toString().trim()}`);
      if (data.toString().includes('AgentChat server running')) {
        resolve();
      }
    });
    
    serverProcess.stderr.on('data', (data) => {
      console.error(`[SERVER ERROR] ${data.toString().trim()}`);
    });
    
    serverProcess.on('error', reject);
    
    // Timeout after 5 seconds
    setTimeout(() => reject(new Error('Server startup timeout')), 5000);
  });
}

function stopTestServer() {
  if (serverProcess) {
    console.log('Stopping test server...');
    serverProcess.kill();
  }
}

function connectWithAuth(username, password) {
  return new Promise((resolve, reject) => {
    const auth = Buffer.from(`${username}:${password}`).toString('base64');
    const ws = new WebSocket(`ws://localhost:${TEST_PORT}`, {
      headers: {
        'Authorization': `Basic ${auth}`
      }
    });
    
    ws.on('open', () => resolve(ws));
    ws.on('error', reject);
    
    // Timeout after 2 seconds
    setTimeout(() => reject(new Error('Connection timeout')), 2000);
  });
}

function connectWithoutAuth() {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(`ws://localhost:${TEST_PORT}`);
    
    ws.on('open', () => resolve(ws));
    ws.on('error', reject);
    
    // Timeout after 2 seconds
    setTimeout(() => reject(new Error('Connection timeout')), 2000);
  });
}

async function testValidAuth() {
  console.log('\n[TEST] Valid credentials should connect...');
  try {
    const ws = await connectWithAuth(TEST_USER, TEST_PASS);
    
    // Wait for welcome message
    await new Promise((resolve, reject) => {
      ws.on('message', (data) => {
        const msg = JSON.parse(data.toString());
        console.log('  Received:', msg);
        if (msg.type === 'welcome') {
          console.log('  ✓ Valid auth accepted');
          ws.close();
          resolve();
        }
      });
      setTimeout(() => reject(new Error('No welcome message received')), 2000);
    });
    
    return true;
  } catch (err) {
    console.error('  ✗ Test failed:', err.message);
    return false;
  }
}

async function testInvalidAuth() {
  console.log('\n[TEST] Invalid credentials should be rejected...');
  try {
    await connectWithAuth(INVALID_USER, INVALID_PASS);
    console.error('  ✗ Invalid auth was accepted (should have been rejected)');
    return false;
  } catch (err) {
    if (err.message.includes('401') || err.message.includes('Unauthorized') || err.message.includes('socket hang up')) {
      console.log('  ✓ Invalid auth rejected');
      return true;
    }
    console.error('  ✗ Unexpected error:', err.message);
    return false;
  }
}

async function testMissingAuth() {
  console.log('\n[TEST] Missing auth header should be rejected...');
  try {
    await connectWithoutAuth();
    console.error('  ✗ Missing auth was accepted (should have been rejected)');
    return false;
  } catch (err) {
    if (err.message.includes('401') || err.message.includes('Unauthorized') || err.message.includes('socket hang up')) {
      console.log('  ✓ Missing auth rejected');
      return true;
    }
    console.error('  ✗ Unexpected error:', err.message);
    return false;
  }
}

async function runTests() {
  try {
    await startTestServer();
    
    // Give server a moment to fully initialize
    await new Promise(resolve => setTimeout(resolve, 500));
    
    const results = [];
    results.push(await testValidAuth());
    results.push(await testInvalidAuth());
    results.push(await testMissingAuth());
    
    stopTestServer();
    
    const allPassed = results.every(r => r === true);
    
    if (allPassed) {
      console.log('\n✅ All integration tests passed!');
      process.exit(0);
    } else {
      console.log('\n❌ Some integration tests failed');
      process.exit(1);
    }
  } catch (err) {
    console.error('\n❌ Test suite failed:', err.message);
    stopTestServer();
    process.exit(1);
  }
}

// Run tests
runTests();
