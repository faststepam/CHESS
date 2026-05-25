import cors from 'cors';
import express from 'express';
import routes from './routes/index.js';
import { env } from './config/env.js';
import { errorHandler } from './middleware/errorHandler.js';

function isLocalDevelopmentOrigin(origin) {
  try {
    const { hostname } = new URL(origin);
    return hostname === 'localhost' || hostname === '127.0.0.1';
  } catch {
    return false;
  }
}

function resolveCorsOrigin(origin, callback) {
  if (!origin || env.clientUrls.includes(origin) || isLocalDevelopmentOrigin(origin)) {
    callback(null, true);
    return;
  }

  callback(new Error(`Origin ${origin} is not allowed by CORS`));
}

export function createApp() {
  const app = express();

  app.use(
    cors({
      origin: resolveCorsOrigin,
      credentials: true
    })
  );
  app.use(express.json());

  app.use('/api', routes);
  app.use(errorHandler);

  return app;
}