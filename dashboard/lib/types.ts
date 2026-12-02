export type TripStatus = "Idle" | "In Transit" | "At Stop" | "Paused" | "Completed";

export type StopType = "start" | "stop" | "end";

export interface RouteStop {
  id: string;
  label: string;
  code: string;
  type: StopType;
  progress: number;
  fallbackX: number;
  fallbackY: number;
  waitingPassengers: number;
  bonusPoints: number;
  description: string;
}

export interface SceneryProp {
  id: string;
  kind: "tree" | "streetlight" | "tower" | "radar";
  x: number;
  y: number;
  scale?: number;
}

export interface BusSpecs {
  model: string;
  fleetId: string;
  maxSpeedKmh: number;
  capacity: number;
  fuelTankLiters: number;
  baseFuelBurnPerUnit: number;
}

export interface RouteConfig {
  id: string;
  name: string;
  corridorCode: string;
  distanceKm: number;
  viewBox: string;
  svgPath: string;
  stops: RouteStop[];
  busSpecs: BusSpecs;
  scenery: SceneryProp[];
}

export interface ScoreEntry {
  id: string;
  driverName: string;
  routeName: string;
  elapsedSeconds: number;
  fuelEfficiency: number;
  passengersPickedUp: number;
  stopsCompleted: number;
  score: number;
  createdAt: string;
}
