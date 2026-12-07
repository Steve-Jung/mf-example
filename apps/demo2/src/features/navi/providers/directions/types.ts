/** directions provider 공통 좌표 타입 */
export interface Coord {
  lat: number;
  lng: number;
}

export interface DirectionsRouteSummary {
  distance: number;
  duration: number;
  tollFare: number;
  fuelPrice: number;
  taxiFare?: number;
  departureTime?: string;
}

export interface DirectionsRoute {
  summary: DirectionsRouteSummary;
  path: Array<[number, number]>;
}

export interface DirectionsRouteResult {
  path: Coord[];
  summary: DirectionsRouteSummary;
}
