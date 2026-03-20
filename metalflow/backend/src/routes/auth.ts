import { Hono } from 'hono';

const auth = new Hono();

// Placeholder login — returns a hardcoded dev token
auth.post('/login', async (c) => {
  return c.json({
    token: 'metalflow-dev-token',
    message: 'Dev mode: authentication is a placeholder',
  });
});

// Get current user (stub)
auth.get('/me', async (c) => {
  return c.json({
    id: '00000000-0000-0000-0000-000000000000',
    email: 'operator@cumberland-agg.com',
    name: 'Jake Cumberland',
    role: 'operator',
  });
});

export { auth };
