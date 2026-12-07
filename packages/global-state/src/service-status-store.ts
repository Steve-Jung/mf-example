import { create } from 'zustand';

type ServiceKey = 'demo2' | 'demo1';

type ServiceStatusStore = {
  errorService: ServiceKey | null;
  retrying: boolean;
  retryNonce: number;
  setError: (svc: ServiceKey) => void;
  clearError: () => void;
  retry: () => void;
};

export const useServiceStatusStore = create<ServiceStatusStore>()((set) => ({
  errorService: null,
  retrying: false,
  retryNonce: 0,
  setError: (svc) => set({ errorService: svc, retrying: false }),
  clearError: () => set({ errorService: null, retrying: false }),
  retry: () => set((s) => ({ retrying: true, retryNonce: s.retryNonce + 1 })),
}));
