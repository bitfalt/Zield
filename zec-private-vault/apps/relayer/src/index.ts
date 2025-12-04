/**
 * Zield Relayer Service
 *
 * Orchestrates cross-chain operations between Zcash, Aztec, and Ztarknet
 */

import express from 'express';
import cors from 'cors';
import { WebSocketServer, WebSocket } from 'ws';
import { createServer } from 'http';
import 'dotenv/config';

// Routes
import depositRoutes from './routes/deposit.js';
import bridgeRoutes from './routes/bridge.js';
import withdrawRoutes from './routes/withdraw.js';
import vaultRoutes from './routes/vault.js';
import infoRoutes from './routes/info.js';

// Listeners
import { startZcashListener } from './listeners/zcash.js';
import { startAztecListener } from './listeners/aztec.js';
import { startZtarknetListener } from './listeners/ztarknet.js';

// Services
import { getZcashService } from './services/zcash.js';
import { getAztecService } from './services/aztec.js';
import { getZtarknetService } from './services/ztarknet.js';

const PORT = parseInt(process.env.PORT || '3001');
const app = express();
const server = createServer(app);

// WebSocket server for real-time updates
const wss = new WebSocketServer({ server });
const clients = new Set<WebSocket>();

// Track subscriptions per client
const clientSubscriptions = new Map<WebSocket, {
  deposits: Set<string>;
  bridges: Set<string>;
  withdrawals: Set<string>;
}>();

// Middleware
app.use(cors({
  origin: process.env.CORS_ORIGIN || 'http://localhost:3000',
  credentials: true,
}));
app.use(express.json());

// Request logging
app.use((req, res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.path}`);
  next();
});

// Routes
app.use('/api/deposit', depositRoutes);
app.use('/api/bridge', bridgeRoutes);
app.use('/api/withdraw', withdrawRoutes);
app.use('/api/vault', vaultRoutes);
app.use('/api', infoRoutes);

// Root endpoint
app.get('/', (req, res) => {
  res.json({
    name: 'Zield Relayer',
    version: '0.1.0',
    status: 'running',
    endpoints: {
      health: '/api/health',
      deposit: '/api/deposit',
      bridge: '/api/bridge',
      withdraw: '/api/withdraw',
      vault: '/api/vault',
      positions: '/api/positions',
      transactions: '/api/transactions',
    },
  });
});

// WebSocket handling
wss.on('connection', (ws) => {
  console.log('[WS] Client connected');
  clients.add(ws);
  clientSubscriptions.set(ws, {
    deposits: new Set(),
    bridges: new Set(),
    withdrawals: new Set(),
  });

  ws.on('message', (message) => {
    try {
      const data = JSON.parse(message.toString());
      handleWSMessage(ws, data);
    } catch (error) {
      console.error('[WS] Message parse error:', error);
    }
  });

  ws.on('close', () => {
    console.log('[WS] Client disconnected');
    clients.delete(ws);
    clientSubscriptions.delete(ws);
  });

  ws.on('error', (error) => {
    console.error('[WS] Error:', error);
    clients.delete(ws);
    clientSubscriptions.delete(ws);
  });
});

/**
 * Handle incoming WebSocket messages
 */
function handleWSMessage(ws: WebSocket, data: { type: string; payload: unknown }) {
  if (data.type === 'subscribe') {
    const payload = data.payload as {
      deposits?: string[];
      bridges?: string[];
      withdrawals?: string[];
    };

    const subs = clientSubscriptions.get(ws);
    if (subs) {
      if (payload.deposits) {
        payload.deposits.forEach((id) => subs.deposits.add(id));
      }
      if (payload.bridges) {
        payload.bridges.forEach((id) => subs.bridges.add(id));
      }
      if (payload.withdrawals) {
        payload.withdrawals.forEach((id) => subs.withdrawals.add(id));
      }
    }

    ws.send(JSON.stringify({ type: 'subscribed', payload: data.payload }));
  }
}

/**
 * Broadcast update to relevant clients
 */
export function broadcastUpdate(
  type: 'deposit:update' | 'bridge:update' | 'withdraw:update',
  id: string,
  status: string,
  extraData: Record<string, unknown> = {}
) {
  const message = JSON.stringify({
    type,
    payload: {
      ...(type === 'deposit:update' && { depositId: id }),
      ...(type === 'bridge:update' && { bridgeId: id }),
      ...(type === 'withdraw:update' && { withdrawId: id }),
      status,
      ...extraData,
    },
  });

  clients.forEach((client) => {
    if (client.readyState !== WebSocket.OPEN) return;

    const subs = clientSubscriptions.get(client);
    if (!subs) {
      // No subscriptions - send all updates
      client.send(message);
      return;
    }

    // Check if client is subscribed to this update
    const shouldSend =
      (type === 'deposit:update' && (subs.deposits.size === 0 || subs.deposits.has(id))) ||
      (type === 'bridge:update' && (subs.bridges.size === 0 || subs.bridges.has(id))) ||
      (type === 'withdraw:update' && (subs.withdrawals.size === 0 || subs.withdrawals.has(id)));

    if (shouldSend) {
      client.send(message);
    }
  });
}

/**
 * Initialize services and start listeners
 */
async function initializeServices(): Promise<void> {
  console.log('\n=== Initializing Services ===\n');

  try {
    // Initialize all services
    const zcashService = getZcashService();
    const aztecService = getAztecService();
    const ztarknetService = getZtarknetService();

    await Promise.all([
      zcashService.initialize(),
      aztecService.initialize(),
      ztarknetService.initialize(),
    ]);

    console.log('[SERVICES] All services initialized');
    console.log('[SERVICES] Zcash mode:', zcashService.isRealMode() ? 'REAL' : 'SIMULATION');
    console.log('[SERVICES] Aztec ready:', aztecService.isReady());
    console.log('[SERVICES] Ztarknet write ready:', ztarknetService.isWriteReady());
  } catch (error) {
    console.error('[SERVICES] Initialization error:', error);
  }
}

/**
 * Start blockchain listeners
 */
async function startListeners(): Promise<void> {
  console.log('\n=== Starting Listeners ===\n');

  try {
    await Promise.all([
      startZcashListener(),
      startAztecListener(),
      startZtarknetListener(),
    ]);
    console.log('[LISTENERS] All listeners started');
  } catch (error) {
    console.error('[LISTENERS] Start error:', error);
  }
}

/**
 * Main startup
 */
async function main(): Promise<void> {
  console.log(`
  ╔════════════════════════════════════╗
  ║                                    ║
  ║      Zield Relayer Service         ║
  ║                                    ║
  ║   Privacy-preserving yield vault   ║
  ║   for Zcash holders                ║
  ║                                    ║
  ╚════════════════════════════════════╝
  `);

  // Initialize services
  await initializeServices();

  // Start blockchain listeners
  await startListeners();

  // Start HTTP + WebSocket server
  server.listen(PORT, () => {
    console.log(`\n[SERVER] Listening on port ${PORT}`);
    console.log(`[SERVER] HTTP: http://localhost:${PORT}`);
    console.log(`[SERVER] WebSocket: ws://localhost:${PORT}`);
    console.log(`\n=== Ready ===\n`);
  });
}

// Handle graceful shutdown
process.on('SIGINT', () => {
  console.log('\n[SERVER] Shutting down...');
  server.close(() => {
    console.log('[SERVER] Closed');
    process.exit(0);
  });
});

process.on('SIGTERM', () => {
  console.log('\n[SERVER] Shutting down...');
  server.close(() => {
    console.log('[SERVER] Closed');
    process.exit(0);
  });
});

// Start
main().catch(console.error);
