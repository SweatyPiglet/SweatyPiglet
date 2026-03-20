'use client';

import { useEffect } from 'react';
import { useInventoryStore } from '@/store/inventory';
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from '@/components/ui/table';

export default function InventoryPage() {
  const { items, loading, error, fetchItems } = useInventoryStore();

  useEffect(() => {
    fetchItems();
  }, [fetchItems]);

  if (loading) {
    return (
      <div className="space-y-6">
        <h2 className="text-2xl font-bold">Inventory</h2>
        <p className="text-muted-foreground">Loading...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-6">
        <h2 className="text-2xl font-bold">Inventory</h2>
        <p className="text-destructive">Error: {error}</p>
        <p className="text-sm text-muted-foreground">
          Make sure the backend is running on http://localhost:4000
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">Inventory</h2>
        <span className="text-sm text-muted-foreground">
          {items.length} items
        </span>
      </div>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Material</TableHead>
            <TableHead>Code</TableHead>
            <TableHead className="text-right">Quantity</TableHead>
            <TableHead>Unit</TableHead>
            <TableHead className="text-right">Price/Unit</TableHead>
            <TableHead>Location</TableHead>
            <TableHead>Status</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {items.map((item) => (
            <TableRow key={item.id}>
              <TableCell className="font-medium">{item.materialName}</TableCell>
              <TableCell className="text-muted-foreground">
                {item.materialCode ?? '—'}
              </TableCell>
              <TableCell className="text-right">
                {Number(item.quantity).toLocaleString()}
              </TableCell>
              <TableCell>{item.unit}</TableCell>
              <TableCell className="text-right">
                {item.pricePerUnit ? `$${Number(item.pricePerUnit).toFixed(2)}` : '—'}
              </TableCell>
              <TableCell className="text-muted-foreground">
                {item.locationInYard ?? '—'}
              </TableCell>
              <TableCell>
                <span className="inline-flex items-center rounded-full bg-green-50 px-2 py-1 text-xs font-medium text-green-700">
                  {item.status}
                </span>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
