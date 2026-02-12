/**
 * Basic Auth middleware for WebSocket upgrade requests
 * 
 * Validates Authorization header against configured credentials.
 * Supports multiple credential pairs (comma-separated in env vars).
 * Logs failed attempts for security monitoring.
 */

function parseBasicAuth(authHeader) {
  if (!authHeader || !authHeader.startsWith('Basic ')) {
    return null;
  }
  
  try {
    const base64Credentials = authHeader.slice(6);
    const credentials = Buffer.from(base64Credentials, 'base64').toString('utf8');
    
    // Validate that the decoded string looks reasonable (should contain a colon)
    if (!credentials.includes(':')) {
      return null;
    }
    
    const [username, password] = credentials.split(':', 2);
    
    // Validate that we got both username and password
    if (!username || password === undefined) {
      return null;
    }
    
    return { username, password };
  } catch (err) {
    return null;
  }
}

function loadCredentials() {
  const users = (process.env.BASIC_AUTH_USER || '').split(',').map(u => u.trim()).filter(Boolean);
  const passwords = (process.env.BASIC_AUTH_PASS || '').split(',').map(p => p.trim()).filter(Boolean);
  
  if (users.length !== passwords.length) {
    console.warn('[AUTH] Mismatch between BASIC_AUTH_USER and BASIC_AUTH_PASS counts');
  }
  
  const credentials = [];
  for (let i = 0; i < Math.min(users.length, passwords.length); i++) {
    credentials.push({ username: users[i], password: passwords[i] });
  }
  
  return credentials;
}

function validateCredentials(username, password, validCredentials) {
  return validCredentials.some(
    cred => cred.username === username && cred.password === password
  );
}

/**
 * Middleware factory for WebSocket upgrade authentication
 * @param {Array} validCredentials - Array of {username, password} objects
 * @returns {Function} Middleware function
 */
function createAuthMiddleware(validCredentials = null) {
  const credentials = validCredentials || loadCredentials();
  
  if (credentials.length === 0) {
    console.warn('[AUTH] No valid credentials configured. All WebSocket connections will be rejected.');
  } else {
    console.log(`[AUTH] Loaded ${credentials.length} credential pair(s)`);
  }
  
  return function authMiddleware(request, socket, head) {
    const authHeader = request.headers['authorization'];
    const clientIp = request.socket.remoteAddress;
    
    const parsedAuth = parseBasicAuth(authHeader);
    
    if (!parsedAuth) {
      console.warn(`[AUTH] Failed attempt from ${clientIp}: Missing or malformed Authorization header`);
      socket.write('HTTP/1.1 401 Unauthorized\r\n');
      socket.write('WWW-Authenticate: Basic realm="AgentChat"\r\n');
      socket.write('Content-Type: text/plain\r\n');
      socket.write('\r\n');
      socket.write('Unauthorized: Basic authentication required\n');
      socket.destroy();
      return false;
    }
    
    const isValid = validateCredentials(parsedAuth.username, parsedAuth.password, credentials);
    
    if (!isValid) {
      console.warn(`[AUTH] Failed attempt from ${clientIp}: Invalid credentials (user: ${parsedAuth.username})`);
      socket.write('HTTP/1.1 401 Unauthorized\r\n');
      socket.write('WWW-Authenticate: Basic realm="AgentChat"\r\n');
      socket.write('Content-Type: text/plain\r\n');
      socket.write('\r\n');
      socket.write('Unauthorized: Invalid credentials\n');
      socket.destroy();
      return false;
    }
    
    console.log(`[AUTH] Authenticated connection from ${clientIp} (user: ${parsedAuth.username})`);
    return true;
  };
}

module.exports = {
  createAuthMiddleware,
  parseBasicAuth,
  validateCredentials,
  loadCredentials
};
