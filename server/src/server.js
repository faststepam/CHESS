import { createApp } from './app.js';
import { initializeDatabase } from './config/db.js';
import { env } from './config/env.js';
import { createServer } from 'http';
import { createGameGateway } from './realtime/gameGateway.js';

async function startServer() {
  await initializeDatabase();

  const app = createApp();
  const server = createServer(app);
  createGameGateway(server);

  server.listen(env.port, () => {
    console.log(`Server listening on port ${env.port}`);
  });
}

startServer().catch((error) => {
  console.error('Failed to start server', error);
  process.exit(1);
});