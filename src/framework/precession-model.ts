// ============================================================================
// 岁差模型 - 实现纪元星位存储
// Precession Model - Epoch Star Position Storage
// ============================================================================

import type {
  EpochName,
  Epoch,
  PrecessionParams,
  StarPositionByEpoch,
  EquatorialCoord,
  Star
} from '@shared/ancient-astronomy-types';

import { EPOCHS } from '@shared/ancient-astronomy-types';
import { julianDate, normalizeAngle } from './coordinate-converter';

const PRECESSION_RATE_RA = 0.01396;
const PRECESSION_RATE_DEC = 0.00858;

export class PrecessionModel {
  private epochs: Map<EpochName, Epoch>;
  private starCache: Map<string, StarPositionByEpoch>;

  constructor() {
    this.epochs = new Map();
    this.starCache = new Map();

    Object.entries(EPOCHS).forEach(([key, value]) => {
      this.epochs.set(key as EpochName, {
        name: key as EpochName,
        year: value.year,
        jd: value.jd,
        displayName: value.name
      });
    });
  }

  getEpoch(name: EpochName): Epoch | undefined {
    return this.epochs.get(name);
  }

  getAllEpochs(): Epoch[] {
    return Array.from(this.epochs.values());
  }

  dateToEpochName(date: Date): EpochName {
    const year = date.getUTCFullYear();

    if (year < 300) return 'HAN';
    if (year < 900) return 'TANG';
    if (year < 1400) return 'SONG';
    if (year < 1975) return 'B1950';
    return 'J2000';
  }

  getEpochYear(name: EpochName): number {
    return this.epochs.get(name)?.year ?? 2000;
  }

  calculatePrecessionParams(
    fromEpoch: EpochName,
    toEpoch: EpochName
  ): PrecessionParams {
    const from = this.epochs.get(fromEpoch);
    const to = this.epochs.get(toEpoch);

    if (!from || !to) {
      throw new Error(`Unknown epoch: ${fromEpoch} or ${toEpoch}`);
    }

    const yearsDiff = (to.jd - from.jd) / 365.25;

    return {
      deltaRa: yearsDiff * PRECESSION_RATE_RA,
      deltaDec: yearsDiff * PRECESSION_RATE_DEC,
      yearsSinceEpoch: yearsDiff,
      sourceEpoch: fromEpoch,
      targetEpoch: toEpoch
    };
  }

  calculatePrecessionParamsForDate(
    date: Date,
    fromEpoch: EpochName = 'J2000'
  ): PrecessionParams {
    const from = this.epochs.get(fromEpoch);
    if (!from) {
      throw new Error(`Unknown epoch: ${fromEpoch}`);
    }

    const targetJd = julianDate(date);
    const yearsDiff = (targetJd - from.jd) / 365.25;
    const targetEpoch = this.dateToEpochName(date);

    return {
      deltaRa: yearsDiff * PRECESSION_RATE_RA,
      deltaDec: yearsDiff * PRECESSION_RATE_DEC,
      yearsSinceEpoch: yearsDiff,
      sourceEpoch: fromEpoch,
      targetEpoch
    };
  }

  applyPrecession(
    coord: EquatorialCoord,
    fromEpoch: EpochName,
    toEpoch: EpochName
  ): EquatorialCoord {
    const params = this.calculatePrecessionParams(fromEpoch, toEpoch);

    return {
      system: 'equatorial',
      ra: normalizeAngle(coord.ra + params.deltaRa),
      dec: Math.max(-90, Math.min(90, coord.dec + params.deltaDec)),
      epoch: toEpoch
    };
  }

  applyPrecessionForDate(
    coord: EquatorialCoord,
    date: Date,
    fromEpoch: EpochName = 'J2000'
  ): EquatorialCoord {
    const params = this.calculatePrecessionParamsForDate(date, fromEpoch);

    return {
      system: 'equatorial',
      ra: normalizeAngle(coord.ra + params.deltaRa),
      dec: Math.max(-90, Math.min(90, coord.dec + params.deltaDec)),
      epoch: params.targetEpoch
    };
  }

  getStarPositionAtEpoch(
    star: Star,
    targetEpoch: EpochName
  ): EquatorialCoord {
    const j2000Coord: EquatorialCoord = {
      system: 'equatorial',
      ra: star.raJ2000,
      dec: star.decJ2000,
      epoch: 'J2000'
    };

    return this.applyPrecession(j2000Coord, 'J2000', targetEpoch);
  }

  getStarPositionForDate(
    star: Star,
    date: Date
  ): EquatorialCoord {
    const j2000Coord: EquatorialCoord = {
      system: 'equatorial',
      ra: star.raJ2000,
      dec: star.decJ2000,
      epoch: 'J2000'
    };

    return this.applyPrecessionForDate(j2000Coord, date, 'J2000');
  }

  createStarPositionByEpoch(
    star: Star
  ): StarPositionByEpoch {
    const positions = {} as Record<EpochName, EquatorialCoord>;

    this.epochs.forEach((epoch, name) => {
      positions[name] = this.getStarPositionAtEpoch(star, name);
    });

    return {
      starId: star.id,
      name: star.name,
      chineseName: star.chineseName,
      magnitude: star.magnitude,
      positions
    };
  }

  getEpochComparison(
    star: Star,
    epochs: EpochName[]
  ): Array<{ epoch: EpochName; displayName: string; ra: number; dec: number }> {
    return epochs.map(epochName => {
      const epoch = this.epochs.get(epochName)!;
      const pos = this.getStarPositionAtEpoch(star, epochName);
      return {
        epoch: epochName,
        displayName: epoch.displayName,
        ra: pos.ra,
        dec: pos.dec
      };
    });
  }

  formatPositionForDisplay(coord: EquatorialCoord): {
    ra: string;
    dec: string;
  } {
    const raHours = coord.ra / 15;
    const raH = Math.floor(raHours);
    const raM = Math.floor((raHours - raH) * 60);
    const raS = ((raHours - raH) * 60 - raM) * 60;

    const decSign = coord.dec >= 0 ? '+' : '-';
    const decAbs = Math.abs(coord.dec);
    const decD = Math.floor(decAbs);
    const decM = Math.floor((decAbs - decD) * 60);

    return {
      ra: `${raH}h ${raM}m ${raS.toFixed(1)}s`,
      dec: `${decSign}${decD}° ${decM}'`
    };
  }

  getHistoricalPoleStar(date: Date): {
    starName: string;
    chineseName: string;
    ra: number;
    dec: number;
    distanceFromPole: number;
  } {
    const year = date.getUTCFullYear();

    if (year < -2000) {
      return {
        starName: 'Thuban',
        chineseName: '右枢',
        ra: 212.84,
        dec: 64.38,
        distanceFromPole: 25.6
      };
    } else if (year < 500) {
      return {
        starName: 'Kochab',
        chineseName: '帝星',
        ra: 222.89,
        dec: 74.16,
        distanceFromPole: 15.8
      };
    } else if (year < 1500) {
      return {
        starName: 'Polaris',
        chineseName: '勾陈一',
        ra: 37.95,
        dec: 88.76,
        distanceFromPole: 1.2
      };
    } else {
      return {
        starName: 'Polaris',
        chineseName: '勾陈一',
        ra: 37.95,
        dec: 89.26,
        distanceFromPole: 0.74
      };
    }
  }

  clearCache(): void {
    this.starCache.clear();
  }
}

export const precessionModel = new PrecessionModel();
