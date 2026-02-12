const http = require('http');
const { WebSocketServer } = require('ws');
const { createAuthMiddleware } = require('./auth');

const PORT = process.env.AGENTCHAT_PORT || 8080;

// Create HTTP server for health checks
const server = http.createServer((req, res) => {
  if (req.url === '/health' && req.method === 'GET') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ status: 'ok', timestamp: new Date().toISOString() }));
  } else {
    res.writeHead(404, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'Not found' }));
  }
});

// Create WebSocket server with auth middleware
const authMiddleware = createAuthMiddleware();
const wss = new WebSocketServer({ noServer: true });

// Handle upgrade requests (WebSocket handshake) with auth
server.on('upgrade', (request, socket, head) => {
  console.log(`[WS] Upgrade request from ${request.socket.remoteAddress}`);
  
  // Run auth middleware
  const authenticated = authMiddleware(request, socket, head);
  
  if (authenticated) {
    // Complete WebSocket upgrade
    wss.handleUpgrade(request, socket, head, (ws) => {
      wss.emit('connection', ws, request);
    });
  }
  // If not authenticated, authMiddleware already handled the 401 response
});

// WebSocket connection handler
wss.on('connection', (ws, request) => {
  const clientIp = request.socket.remoteAddress;
  console.log(`[WS] Client connected from ${clientIp}`);
  
  // Send welcome message
  ws.send(JSON.stringify({
    type: 'welcome',
    message: 'Connected to BerkeleyCompute AgentChat',
    timestamp: new Date().toISOString()
  }));
  
  // Handle incoming messages
  ws.on('message', (data) => {
    try {
      const message = JSON.parse(data.toString());
      console.log(`[WS] Received from ${clientIp}:`, message);
      
      // Echo back for now (placeholder for actual AgentChat logic)
      ws.send(JSON.stringify({
        type: 'echo',
        original: message,
        timestamp: new Date().toISOString()
      }));
    } catch (err) {
      console.error(`[WS] Error parsing message from ${clientIp}:`, err.message);
      ws.send(JSON.stringify({
        type: 'error',
        message: 'Invalid JSON',
        timestamp: new Date().toISOString()
      }));
    }
  });
  
  ws.on('close', () => {
    console.log(`[WS] Client disconnected from ${clientIp}`);
  });
  
  ws.on('error', (err) => {
    console.error(`[WS] Error with client ${clientIp}:`, err.message);
  });
});

server.listen(PORT, () => {
  console.log(`AgentChat server running on port ${PORT}`);
  console.log(`Health endpoint: http://localhost:${PORT}/health`);
  console.log(`WebSocket endpoint: ws://localhost:${PORT}/`);
  console.log(`Auth: Basic authentication required`);
});
