import { MongoMemoryServer } from 'mongodb-memory-server';
import { connectDatabase, disconnectDatabase } from './config/db.js';
import { createApp } from './app.js';
import { seedDatabase } from './seedData.js';
import { env } from './config/env.js';

async function startE2EServer() {
  const mongo = await MongoMemoryServer.create();
  const uri = mongo.getUri();
  await connectDatabase(uri);
  await seedDatabase();

  const app = createApp();
  const server = app.listen(env.PORT, () => {
    console.log(`E2E Server listening on http://localhost:${env.PORT}`);
  });

  const shutdown = async () => {
    server.close();
    await disconnectDatabase();
    await mongo.stop();
    process.exit(0);
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

startE2EServer().catch((err) => {
  console.error('E2E server failed:', err);
  process.exit(1);
});

