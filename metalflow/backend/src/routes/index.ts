import { Hono } from 'hono';
import { health } from './health.js';
import { inventory } from './inventory.js';
import { warehouseRoutes } from './warehouses.js';
import { auth } from './auth.js';
import { authPlaceholder } from '../middleware/auth-placeholder.js';

const api = new Hono();

// Public routes
api.route('/health', health);
api.route('/auth', auth);

// Protected routes
api.use('/inventory/*', authPlaceholder);
api.use('/warehouses/*', authPlaceholder);
api.route('/inventory', inventory);
api.route('/warehouses', warehouseRoutes);

export { api };
