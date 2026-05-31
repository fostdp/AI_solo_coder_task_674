// ============================================================================
// 星图生成器
// Star Chart Generator
// ============================================================================

import type {
  StarChartData,
  StarChartEntry,
  PlanetChartEntry,
  EpochName,
  Star,
  Planet,
  ArmillaryMechanism
} from '@shared/ancient-astronomy-types';

import { CoordinateConverter } from './coordinate-converter';
import { PrecessionModel } from './precession-model';
import { ArmillarySphereMechanism } from './armillary-mechanism';

export class StarChartGenerator {
  private coordinateConverter: CoordinateConverter;
  private precessionModel: PrecessionModel;
  private armillaryMechanism: ArmillarySphereMechanism;
  private stars: Star[];
  private planets: Planet[];
  private observerLongitude: number;
  private observerLatitude: number;

  constructor(
    stars: Star[],
    planets: Planet[],
    observerLongitude: number = 116.4,
    observerLatitude: number = 39.9
  ) {
    this.stars = stars;
    this.planets = planets;
    this.observerLongitude = observerLongitude;
    this.observerLatitude = observerLatitude;
    this.coordinateConverter = new CoordinateConverter({
      observerLon: observerLongitude,
      observerLat: observerLatitude
    });
    this.precessionModel = new PrecessionModel();
    this.armillaryMechanism = new ArmillarySphereMechanism(
      new Date(),
      observerLongitude,
      observerLatitude
    );
  }

  generate(
    date: Date,
    epoch?: EpochName,
    name?: string
  ): StarChartData {
    const targetEpoch = epoch || this.precessionModel.dateToEpochName(date);
    this.coordinateConverter.setContext({ date, epoch: targetEpoch });
    this.armillaryMechanism.update(date);

    const precession = this.precessionModel.calculatePrecessionParamsForDate(date, 'J2000');
    const mechanism = this.armillaryMechanism.getMechanism();

    const starEntries = this.generateStarEntries(date, targetEpoch);
    const planetEntries = this.generatePlanetEntries(date);

    return {
      name: name || `星图_${date.toISOString().split('T')[0]}`,
      observationTime: date.toISOString(),
      epoch: targetEpoch,
      observerLocation: {
        lon: this.observerLongitude,
        lat: this.observerLatitude
      },
      stars: starEntries,
      planets: planetEntries,
      precession,
      mechanism,
      createdAt: new Date().toISOString()
    };
  }

  private generateStarEntries(
    date: Date,
    epoch: EpochName
  ): StarChartEntry[] {
    return this.stars.map(star => {
      const equatorial = this.precessionModel.getStarPositionForDate(star, date);

      this.coordinateConverter.setContext({ date });
      const horizontal = this.coordinateConverter.equatorialToHorizontal(equatorial);

      return {
        starId: star.id,
        name: star.name,
        chineseName: star.chineseName,
        epoch,
        equatorial,
        equatorialPos: equatorial,
        horizontal,
        horizontalPos: horizontal,
        magnitude: star.magnitude,
        ra: equatorial.ra,
        dec: equatorial.dec,
        color: (star as any).color
      };
    });
  }

  private generatePlanetEntries(
    date: Date
  ): PlanetChartEntry[] {
    return this.planets.map(planet => {
      const position = this.calculatePlanetPosition(planet, date);

      return {
        planetId: planet.id,
        name: planet.name,
        chineseName: planet.chineseName,
        equatorial: position.equatorial,
        horizontal: position.horizontal,
        magnitude: position.magnitude,
        orbitalPhase: position.orbitalPhase
      };
    });
  }

  private calculatePlanetPosition(
    planet: Planet,
    date: Date
  ): {
    equatorial: { system: 'equatorial'; ra: number; dec: number };
    horizontal: { system: 'horizontal'; azimuth: number; altitude: number };
    magnitude: number;
    orbitalPhase: number;
  } {
    const jd2000 = 2451545.0;
    const daysSinceEpoch = this.julianDate(date) - jd2000;

    const meanAnomaly = this.normalizeAngle((360 * daysSinceEpoch) / planet.orbitalPeriod);
    const eccentricAnomaly = this.solveKeplerEquation(meanAnomaly, 0.08);

    const DEG_TO_RAD = Math.PI / 180;
    const RAD_TO_DEG = 180 / Math.PI;

    const trueAnomaly = 2 * Math.atan2(
      Math.sqrt(1 + 0.08) * Math.sin(eccentricAnomaly * DEG_TO_RAD / 2),
      Math.sqrt(1 - 0.08) * Math.cos(eccentricAnomaly * DEG_TO_RAD / 2)
    ) * RAD_TO_DEG;

    const orbitalPlaneLon = this.normalizeAngle(trueAnomaly + planet.inclination * 0.5);
    const eclipticCoord = {
      system: 'ecliptic' as const,
      lon: orbitalPlaneLon,
      lat: planet.inclination * 0.3
    };

    const equatorial = this.coordinateConverter.eclipticToEquatorial(eclipticCoord);

    this.coordinateConverter.setContext({ date });
    const horizontal = this.coordinateConverter.equatorialToHorizontal(equatorial);

    return {
      equatorial,
      horizontal,
      magnitude: -1.5 + planet.meanDistance * 0.3,
      orbitalPhase: meanAnomaly
    };
  }

  private julianDate(date: Date): number {
    const y = date.getUTCFullYear();
    const m = date.getUTCMonth() + 1;
    const d = date.getUTCDate() + date.getUTCHours() / 24 + date.getUTCMinutes() / 1440;

    const a = Math.floor((14 - m) / 12);
    const year = y + 4800 - a;
    const month = m + 12 * a - 3;

    return d + Math.floor((153 * month + 2) / 5) + 365 * year + Math.floor(year / 4)
         - Math.floor(year / 100) + Math.floor(year / 400) - 32045;
  }

  private normalizeAngle(degrees: number): number {
    let angle = degrees % 360;
    if (angle < 0) angle += 360;
    return angle;
  }

  private solveKeplerEquation(meanAnomaly: number, eccentricity: number): number {
    const DEG_TO_RAD = Math.PI / 180;
    const RAD_TO_DEG = 180 / Math.PI;

    let e = meanAnomaly * DEG_TO_RAD;
    const m = meanAnomaly * DEG_TO_RAD;

    for (let i = 0; i < 10; i++) {
      e = e - (e - eccentricity * Math.sin(e) - m) / (1 - eccentricity * Math.cos(e));
    }

    return e * RAD_TO_DEG;
  }

  projectToCanvas(
    chart: StarChartData,
    centerX: number,
    centerY: number,
    scale: number
  ): void {
    chart.stars.forEach(star => {
      const projected = this.projectCoordinate(
        star.horizontal.azimuth,
        star.horizontal.altitude,
        centerX,
        centerY,
        scale
      );
      star.x = projected.x;
      star.y = projected.y;
    });

    chart.planets.forEach(planet => {
      const projected = this.projectCoordinate(
        planet.horizontal.azimuth,
        planet.horizontal.altitude,
        centerX,
        centerY,
        scale
      );
      planet.x = projected.x;
      planet.y = projected.y;
    });
  }

  private projectCoordinate(
    azimuth: number,
    altitude: number,
    centerX: number,
    centerY: number,
    scale: number
  ): { x: number; y: number } {
    const DEG_TO_RAD = Math.PI / 180;
    const altRad = altitude * DEG_TO_RAD;
    const azRad = azimuth * DEG_TO_RAD;

    const projectedRadius = Math.cos(altRad) * scale * 0.8;
    const x = centerX + projectedRadius * Math.sin(azRad);
    const y = centerY - projectedRadius * Math.cos(azRad) * Math.cos(30 * DEG_TO_RAD);

    return { x, y };
  }

  getVisibleStars(chart: StarChartData): StarChartEntry[] {
    return chart.stars.filter(star => star.horizontal.altitude > 0);
  }

  getBrightestStars(chart: StarChartData, count: number = 10): StarChartEntry[] {
    return [...chart.stars]
      .sort((a, b) => a.magnitude - b.magnitude)
      .slice(0, count);
  }

  getStarsByConstellation(
    chart: StarChartData,
    constellationStars: number[]
  ): StarChartEntry[] {
    return chart.stars.filter(star => constellationStars.includes(star.starId));
  }

  compareEpochs(
    star: Star,
    epochs: EpochName[]
  ): Array<{
    epoch: EpochName;
    ra: number;
    dec: number;
    azimuth: number;
    altitude: number;
  }> {
    return epochs.map(epoch => {
      const equatorial = this.precessionModel.getStarPositionAtEpoch(star, epoch);
      const horizontal = this.coordinateConverter.equatorialToHorizontal(equatorial);

      return {
        epoch,
        ra: equatorial.ra,
        dec: equatorial.dec,
        azimuth: horizontal.azimuth,
        altitude: horizontal.altitude
      };
    });
  }

  setObserverLocation(longitude: number, latitude: number): void {
    this.coordinateConverter.setContext({
      observerLon: longitude,
      observerLat: latitude
    });
    this.armillaryMechanism.setObserverLocation(longitude, latitude);
  }

  getMechanism(): ArmillaryMechanism {
    return this.armillaryMechanism.getMechanism();
  }

  serializeChart(chart: StarChartData): string {
    return JSON.stringify(chart, null, 2);
  }

  deserializeChart(json: string): StarChartData {
    return JSON.parse(json);
  }

  exportChartToCSV(chart: StarChartData): string {
    const header = 'starId,name,chineseName,ra,dec,azimuth,altitude,magnitude\n';
    const rows = chart.stars.map(star =>
      `${star.starId},${star.name},${star.chineseName},${star.equatorial.ra},${star.equatorial.dec},${star.horizontal.azimuth},${star.horizontal.altitude},${star.magnitude}`
    ).join('\n');
    return header + rows;
  }
}

export function createStarChartGenerator(
  stars: Star[],
  planets: Planet[],
  longitude: number = 116.4,
  latitude: number = 39.9
): StarChartGenerator {
  return new StarChartGenerator(stars, planets, longitude, latitude);
}
