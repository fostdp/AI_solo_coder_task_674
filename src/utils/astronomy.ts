import type { Star, Planet, ArmillaryRotation, StarPosition, PlanetPosition } from '@shared/types';

const DEG_TO_RAD = Math.PI / 180;
const RAD_TO_DEG = 180 / Math.PI;
const ECLIPTIC_OBLIQUITY = 23.4393;
const SIDEREAL_DAY = 23.9344699;
const PRECESSION_RATE_RA = 0.01396;
const PRECESSION_RATE_DEC = 0.00858;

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

export function equatorialToHorizontal(
  ra: number,
  dec: number,
  lst: number,
  latitude: number = 39.9
): { azimuth: number; altitude: number } {
  const raRad = ra * DEG_TO_RAD;
  const decRad = dec * DEG_TO_RAD;
  const lstRad = lst * DEG_TO_RAD;
  const latRad = latitude * DEG_TO_RAD;
  
  const ha = lstRad - raRad;
  
  const sinAlt = Math.sin(decRad) * Math.sin(latRad) + Math.cos(decRad) * Math.cos(latRad) * Math.cos(ha);
  const altitude = Math.asin(sinAlt) * RAD_TO_DEG;
  
  const cosAlt = Math.cos(altitude * DEG_TO_RAD);
  if (cosAlt < 0.0001) {
    return { azimuth: 0, altitude };
  }
  
  let cosAz = (Math.sin(decRad) - Math.sin(latRad) * sinAlt) / (Math.cos(latRad) * cosAlt);
  cosAz = Math.max(-1, Math.min(1, cosAz));
  
  let azimuth = Math.acos(cosAz) * RAD_TO_DEG;
  
  if (Math.sin(ha) > 0) {
    azimuth = 360 - azimuth;
  }
  
  return { azimuth, altitude };
}

export function eclipticToEquatorial(lon: number, lat: number = 0): { ra: number; dec: number } {
  const lonRad = lon * DEG_TO_RAD;
  const latRad = lat * DEG_TO_RAD;
  const epsRad = ECLIPTIC_OBLIQUITY * DEG_TO_RAD;
  
  const sinDec = Math.sin(latRad) * Math.cos(epsRad) + Math.cos(latRad) * Math.sin(epsRad) * Math.sin(lonRad);
  const dec = Math.asin(sinDec) * RAD_TO_DEG;
  
  const cosDec = Math.cos(dec * DEG_TO_RAD);
  const cosRa = (Math.cos(lonRad) * Math.cos(latRad)) / cosDec;
  const sinRa = (Math.sin(lonRad) * Math.cos(latRad) * Math.cos(epsRad) - Math.sin(latRad) * Math.sin(epsRad)) / cosDec;
  
  let ra = Math.atan2(sinRa, cosRa) * RAD_TO_DEG;
  ra = normalizeAngle(ra);
  
  return { ra, dec };
}

export function calculatePlanetPosition(
  planet: Planet,
  date: Date,
  centerX: number,
  centerY: number,
  scale: number
): PlanetPosition {
  const jd = julianDate(date);
  const daysSinceEpoch = jd - 2451545.0;
  
  const meanAnomaly = normalizeAngle((360 * daysSinceEpoch) / planet.orbitalPeriod);
  const eccentricAnomaly = solveKeplerEquation(meanAnomaly, 0.08);
  
  const trueAnomaly = 2 * Math.atan2(
    Math.sqrt(1 + 0.08) * Math.sin(eccentricAnomaly * DEG_TO_RAD / 2),
    Math.sqrt(1 - 0.08) * Math.cos(eccentricAnomaly * DEG_TO_RAD / 2)
  ) * RAD_TO_DEG;
  
  const distance = planet.meanDistance * (1 - 0.08 * Math.cos(eccentricAnomaly * DEG_TO_RAD));
  
  const orbitalPlaneLon = normalizeAngle(trueAnomaly + planet.inclination * 0.5);
  
  const { ra, dec } = eclipticToEquatorial(orbitalPlaneLon, planet.inclination * 0.3);
  
  const lst = localSiderealTime(date);
  const { azimuth, altitude } = equatorialToHorizontal(ra, dec, lst);
  
  const altRad = altitude * DEG_TO_RAD;
  const azRad = azimuth * DEG_TO_RAD;
  
  const projectedRadius = Math.cos(altRad) * scale * 0.8;
  const x = centerX + projectedRadius * Math.sin(azRad);
  const y = centerY - projectedRadius * Math.cos(azRad) * Math.cos(30 * DEG_TO_RAD);
  
  return {
    x,
    y,
    ra,
    dec,
    magnitude: -1.5 + planet.meanDistance * 0.3,
    chineseName: planet.chineseName,
    orbitalPhase: meanAnomaly
  };
}

function solveKeplerEquation(meanAnomaly: number, eccentricity: number): number {
  let e = meanAnomaly * DEG_TO_RAD;
  const m = meanAnomaly * DEG_TO_RAD;
  
  for (let i = 0; i < 10; i++) {
    e = e - (e - eccentricity * Math.sin(e) - m) / (1 - eccentricity * Math.cos(e));
  }
  
  return e * RAD_TO_DEG;
}

export function calculatePrecession(date: Date): { deltaRa: number; deltaDec: number } {
  const jd = julianDate(date);
  const jd2000 = 2451545.0;
  const yearsSince2000 = (jd - jd2000) / 365.25;
  
  const deltaRa = yearsSince2000 * PRECESSION_RATE_RA;
  const deltaDec = yearsSince2000 * PRECESSION_RATE_DEC;
  
  return { deltaRa, deltaDec };
}

export function applyPrecession(ra: number, dec: number, date: Date): { ra: number; dec: number } {
  const { deltaRa, deltaDec } = calculatePrecession(date);
  return {
    ra: normalizeAngle(ra + deltaRa),
    dec: Math.max(-90, Math.min(90, dec + deltaDec))
  };
}

export function calculateStarPosition(
  star: Star,
  date: Date,
  centerX: number,
  centerY: number,
  scale: number
): StarPosition {
  const { ra: precessedRa, dec: precessedDec } = applyPrecession(star.ra, star.dec, date);
  const lst = localSiderealTime(date);
  const { azimuth, altitude } = equatorialToHorizontal(precessedRa, precessedDec, lst);
  
  const altRad = altitude * DEG_TO_RAD;
  const azRad = azimuth * DEG_TO_RAD;
  
  const projectedRadius = Math.cos(altRad) * scale * 0.8;
  const x = centerX + projectedRadius * Math.sin(azRad);
  const y = centerY - projectedRadius * Math.cos(azRad) * Math.cos(30 * DEG_TO_RAD);
  
  return {
    x,
    y,
    ra: precessedRa,
    dec: precessedDec,
    magnitude: star.magnitude,
    chineseName: star.chineseName
  };
}

export function calculateArmillaryRotation(
  date: Date,
  targetRa: number = 0,
  targetDec: number = 0
): ArmillaryRotation {
  const lst = localSiderealTime(date);
  const hours = date.getHours();
  const minutes = date.getMinutes();
  const dayOfYear = getDayOfYear(date);
  
  const equatorialRing = normalizeAngle(lst);
  const eclipticRing = normalizeAngle((dayOfYear / 365.25) * 360);
  const meridianRing = normalizeAngle(lst + 180);
  const sightingTube = normalizeAngle(targetRa - lst + 180);
  
  return {
    equatorialRing,
    eclipticRing,
    meridianRing,
    sightingTube
  };
}

function getDayOfYear(date: Date): number {
  const start = new Date(date.getFullYear(), 0, 0);
  const diff = date.getTime() - start.getTime();
  const oneDay = 1000 * 60 * 60 * 24;
  return Math.floor(diff / oneDay);
}

export function generateStarChartData(
  stars: Array<{ id: number; name: string; chineseName: string; ra: number; dec: number; magnitude: number }>,
  planets: Array<{ id: number; name: string; chineseName: string; orbitalPeriod: number; meanDistance: number; inclination: number }>,
  date: Date,
  longitude: number = 116.4,
  latitude: number = 39.9
): import('@shared/types').StarChartData {
  const lst = localSiderealTime(date, longitude);
  const { deltaRa, deltaDec } = calculatePrecession(date);
  
  const starChartEntries: import('@shared/types').StarChartEntry[] = stars.map(star => {
    const { ra: precessedRa, dec: precessedDec } = applyPrecession(star.ra, star.dec, date);
    const { azimuth, altitude } = equatorialToHorizontal(precessedRa, precessedDec, lst, latitude);
    
    return {
      starId: star.id,
      name: star.name,
      chineseName: star.chineseName,
      ra: star.ra,
      dec: star.dec,
      precessedRa,
      precessedDec,
      magnitude: star.magnitude,
      azimuth,
      altitude
    };
  });
  
  const planetChartEntries: import('@shared/types').PlanetChartEntry[] = planets.map(planet => {
    const jd = julianDate(date);
    const daysSinceEpoch = jd - 2451545.0;
    const meanAnomaly = normalizeAngle((360 * daysSinceEpoch) / planet.orbitalPeriod);
    const eccentricAnomaly = solveKeplerEquation(meanAnomaly, 0.08);
    const trueAnomaly = 2 * Math.atan2(
      Math.sqrt(1 + 0.08) * Math.sin(eccentricAnomaly * DEG_TO_RAD / 2),
      Math.sqrt(1 - 0.08) * Math.cos(eccentricAnomaly * DEG_TO_RAD / 2)
    ) * RAD_TO_DEG;
    const orbitalPlaneLon = normalizeAngle(trueAnomaly + planet.inclination * 0.5);
    const { ra, dec } = eclipticToEquatorial(orbitalPlaneLon, planet.inclination * 0.3);
    const { azimuth, altitude } = equatorialToHorizontal(ra, dec, lst, latitude);
    
    return {
      planetId: planet.id,
      name: planet.name,
      chineseName: planet.chineseName,
      ra,
      dec,
      magnitude: -1.5 + planet.meanDistance * 0.3,
      azimuth,
      altitude,
      orbitalPhase: meanAnomaly
    };
  });
  
  return {
    stars: starChartEntries,
    planets: planetChartEntries,
    observationTime: date.toISOString(),
    precessionDeltaRa: deltaRa,
    precessionDeltaDec: deltaDec
  };
}

export function generateFillerStars(count: number): Array<{ ra: number; dec: number; magnitude: number; chineseName: string }> {
  const stars: Array<{ ra: number; dec: number; magnitude: number; chineseName: string }> = [];
  
  for (let i = 0; i < count; i++) {
    const ra = Math.random() * 360;
    const dec = (Math.random() * 120) - 60;
    const magnitude = 3 + Math.random() * 4;
    
    stars.push({
      ra,
      dec,
      magnitude,
      chineseName: ''
    });
  }
  
  return stars;
}
