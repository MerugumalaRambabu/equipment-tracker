import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { Router } from 'express';

export function createAuth(db, secret) {
  const findUser = db.prepare('SELECT * FROM users WHERE username = ?');
  const verify = (token) => jwt.verify(token, secret);

  const router = Router();
  router.post('/login', async (req, res) => {
    const { username, password } = req.body ?? {};
    const user = typeof username === 'string' ? findUser.get(username) : undefined;
    const ok = user && typeof password === 'string'
      && await bcrypt.compare(password, user.password_hash);
    if (!ok) return res.status(401).json({ error: 'Wrong username or password.' });

    const token = jwt.sign({ sub: String(user.id) }, secret, { expiresIn: '8h' });
    res.json({ token });
  });

  function requireAuth(req, res, next) {
    try {
      verify(req.headers.authorization?.replace(/^Bearer /, ''));
      next();
    } catch {
      res.status(401).json({ error: 'Please sign in again.' });
    }
  }

  function socketAuth(socket, next) {
    try {
      verify(socket.handshake.auth?.token);
      next();
    } catch {
      next(new Error('unauthorized'));
    }
  }

  return { router, requireAuth, socketAuth };
}
