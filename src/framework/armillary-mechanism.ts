// ============================================================================
// 浑仪机械传动模型 - 实现环圈联动
// Armillary Sphere Mechanism - Ring Linkage Implementation
// ============================================================================

import type {
  ArmillaryMechanism,
  RingRotation,
  GearLinkage,
  RingId
} from '@shared/ancient-astronomy-types';

import { localSiderealTime, normalizeAngle } from './coordinate-converter';

const RING_DEFINITIONS: Record<RingId, {
  name: string;
  chineseName: string;
  baseVelocity: number;
  driveSource: RingId | null;
}> = {
  meridian: {
    name: 'Meridian Ring',
    chineseName: '子午环',
    baseVelocity: 360.9856,
    driveSource: null
  },
  equatorial: {
    name: 'Equatorial Ring',
    chineseName: '赤道环',
    baseVelocity: 360.9856,
    driveSource: 'meridian'
  },
  ecliptic: {
    name: 'Ecliptic Ring',
    chineseName: '黄道环',
    baseVelocity: 0.9856,
    driveSource: 'equatorial'
  },
  sightingTube: {
    name: 'Sighting Tube',
    chineseName: '窥管',
    baseVelocity: 0,
    driveSource: 'equatorial'
  },
  horizon: {
    name: 'Horizon Ring',
    chineseName: '地平环',
    baseVelocity: 0,
    driveSource: null
  }
};

export class ArmillarySphereMechanism {
  private mechanism: ArmillaryMechanism;
  private observerLongitude: number;
  private observerLatitude: number;

  constructor(
    initialDate: Date = new Date(),
    observerLongitude: number = 116.4,
    observerLatitude: number = 39.9
  ) {
    this.observerLongitude = observerLongitude;
    this.observerLatitude = observerLatitude;
    this.mechanism = this.createInitialMechanism(initialDate);
  }

  private createInitialMechanism(date: Date): ArmillaryMechanism {
    const lst = localSiderealTime(date, this.observerLongitude);
    const dayOfYear = this.getDayOfYear(date);

    const rings: Record<string, RingRotation> = {};

    rings['meridian'] = {
      ringId: 'meridian',
      ringName: '子午环',
      angle: normalizeAngle(lst + 180),
      angularVelocity: RING_DEFINITIONS.meridian.baseVelocity,
      driveRatio: 1.0
    };

    rings['equatorial'] = {
      ringId: 'equatorial',
      ringName: '赤道环',
      angle: normalizeAngle(lst),
      angularVelocity: RING_DEFINITIONS.equatorial.baseVelocity,
      driveRatio: 1.0
    };

    rings['ecliptic'] = {
      ringId: 'ecliptic',
      ringName: '黄道环',
      angle: normalizeAngle((dayOfYear / 365.25) * 360),
      angularVelocity: RING_DEFINITIONS.ecliptic.baseVelocity,
      driveRatio: 1 / 366.25
    };

    rings['sightingTube'] = {
      ringId: 'sightingTube',
      ringName: '窥管',
      angle: normalizeAngle(180 - lst),
      angularVelocity: -RING_DEFINITIONS.equatorial.baseVelocity,
      driveRatio: -1.0
    };

    rings['horizon'] = {
      ringId: 'horizon',
      ringName: '地平环',
      angle: 0,
      angularVelocity: 0,
      driveRatio: 0
    };

    const linkages: GearLinkage[] = [
      {
        sourceRing: 'meridian',
        targetRing: 'equatorial',
        ratio: 1.0,
        type: 'direct',
        sourceAngle: rings['meridian'].angle,
        targetAngle: rings['equatorial'].angle
      },
      {
        sourceRing: 'equatorial',
        targetRing: 'ecliptic',
        ratio: 1 / 366.25,
        type: 'differential',
        sourceAngle: rings['equatorial'].angle,
        targetAngle: rings['ecliptic'].angle
      },
      {
        sourceRing: 'equatorial',
        targetRing: 'sightingTube',
        ratio: -1.0,
        type: 'compound',
        sourceAngle: rings['equatorial'].angle,
        targetAngle: rings['sightingTube'].angle
      }
    ];

    return {
      rings,
      linkages,
      referenceDate: date,
      targetRa: 0,
      targetDec: 0
    };
  }

  private getDayOfYear(date: Date): number {
    const start = new Date(date.getFullYear(), 0, 0);
    const diff = date.getTime() - start.getTime();
    const oneDay = 1000 * 60 * 60 * 24;
    return Math.floor(diff / oneDay);
  }

  update(date: Date): ArmillaryMechanism {
    const lst = localSiderealTime(date, this.observerLongitude);
    const dayOfYear = this.getDayOfYear(date);

    this.mechanism.rings['meridian'].angle = normalizeAngle(lst + 180);
    this.mechanism.rings['equatorial'].angle = normalizeAngle(lst);
    this.mechanism.rings['ecliptic'].angle = normalizeAngle((dayOfYear / 365.25) * 360);

    const { targetRa } = this.mechanism;
    this.mechanism.rings['sightingTube'].angle = normalizeAngle(targetRa - lst + 180);

    this.mechanism.linkages.forEach(linkage => {
      const sourceRing = this.mechanism.rings[linkage.sourceRing];
      const targetRing = this.mechanism.rings[linkage.targetRing];
      if (sourceRing) linkage.sourceAngle = sourceRing.angle;
      if (targetRing) linkage.targetAngle = targetRing.angle;
    });

    this.mechanism.referenceDate = date;

    return this.mechanism;
  }

  setTarget(ra: number, dec: number): void {
    this.mechanism.targetRa = ra;
    this.mechanism.targetDec = dec;

    const lst = localSiderealTime(this.mechanism.referenceDate, this.observerLongitude);
    this.mechanism.rings['sightingTube'].angle = normalizeAngle(ra - lst + 180);
  }

  getRingAngle(ringId: RingId): number {
    return this.mechanism.rings[ringId]?.angle ?? 0;
  }

  getRingAngles(): Record<RingId, number> {
    return {
      meridian: this.mechanism.rings['meridian'].angle,
      equatorial: this.mechanism.rings['equatorial'].angle,
      ecliptic: this.mechanism.rings['ecliptic'].angle,
      sightingTube: this.mechanism.rings['sightingTube'].angle,
      horizon: this.mechanism.rings['horizon'].angle
    };
  }

  getLinkages(): GearLinkage[] {
    return this.mechanism.linkages;
  }

  getMechanism(): ArmillaryMechanism {
    return this.mechanism;
  }

  calculateRingDrivenAngle(
    sourceRing: RingId,
    targetRing: RingId,
    sourceAngle: number
  ): number {
    const linkage = this.mechanism.linkages.find(
      l => l.sourceRing === sourceRing && l.targetRing === targetRing
    );

    if (!linkage) return sourceAngle;

    return normalizeAngle(sourceAngle * linkage.ratio);
  }

  getHistoricalMechanism(style: 'han' | 'tang' | 'song' | 'yuan' | 'ming'): {
    rings: string[];
    description: string;
    complexity: number;
  } {
    const styles: Record<string, { rings: string[]; description: string; complexity: number }> = {
      han: {
        rings: ['赤道环', '黄道环', '子午环'],
        description: '汉代浑仪 - 三重环结构，基本观测功能',
        complexity: 1
      },
      tang: {
        rings: ['赤道环', '黄道环', '子午环', '地平环', '窥管'],
        description: '唐代浑仪 - 李淳风设计，增加三辰仪',
        complexity: 2
      },
      song: {
        rings: ['赤道环', '黄道环', '子午环', '地平环', '窥管', '白道环'],
        description: '宋代浑仪 - 苏颂设计，水运仪象台',
        complexity: 3
      },
      yuan: {
        rings: ['赤道环', '黄道环', '子午环', '地平环', '窥管'],
        description: '元代简仪 - 郭守敬简化设计',
        complexity: 2
      },
      ming: {
        rings: ['赤道环', '黄道环', '子午环', '地平环', '窥管', '白道环'],
        description: '明代浑仪 - 南京紫金山天文台古仪',
        complexity: 3
      }
    };

    return styles[style] || styles['song'];
  }

  getRingRelativeMotion(ring1: RingId, ring2: RingId): {
    relativeAngle: number;
    relativeVelocity: number;
  } {
    const r1 = this.mechanism.rings[ring1];
    const r2 = this.mechanism.rings[ring2];

    if (!r1 || !r2) {
      return { relativeAngle: 0, relativeVelocity: 0 };
    }

    return {
      relativeAngle: normalizeAngle(r1.angle - r2.angle),
      relativeVelocity: r1.angularVelocity - r2.angularVelocity
    };
  }

  setObserverLocation(longitude: number, latitude: number): void {
    this.observerLongitude = longitude;
    this.observerLatitude = latitude;
  }

  getObserverLocation(): { longitude: number; latitude: number } {
    return {
      longitude: this.observerLongitude,
      latitude: this.observerLatitude
    };
  }

  getMechanismInfo(): {
    ringCount: number;
    linkageCount: number;
    totalGearRatio: number;
    observerLocation: { longitude: number; latitude: number };
  } {
    return {
      ringCount: Object.keys(this.mechanism.rings).length,
      linkageCount: this.mechanism.linkages.length,
      totalGearRatio: this.mechanism.linkages.reduce((acc, l) => acc * l.ratio, 1),
      observerLocation: {
        longitude: this.observerLongitude,
        latitude: this.observerLatitude
      }
    };
  }
}

export function createArmillaryMechanism(
  date: Date,
  longitude: number = 116.4,
  latitude: number = 39.9
): ArmillarySphereMechanism {
  return new ArmillarySphereMechanism(date, longitude, latitude);
}
