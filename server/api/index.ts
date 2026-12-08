import type { IncomingMessage, ServerResponse } from 'http';
import { connectDatabase } from '../src/config/db.js';
import { createApp } from '../src/app.js';

const app = createApp();

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  await connectDatabase();
  return app(req as Parameters<typeof app>[0], res as Parameters<typeof app>[1]);
}

