import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Geolocation } from '@mf-project/types';

type GeolocationActions = {
  setLocation: (p: Partial<Geolocation>) => void;
  markReady: (source?: Geolocation['source']) => void;
  reset: () => void;
};

const DEFAULT_GEO: Geolocation = {
  latitude: 37.5772009878152,
  longitude: 126.97384844515,
  source: 'fallback',
  isLocationReady: false,
};

export const useGeolocationStore = create<Geolocation & GeolocationActions>()(
  persist(
    (set) => ({
      ...DEFAULT_GEO,
      setLocation: (p) => set((s) => ({ ...s, ...p, updatedAt: Date.now() })),
      markReady: (source) =>
        set((s) => ({ ...s, isLocationReady: true, source: source ?? s.source })),
      reset: () => set(DEFAULT_GEO),
    }),
    {
      name: 'af-location',
      partialize: (s) => ({
        latitude: s.latitude,
        longitude: s.longitude,
        accuracy: s.accuracy,
        updatedAt: s.updatedAt,
        source: s.source,
      }),
      onRehydrateStorage: () => (state) => {
        if (!state || typeof window === 'undefined') return;
        try {
          const legacy = window.localStorage.getItem('location');
          if (legacy && !state.updatedAt) {
            const parsed = JSON.parse(legacy)?.state;
            if (parsed?.lat && parsed?.lng) {
              state.latitude = parsed.lat;
              state.longitude = parsed.lng;
              state.source = 'fallback';
            }
            window.localStorage.removeItem('location');
          }
        } catch {
          /* ignore */
        }
      },
    },
  ),
);
