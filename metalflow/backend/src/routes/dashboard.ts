import { Hono } from 'hono';
import { eq, sql, count } from 'drizzle-orm';
import { db } from '../db/index.js';
import { inventoryItems, warehouses, shipments, trades, uploads, discrepancies } from '../db/schema/index.js';

const dashboard = new Hono();

dashboard.get('/stats', async (c) => {
  // Run all queries in parallel
  const [inventoryStats, warehouseCount, shipmentStats, uploadStats, discrepancyStats] = await Promise.all([
    // Total inventory tonnage and item count
    db
      .select({
        totalItems: count(),
        totalQuantity: sql<string>`COALESCE(SUM(CAST(${inventoryItems.quantity} AS NUMERIC)), 0)`,
      })
      .from(inventoryItems),

    // Warehouse count
    db.select({ count: count() }).from(warehouses),

    // Pending shipments
    db
      .select({
        pending: count(),
      })
      .from(shipments)
      .where(eq(shipments.status, 'pending')),

    // Recent uploads
    db
      .select({ count: count() })
      .from(uploads),

    // Open discrepancies
    db
      .select({ count: count() })
      .from(discrepancies)
      .where(eq(discrepancies.status, 'open')),
  ]);

  return c.json({
    inventory: {
      totalItems: inventoryStats[0].totalItems,
      totalQuantity: Number(inventoryStats[0].totalQuantity).toFixed(0),
    },
    warehouses: warehouseCount[0].count,
    pendingShipments: shipmentStats[0].pending,
    totalUploads: uploadStats[0].count,
    openDiscrepancies: discrepancyStats[0].count,
  });
});

export { dashboard };
