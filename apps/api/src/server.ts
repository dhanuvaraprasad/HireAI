import { app } from './app.js';
import { connectDatabase } from './config/database.js';
import { env } from './config/env.js';

async function start(): Promise<void> {
  await connectDatabase(env.MONGODB_URI);
  const server = app.listen(env.API_PORT, () => {
    console.info(`HireAI API listening on http://localhost:${env.API_PORT}`);
  });

  const shutdown = (signal: string): void => {
    console.info(`${signal} received; shutting down`);
    server.close(() => process.exit(0));
  };
  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

start().catch((error: unknown) => {
  console.error('Failed to start HireAI API', error);
  process.exit(1);
});
