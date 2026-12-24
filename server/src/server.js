import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { env, validateBackendEnv } from './config/env.js';
import {
  connectDatabase,
  disconnectDatabase,
  isDatabaseReady,
} from './config/db.js';

const app = express();

const allowedOrigins = env.clientUrl
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

app.use(helmet());
app.use(
  cors({
    origin: allowedOrigins.length > 0 ? allowedOrigins : true,
    credentials: true,
  })
);
app.use(express.json({ limit: '2mb' }));

// Reject API traffic if database is not initialized
app.use('/api', (req, res, next) => {
  if (req.path === '/v1/health') return next();
  if (!isDatabaseReady()) {
    return res.status(503).json({
      success: false,
      message: 'Database is not ready. Please try again shortly.',
    });
  }
  return next();
});

app.get('/api/v1/health', (_req, res) => {
  res.json({
    success: true,
    service: 'v2-boutique-api',
    database: isDatabaseReady() ? 'connected' : 'disconnected',
    environment: env.nodeEnv,
  });
});

// Placeholder route guard until MongoDB schemas & controllers are added
app.use('/api/v1', (_req, res) => {
  res.status(501).json({
    success: false,
    message: 'API endpoint pending MongoDB schema implementation.',
  });
});

let serverInstance = null;

async function startServer() {
  try {
    validateBackendEnv();
    await connectDatabase();

    serverInstance = app.listen(env.port, () => {
      console.log(
        `[V2 BOUTIQUE API] Listening on port ${env.port} (${env.nodeEnv})`
      );
    });
  } catch (err) {
    console.error('[Startup Error]', err instanceof Error ? err.message : err);
    process.exit(1);
  }
}

async function shutdown(signal) {
  console.log(`[V2 BOUTIQUE API] Received ${signal}. Shutting down...`);
  if (serverInstance) {
    await new Promise((resolve) => serverInstance.close(resolve));
  }
  await disconnectDatabase();
  process.exit(0);
}

process.on('SIGINT', () => void shutdown('SIGINT'));
process.on('SIGTERM', () => void shutdown('SIGTERM'));

void startServer();
