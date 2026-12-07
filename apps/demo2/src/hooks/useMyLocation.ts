import {
  useGeolocationStore,
  requestRefresh,
} from '@mf-project/global-state';

export function useMyLocation() {
  const { latitude, longitude, accuracy, isLocationReady, source } =
    useGeolocationStore();
  return {
    latitude,
    longitude,
    accuracy,
    isLocationReady,
    source,
    refresh: requestRefresh,
  };
}
