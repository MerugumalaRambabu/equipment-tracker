import { createServer } from 'node:http';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { Server } from 'socket.io';
import { openDatabase } from './db.js';
import { createAuth } from './auth.js';
import { equipmentRepo } from './equipment.repo.js';
import { equipmentRoutes } from './equipment.routes.js';

export function createApp(config) {
  const db = openDatabase(config);
  const app = express();
  const server = createServer(app);
  const io = new Server(server);
  const auth = createAuth(db, config.jwtSecret);

  io.use(auth.socketAuth);
  app.use(express.json({ limit: '10kb' }));
  app.use('/api/auth', auth.router);
  app.use('/api/equipment', auth.requireAuth, equipmentRoutes(equipmentRepo(db), io));
  app.use('/api', (req, res) => res.status(404).json({ error: 'Not found.' }));

  // In production the built React app is served from the same origin.
  const clientDir = fileURLToPath(new URL('../../client/dist', import.meta.url));
  if (existsSync(clientDir)) app.use(express.static(clientDir));

  app.use((err, req, res, next) => {
    const status = err.status ?? 500;
    if (status === 500) console.error(err);
    res.status(status).json({ error: status === 500 ? 'Server error.' : 'Invalid request.' });
  });

  return { server, io, db };
}
