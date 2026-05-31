// ============================================================================
// 古代天文仪器框架类型定义
// Ancient Astronomical Instrument Framework
// ============================================================================

// ============================================================================
// 1. 天球坐标系类型
// ============================================================================

export type CoordinateSystem = 'equatorial' | 'ecliptic' | 'horizontal' | 'galactic';

export interface EquatorialCoord {
  system: 'equatorial';
  ra: number;
  dec: number;
  epoch?: string;
}

export interface EclipticCoord {
  system: 'ecliptic';
  lon: number;
  lat: number;
}

export interface HorizontalCoord {
  system: 'horizontal';
  azimuth: number;
  altitude: number;
}

export type CelestialCoord = EquatorialCoord | EclipticCoord | HorizontalCoord;

// ============================================================================
// 2. 纪元与岁差类型
// ============================================================================

export const EPOCHS = {
  J2000: { year: 2000, jd: 2451545.0, name: 'J2000.0' },
  B1950: { year: 1950, jd: 2433282.423, name: 'B1950.0' },
  HAN: { year: 100, jd: 1756568.5, name: '汉代' },
  TANG: { year: 700, jd: 1975381.5, name: '唐代' },
  SONG: { year: 1100, jd: 2121448.5, name: '宋代' },
  MODERN: { year: 2000, jd: 2451545.0, name: '当代' }
} as const;

export type EpochName = keyof typeof EPOCHS;

export interface Epoch {
  name: EpochName;
  year: number;
  jd: number;
  displayName: string;
}

export interface PrecessionParams {
  deltaRa: number;
  deltaDec: number;
  yearsSinceEpoch: number;
  sourceEpoch: EpochName;
  targetEpoch: EpochName;
}

export interface StarPositionByEpoch {
  starId: number;
  name: string;
  chineseName: string;
  magnitude: number;
  positions: Record<EpochName, EquatorialCoord>;
}

// ============================================================================
// 3. 机械传动类型
// ============================================================================

export interface RingRotation {
  ringId: string;
  ringName: string;
  angle: number;
  angularVelocity: number;
  driveRatio: number;
}

export interface GearLinkage {
  sourceRing: string;
  targetRing: string;
  ratio: number;
  type: 'direct' | 'differential' | 'compound';
  sourceAngle: number;
  targetAngle: number;
}

export interface ArmillaryMechanism {
  rings: Record<string, RingRotation>;
  linkages: GearLinkage[];
  referenceDate: Date;
  targetRa: number;
  targetDec: number;
}

export type RingId = 'meridian' | 'equatorial' | 'ecliptic' | 'sightingTube' | 'horizon';

// ============================================================================
// 4. 星图数据类型
// ============================================================================

export interface StarChartEntry {
  starId: number;
  name: string;
  chineseName: string;
  epoch: EpochName;
  equatorial: EquatorialCoord;
  equatorialPos?: EquatorialCoord;
  horizontal: HorizontalCoord;
  horizontalPos?: HorizontalCoord;
  magnitude: number;
  ra: number;
  dec: number;
  color?: string;
  isPoleStar?: boolean;
  x?: number;
  y?: number;
}

export interface PlanetChartEntry {
  planetId: number;
  name: string;
  chineseName: string;
  equatorial: EquatorialCoord;
  horizontal: HorizontalCoord;
  magnitude: number;
  orbitalPhase: number;
  x?: number;
  y?: number;
}

export interface StarChartData {
  id?: number;
  name: string;
  observationTime: string;
  epoch: EpochName;
  observerLocation: { lon: number; lat: number };
  stars: StarChartEntry[];
  planets: PlanetChartEntry[];
  precession: PrecessionParams;
  mechanism: ArmillaryMechanism;
  note?: string;
  createdAt?: string;
}

// ============================================================================
// 5. 古代天文仪器核心接口
// ============================================================================

export interface ICoordinateConverter {
  convert(source: CelestialCoord, target: CoordinateSystem, context?: ConversionContext): CelestialCoord;
}

export interface IPrecessionModel {
  applyPrecession(coord: EquatorialCoord, fromEpoch: EpochName, toEpoch: EpochName): EquatorialCoord;
  getPrecessionParams(fromEpoch: EpochName, toEpoch: EpochName): PrecessionParams;
  getStarPositionByEpoch(star: Star, targetEpoch: EpochName): EquatorialCoord;
}

export interface IArmillaryMechanism {
  update(date: Date): ArmillaryMechanism;
  setTarget(ra: number, dec: number): void;
  getRingAngle(ringId: RingId): number;
  getLinkages(): GearLinkage[];
}

export interface IStarChartGenerator {
  generate(date: Date, epoch?: EpochName): StarChartData;
  renderToCanvas(chart: StarChartData, ctx: CanvasRenderingContext2D): void;
}

export interface ConversionContext {
  date?: Date;
  observerLon?: number;
  observerLat?: number;
  epoch?: EpochName;
}

// ============================================================================
// 6. 数据存储类型
// ============================================================================

export interface Star {
  id: number;
  name: string;
  chineseName: string;
  raJ2000: number;
  decJ2000: number;
  magnitude: number;
  spectralType?: string;
}

export interface Planet {
  id: number;
  name: string;
  chineseName: string;
  orbitalPeriod: number;
  meanDistance: number;
  inclination: number;
}

export interface Snapshot {
  id: number;
  name: string;
  starChartData: StarChartData;
  note?: string;
  createdAt: string;
}

// ============================================================================
// 7. 统一状态接口
// ============================================================================

export interface AstronomicalState {
  currentDate: Date;
  currentEpoch: EpochName;
  observerLocation: { lon: number; lat: number };
  targetStar: { ra: number; dec: number } | null;
  mechanism: ArmillaryMechanism;
  starChart: StarChartData | null;
  isPlaying: boolean;
  playbackSpeed: number;
}
