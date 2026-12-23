import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { io as connect } from 'socket.io-client';
import { createApp } from '../src/app.js';

let app, base, token, socket;

const call = (path, { method = 'GET', body, auth = token } = {}) =>
  fetch(base + path, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(auth && { Authorization: `Bearer ${auth}` }),
    },
    body: body && JSON.stringify(body),
  });

before(async () => {
  app = createApp({ dbPath: ':memory:', jwtSecret: 'test', adminUser: 'admin', adminPassword: 'pw' });
  app.server.listen(0);
  await once(app.server, 'listening');
  base = `http://localhost:${app.server.address().port}`;
  const res = await call('/api/auth/login', { method: 'POST', body: { username: 'admin', password: 'pw' } });
  token = (await res.json()).token;
  socket = connect(base, { auth: { token } });
  await once(socket, 'connect');
});

after(() => {
  socket.close();
  app.io.close();
  app.db.close();
});

test('rejects requests and sockets without a token', async () => {
  assert.equal((await call('/api/equipment', { auth: null })).status, 401);
  const anonymous = connect(base);
  const [error] = await once(anonymous, 'connect_error');
  assert.equal(error.message, 'unauthorized');
  anonymous.close();
});

test('rejects a wrong password', async () => {
  const res = await call('/api/auth/login', { method: 'POST', body: { username: 'admin', password: 'no' } });
  assert.equal(res.status, 401);
});

test('validates input', async () => {
  const res = await call('/api/equipment', { method: 'POST', body: { name: ' ', type: 'ROV', status: 'available' } });
  assert.equal(res.status, 400);
});

test('create, update, conflict and delete, with live events', async () => {
  let event = once(socket, 'equipment:saved');
  let res = await call('/api/equipment', { method: 'POST', body: { name: 'ROV 1', type: 'ROV', status: 'available' } });
  assert.equal(res.status, 201);
  const item = await res.json();
  assert.deepEqual((await event)[0], item);

  event = once(socket, 'equipment:saved');
  res = await call(`/api/equipment/${item.id}`, { method: 'PATCH', body: { status: 'in_use', version: 1 } });
  assert.equal(res.status, 200);
  assert.equal((await event)[0].status, 'in_use');

  res = await call(`/api/equipment/${item.id}`, { method: 'PATCH', body: { status: 'retired', version: 1 } });
  assert.equal(res.status, 409);

  event = once(socket, 'equipment:deleted');
  res = await call(`/api/equipment/${item.id}`, { method: 'DELETE' });
  assert.equal(res.status, 204);
  assert.deepEqual((await event)[0], { id: item.id });
  assert.deepEqual(await (await call('/api/equipment')).json(), []);
});
