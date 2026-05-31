export interface Star {
  id: number;
  name: string;
  chineseName: string;
  ra: number;
  dec: number;
  raJ2000: number;
  decJ2000: number;
  magnitude: number;
  spectralType: string;
}

export interface Planet {
  id: number;
  name: string;
  chineseName: string;
  orbitalPeriod: number;
  meanDistance: number;
  inclination: number;
}

export interface ArmillaryRotation {
  equatorialRing: number;
  eclipticRing: number;
  meridianRing: number;
  sightingTube: number;
}

export interface Snapshot {
  id: number;
  name: string;
  observationTime: string;
  targetRa: number;
  targetDec: number;
  armillaryRotation: ArmillaryRotation;
  starChartData: StarChartData;
  note?: string;
  createdAt: string;
}

export interface CreateSnapshotRequest {
  name: string;
  observationTime: string;
  targetRa: number;
  targetDec: number;
  armillaryRotation: ArmillaryRotation;
  starChartData: StarChartData;
  note?: string;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
}

export interface StarPosition {
  x: number;
  y: number;
  ra: number;
  dec: number;
  magnitude: number;
  chineseName: string;
}

export interface PlanetPosition extends StarPosition {
  orbitalPhase: number;
}

export interface StarChartEntry {
  starId: number;
  name: string;
  chineseName: string;
  ra: number;
  dec: number;
  precessedRa: number;
  precessedDec: number;
  magnitude: number;
  azimuth: number;
  altitude: number;
}

export interface PlanetChartEntry {
  planetId: number;
  name: string;
  chineseName: string;
  ra: number;
  dec: number;
  magnitude: number;
  azimuth: number;
  altitude: number;
  orbitalPhase: number;
}

export interface StarChartData {
  stars: StarChartEntry[];
  planets: PlanetChartEntry[];
  observationTime: string;
  precessionDeltaRa: number;
  precessionDeltaDec: number;
}
