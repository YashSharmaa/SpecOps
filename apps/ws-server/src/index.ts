import { WebSocketServer, WebSocket } from 'ws';
import http from 'http';
import { parse as parseUrl } from 'url';
import { config } from './config';
import { verifyClerkToken, checkDocumentAccess } from './auth';
import { supabase } from './persistence';
import { setupWSConnection } from './websocket-handler';
import { documentManager } from './document-manager';
import { presenceManager } from './presence';

// Create HTTP server for WebSocket
const server = http.createServer((req, res) => {
  // Health check endpoint
  if (req.url === '/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({
      status: 'ok',
      uptime: process.uptime(),
      timestamp: new Date().toISOString(),
    }));
    return;
  }

  // Stats endpoint (for monitoring)
  if (req.url === '/stats') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({
      documents: documentManager.getStats(),
      presence: presenceManager.getStats(),
      memory: {
        heapUsed: Math.round(process.memoryUsage().heapUsed / 1024 / 1024),
        heapTotal: Math.round(process.memoryUsage().heapTotal / 1024 / 1024),
        rss: Math.round(process.memoryUsage().rss / 1024 / 1024),
      },
    }));
    return;
  }

  res.writeHead(404);
  res.end('Not Found');
});

// Create WebSocket server
const wss = new WebSocketServer({ server });

wss.on('connection', async (ws: WebSocket, request: http.IncomingMessage) => {
  try {
    // Parse connection URL
    const parsedUrl = parseUrl(request.url || '', true);
    const documentId = parsedUrl.query.documentId as string;
    const token = parsedUrl.query.token as string;

    // Validate parameters
    if (!documentId || !token) {
      console.error('Missing documentId or token');
      ws.close(1008, 'Missing required parameters');
      return;
    }

    // Verify authentication
    const user = await verifyClerkToken(token);
    if (!user) {
      console.error('Authentication failed');
      ws.close(1008, 'Unauthorized');
      return;
    }

    // Check document access
    const hasAccess = await checkDocumentAccess(user.userId, documentId, supabase);
    if (!hasAccess) {
      console.error(`User ${user.userId} does not have access to document ${documentId}`);
      ws.close(1008, 'Forbidden');
      return;
    }

    console.log(`User ${user.userId} (${user.fullName || user.email}) connected to document ${documentId}`);

    // Setup Y.js WebSocket connection
    await setupWSConnection(
      ws,
      documentId,
      user.userId,
      user.fullName || user.email || 'Unknown User'
    );
  } catch (error) {
    console.error('Error handling WebSocket connection:', error);
    ws.close(1011, 'Internal server error');
  }
});

wss.on('error', (error) => {
  console.error('WebSocket server error:', error);
});

// Graceful shutdown
process.on('SIGINT', async () => {
  console.log('Shutting down gracefully...');

  // Persist all active documents
  await documentManager.persistAll();

  // Close all WebSocket connections
  wss.clients.forEach((client) => {
    client.close(1001, 'Server shutting down');
  });

  // Close WebSocket server
  wss.close(() => {
    console.log('WebSocket server closed');
    process.exit(0);
  });

  // Force exit after 30 seconds
  setTimeout(() => {
    console.error('Forced shutdown after timeout');
    process.exit(1);
  }, 30000);
});

process.on('SIGTERM', async () => {
  console.log('SIGTERM received, shutting down...');
  await documentManager.persistAll();
  process.exit(0);
});

// Handle uncaught errors
process.on('uncaughtException', (error) => {
  console.error('Uncaught exception:', error);
  // Don't exit, but log the error
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('Unhandled rejection at:', promise, 'reason:', reason);
  // Don't exit, but log the error
});

// Start server
server.listen(config.port, () => {
  console.log(`
╔════════════════════════════════════════════════════════╗
║   SpecOrchestrator WebSocket Server                   ║
╚════════════════════════════════════════════════════════╝

🚀 Server running on port ${config.port}
🌍 Environment: ${config.nodeEnv}
🔗 WebSocket URL: ws://localhost:${config.port}
📊 Stats: http://localhost:${config.port}/stats
💚 Health: http://localhost:${config.port}/health

Ready for real-time collaboration!
`);
});
