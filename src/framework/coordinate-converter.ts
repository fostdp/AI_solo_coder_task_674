// ============================================================================
// 天球坐标转换器
// Celestial Coordinate Converter
// ============================================================================

import type {
  CelestialCoord,
  EquatorialCoord,
  EclipticCoord,
  HorizontalCoord,
  CoordinateSystem,
  ConversionContext
} from '@shared/ancient-astronomy-types';

const DEG_TO_RAD = Math.PI / 180;
const RAD_TO_DEG = 180 / Math.PI;
const ECLIPTIC_OBLIQUITY = 23.4393;

export function normalizeAngle(degrees: number): number {
  let angle = degrees % 360;
  if (angle < 0) angle += 360;
  return angle;
}

export function julianDate(date: Date): number {
  const y = date.getUTCFullYear();
  const m = date.getUTCMonth() + 1;
  const d = date.getUTCDate() + date.getUTCHours() / 24 + date.getUTCMinutes() / 1440;

  const a = Math.floor((14 - m) / 12);
  const year = y + 4800 - a;
  const month = m + 12 * a - 3;

  return d + Math.floor((153 * month + 2) / 5) + 365 * year + Math.floor(year / 4)
       - Math.floor(year / 100) + Math.floor(year / 400) - 32045;
}

export function localSiderealTime(date: Date, longitude: number = 116.4): number {
  const jd = julianDate(date);
  const jd2000 = jd - 2451545.0;

  const gst = 280.46061837 + 360.98564736629 * jd2000;
  return normalizeAngle(gst + longitude);
}

export class CoordinateConverter {
  private context: ConversionContext;

  constructor(context: ConversionContext = {}) {
    this.context = {
      observerLon: 116.4,
      observerLat: 39.9,
      ...context
    };
  }

  setContext(context: Partial<ConversionContext>): void {
    this.context = { ...this.context, ...context };
  }

  convert(source: CelestialCoord, targetSystem: CoordinateSystem): CelestialCoord {
    if (source.system === targetSystem) {
      return source;
    }

    const equatorial = this.toEquatorial(source);

    switch (targetSystem) {
      case 'equatorial':
        return equatorial;
      case 'ecliptic':
        return this.equatorialToEcliptic(equatorial);
      case 'horizontal':
        return this.equatorialToHorizontal(equatorial);
      case 'galactic':
        return this.equatorialToGalactic(equatorial);
      default:
        throw new Error(`Unsupported target system: ${targetSystem}`);
    }
  }

  private toEquatorial(coord: CelestialCoord): EquatorialCoord {
    switch (coord.system) {
      case 'equatorial':
        return coord;
      case 'ecliptic':
        return this.eclipticToEquatorial(coord);
      case 'horizontal':
        return this.horizontalToEquatorial(coord);
      default:
        throw new Error(`Unsupported source system: ${(coord as CelestialCoord).system}`);
    }
  }

  equatorialToHorizontal(
    equatorial: EquatorialCoord
  ): HorizontalCoord {
    const { observerLon, observerLat, date } = this.context;
    if (!date || observerLon === undefined || observerLat === undefined) {
      throw new Error('Date and observer location required for horizontal conversion');
    }

    const lst = localSiderealTime(date, observerLon);
    const raRad = equatorial.ra * DEG_TO_RAD;
    const decRad = equatorial.dec * DEG_TO_RAD;
    const lstRad = lst * DEG_TO_RAD;
    const latRad = observerLat * DEG_TO_RAD;

    const ha = lstRad - raRad;

    const sinAlt = Math.sin(decRad) * Math.sin(latRad) + Math.cos(decRad) * Math.cos(latRad) * Math.cos(ha);
    const altitude = Math.asin(sinAlt) * RAD_TO_DEG;

    const cosAlt = Math.cos(altitude * DEG_TO_RAD);
    if (cosAlt < 0.0001) {
      return { system: 'horizontal', azimuth: 0, altitude };
    }

    let cosAz = (Math.sin(decRad) - Math.sin(latRad) * sinAlt) / (Math.cos(latRad) * cosAlt);
    cosAz = Math.max(-1, Math.min(1, cosAz));

    let azimuth = Math.acos(cosAz) * RAD_TO_DEG;

    if (Math.sin(ha) > 0) {
      azimuth = 360 - azimuth;
    }

    return { system: 'horizontal', azimuth, altitude };
  }

  horizontalToEquatorial(
    horizontal: HorizontalCoord
  ): EquatorialCoord {
    const { observerLon, observerLat, date } = this.context;
    if (!date || observerLon === undefined || observerLat === undefined) {
      throw new Error('Date and observer location required for equatorial conversion');
    }

    const lst = localSiderealTime(date, observerLon);
    const altRad = horizontal.altitude * DEG_TO_RAD;
    const azRad = horizontal.azimuth * DEG_TO_RAD;
    const latRad = observerLat * DEG_TO_RAD;
    const lstRad = lst * DEG_TO_RAD;

    const sinDec = Math.sin(altRad) * Math.sin(latRad) + Math.cos(altRad) * Math.cos(latRad) * Math.cos(azRad);
    const dec = Math.asin(sinDec) * RAD_TO_DEG;

    const cosDec = Math.cos(dec * DEG_TO_RAD);
    if (cosDec < 0.0001) {
      return { system: 'equatorial', ra: lst, dec };
    }

    const cosHa = (Math.sin(altRad) - Math.sin(latRad) * sinDec) / (Math.cos(latRad) * cosDec);
    const sinHa = Math.sin(azRad) * Math.cos(altRad) / cosDec;

    let ha = Math.atan2(sinHa, cosHa) * RAD_TO_DEG;
    const ra = normalizeAngle(lst - ha);

    return { system: 'equatorial', ra, dec };
  }

  equatorialToEcliptic(
    equatorial: EquatorialCoord
  ): EclipticCoord {
    const raRad = equatorial.ra * DEG_TO_RAD;
    const decRad = equatorial.dec * DEG_TO_RAD;
    const epsRad = ECLIPTIC_OBLIQUITY * DEG_TO_RAD;

    const sinLat = Math.sin(decRad) * Math.cos(epsRad) - Math.cos(decRad) * Math.sin(epsRad) * Math.sin(raRad);
    const lat = Math.asin(sinLat) * RAD_TO_DEG;

    const cosLat = Math.cos(lat * DEG_TO_RAD);
    const cosLon = (Math.cos(raRad) * Math.cos(decRad)) / cosLat;
    const sinLon = (Math.sin(raRad) * Math.cos(decRad) * Math.cos(epsRad) + Math.sin(decRad) * Math.sin(epsRad)) / cosLat;

    let lon = Math.atan2(sinLon, cosLon) * RAD_TO_DEG;
    lon = normalizeAngle(lon);

    return { system: 'ecliptic', lon, lat };
  }

  eclipticToEquatorial(
    ecliptic: EclipticCoord
  ): EquatorialCoord {
    const lonRad = ecliptic.lon * DEG_TO_RAD;
    const latRad = ecliptic.lat * DEG_TO_RAD;
    const epsRad = ECLIPTIC_OBLIQUITY * DEG_TO_RAD;

    const sinDec = Math.sin(latRad) * Math.cos(epsRad) + Math.cos(latRad) * Math.sin(epsRad) * Math.sin(lonRad);
    const dec = Math.asin(sinDec) * RAD_TO_DEG;

    const cosDec = Math.cos(dec * DEG_TO_RAD);
    const cosRa = (Math.cos(lonRad) * Math.cos(latRad)) / cosDec;
    const sinRa = (Math.sin(lonRad) * Math.cos(latRad) * Math.cos(epsRad) - Math.sin(latRad) * Math.sin(epsRad)) / cosDec;

    let ra = Math.atan2(sinRa, cosRa) * RAD_TO_DEG;
    ra = normalizeAngle(ra);

    return { system: 'equatorial', ra, dec };
  }

  equatorialToGalactic(
    equatorial: EquatorialCoord
  ): CelestialCoord {
    const raRad = equatorial.ra * DEG_TO_RAD;
    const decRad = equatorial.dec * DEG_TO_RAD;

    const raNGP = 192.85948 * DEG_TO_RAD;
    const decNGP = 27.12825 * DEG_TO_RAD;
    const l0 = 122.93192 * DEG_TO_RAD;

    const sinB = Math.sin(decRad) * Math.sin(decNGP) + Math.cos(decRad) * Math.cos(decNGP) * Math.cos(raRad - raNGP);
    const b = Math.asin(sinB) * RAD_TO_DEG;

    const cosB = Math.cos(b * DEG_TO_RAD);
    const cosL = (Math.sin(decRad) - Math.sin(decNGP) * sinB) / (Math.cos(decNGP) * cosB);
    let l = Math.acos(Math.max(-1, Math.min(1, cosL))) * RAD_TO_DEG;

    if (Math.sin(raRad - raNGP) > 0) {
      l = 360 - l;
    }

    l = normalizeAngle(l + l0 * RAD_TO_DEG);

    return { system: 'galactic', lon: l, lat: b } as unknown as EclipticCoord;
  }
}
