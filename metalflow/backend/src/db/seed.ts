import 'dotenv/config';
import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import { sql } from 'drizzle-orm';
import {
  users,
  warehouses,
  counterparties,
  inventoryItems,
  trades,
  shipments,
} from './schema/index.js';

const DATABASE_URL = process.env.DATABASE_URL;
if (!DATABASE_URL) {
  console.error('DATABASE_URL is required');
  process.exit(1);
}

const client = postgres(DATABASE_URL);
const db = drizzle(client);

async function seed() {
  console.log('Seeding database...');

  // Truncate all tables in reverse FK order
  await db.execute(sql`TRUNCATE shipments, trades, inventory_items, counterparties, warehouses, users, agent_tasks CASCADE`);

  // Create demo user
  const [user] = await db
    .insert(users)
    .values({
      email: 'operator@cumberland-agg.com',
      name: 'Jake Cumberland',
      role: 'operator',
    })
    .returning();

  console.log(`Created user: ${user.name} (${user.id})`);

  // Create warehouse
  const [warehouse] = await db
    .insert(warehouses)
    .values({
      name: 'Cumberland River Aggregates',
      addressLine1: '1200 River Road',
      city: 'New Johnsonville',
      state: 'TN',
      zip: '37134',
      lat: '36.0212',
      lng: '-87.9667',
      capacityTons: '50000.00',
      ownerId: user.id,
    })
    .returning();

  console.log(`Created warehouse: ${warehouse.name} (${warehouse.id})`);

  // Create counterparties
  const [buyer] = await db
    .insert(counterparties)
    .values({
      name: 'Nashville Ready Mix Co.',
      type: 'buyer',
      contactEmail: 'purchasing@nashvillereadymix.com',
      contactPhone: '615-555-0142',
      addressCity: 'Nashville',
      addressState: 'TN',
    })
    .returning();

  const [seller] = await db
    .insert(counterparties)
    .values({
      name: 'River Valley Dredging LLC',
      type: 'seller',
      contactEmail: 'ops@rivervalleydredging.com',
      contactPhone: '931-555-0198',
      addressCity: 'Camden',
      addressState: 'TN',
    })
    .returning();

  console.log(`Created counterparties: ${buyer.name}, ${seller.name}`);

  // Create inventory items
  const inventoryData = [
    { materialName: 'Concrete Sand (ASTM C33)', materialCode: 'CS-33', quantity: '4500.0000', pricePerUnit: '12.50', locationInYard: 'Pile North' },
    { materialName: 'Mason Sand', materialCode: 'MS-01', quantity: '1200.0000', pricePerUnit: '18.00', locationInYard: 'Pile East' },
    { materialName: '#57 Limestone', materialCode: 'LS-57', quantity: '3200.0000', pricePerUnit: '16.75', locationInYard: 'Bin A1' },
    { materialName: '#67 Limestone', materialCode: 'LS-67', quantity: '2800.0000', pricePerUnit: '15.50', locationInYard: 'Bin A2' },
    { materialName: 'Pea Gravel', materialCode: 'PG-01', quantity: '800.0000', pricePerUnit: '22.00', locationInYard: 'Bin B1' },
    { materialName: 'Rip Rap (Class B)', materialCode: 'RR-B', quantity: '1500.0000', pricePerUnit: '28.00', locationInYard: 'Pile South' },
    { materialName: 'Fill Sand', materialCode: 'FS-01', quantity: '6000.0000', pricePerUnit: '8.50', locationInYard: 'Pile West' },
    { materialName: '#4 Limestone', materialCode: 'LS-04', quantity: '900.0000', pricePerUnit: '17.25', locationInYard: 'Bin A3' },
  ];

  const items = await db
    .insert(inventoryItems)
    .values(
      inventoryData.map((item) => ({
        ...item,
        warehouseId: warehouse.id,
        unit: 'ton' as const,
        status: 'available' as const,
        lastCountedAt: new Date(),
      }))
    )
    .returning();

  console.log(`Created ${items.length} inventory items`);

  // Create trades
  const [confirmedTrade] = await db
    .insert(trades)
    .values({
      inventoryItemId: items[0].id, // Concrete Sand
      counterpartyId: buyer.id,
      quantity: '500.0000',
      unit: 'ton',
      pricePerUnit: '12.50',
      totalPrice: '6250.00',
      status: 'confirmed',
      tradedAt: new Date(),
    })
    .returning();

  const [draftTrade] = await db
    .insert(trades)
    .values({
      inventoryItemId: items[2].id, // #57 Limestone
      counterpartyId: buyer.id,
      quantity: '200.0000',
      unit: 'ton',
      pricePerUnit: '16.75',
      totalPrice: '3350.00',
      status: 'draft',
    })
    .returning();

  console.log(`Created trades: confirmed (${confirmedTrade.id}), draft (${draftTrade.id})`);

  // Create shipment for confirmed trade
  const [shipment] = await db
    .insert(shipments)
    .values({
      tradeId: confirmedTrade.id,
      warehouseId: warehouse.id,
      counterpartyId: buyer.id,
      materialName: 'Concrete Sand (ASTM C33)',
      quantity: '500.0000',
      unit: 'ton',
      status: 'pending',
      carrierName: 'Tennessee Freight Lines',
      scheduledAt: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000), // 2 days from now
    })
    .returning();

  console.log(`Created shipment: ${shipment.id}`);

  console.log('Seed complete!');
  await client.end();
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
