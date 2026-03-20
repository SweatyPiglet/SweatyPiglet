import { Hono } from 'hono';
import { health } from './health.js';
import { inventory } from './inventory.js';
import { warehouseRoutes } from './warehouses.js';
import { auth } from './auth.js';
import { uploadRoutes } from './uploads.js';
import { discrepancyRoutes } from './discrepancies.js';
import { dashboard } from './dashboard.js';
import { supabaseAuth } from '../middleware/supabase-auth.js';

const api = new Hono();

// Public routes
api.route('/health', health);
api.route('/auth', auth);

// Protected routes (supports both Supabase JWT and dev token)
api.use('/inventory/*', supabaseAuth);
api.use('/warehouses/*', supabaseAuth);
api.use('/uploads/*', supabaseAuth);
api.use('/discrepancies/*', supabaseAuth);
api.use('/dashboard/*', supabaseAuth);
api.route('/inventory', inventory);
api.route('/warehouses', warehouseRoutes);
api.route('/uploads', uploadRoutes);
api.route('/discrepancies', discrepancyRoutes);
api.route('/dashboard', dashboard);

export { api };
