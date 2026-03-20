import { pgEnum } from 'drizzle-orm/pg-core';

export const unitOfMeasure = pgEnum('unit_of_measure', [
  'ton',
  'cubic_yard',
  'pound',
  'each',
]);

export const inventoryStatus = pgEnum('inventory_status', [
  'available',
  'reserved',
  'sold',
  'in_transit',
]);

export const shipmentStatus = pgEnum('shipment_status', [
  'pending',
  'loading',
  'in_transit',
  'delivered',
  'cancelled',
]);

export const tradeStatus = pgEnum('trade_status', [
  'draft',
  'pending',
  'confirmed',
  'fulfilled',
  'cancelled',
]);

export const counterpartyType = pgEnum('counterparty_type', [
  'buyer',
  'seller',
  'both',
]);

export const agentTaskStatus = pgEnum('agent_task_status', [
  'queued',
  'running',
  'completed',
  'failed',
]);

export const userRole = pgEnum('user_role', [
  'admin',
  'operator',
  'viewer',
]);
