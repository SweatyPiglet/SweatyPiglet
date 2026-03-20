import { create } from 'zustand';
import { apiFetch } from '@/lib/api-client';

interface DashboardStats {
  inventory: { totalItems: number; totalQuantity: string };
  warehouses: number;
  pendingShipments: number;
  totalUploads: number;
  openDiscrepancies: number;
}

interface DashboardStore {
  stats: DashboardStats | null;
  loading: boolean;
  error: string | null;
  fetchStats: () => Promise<void>;
}

export const useDashboardStore = create<DashboardStore>((set) => ({
  stats: null,
  loading: false,
  error: null,

  fetchStats: async () => {
    set({ loading: true, error: null });
    try {
      const stats = await apiFetch<DashboardStats>('/dashboard/stats');
      set({ stats, loading: false });
    } catch (err) {
      set({
        error: err instanceof Error ? err.message : 'Failed to fetch dashboard stats',
        loading: false,
      });
    }
  },
}));
