import type { Database } from 'sql.js';
import type { Star, Planet, StarChartData } from '@shared/ancient-astronomy-types';

const MANSION_GROUP_RANGES: Record<string, [number, number]> = {
  east: [1, 7],
  north: [8, 14],
  west: [15, 21],
  south: [22, 28]
};

export class StarsRepository {
  private db: Database;

  constructor(db: Database) {
    this.db = db;
  }

  findAll(): Star[] {
    const result = this.db.exec(`
      SELECT id, name, chinese_name, ra_j2000, dec_j2000, magnitude, spectral_type
      FROM stars
      ORDER BY magnitude ASC
    `);

    if (result.length === 0) return [];

    const rows = result[0].values;
    return rows.map(row => ({
      id: row[0] as number,
      name: row[1] as string,
      chineseName: row[2] as string,
      raJ2000: row[3] as number,
      decJ2000: row[4] as number,
      magnitude: row[5] as number,
      spectralType: row[6] as string
    }));
  }

  findById(id: number): Star | null {
    const stmt = this.db.prepare(`
      SELECT id, name, chinese_name, ra_j2000, dec_j2000, magnitude, spectral_type
      FROM stars WHERE id = ?
    `);
    stmt.bind([id]);

    if (!stmt.step()) {
      stmt.free();
      return null;
    }

    const row = stmt.getAsObject() as any;
    stmt.free();

    return {
      id: row.id,
      name: row.name,
      chineseName: row.chinese_name,
      raJ2000: row.ra_j2000,
      decJ2000: row.dec_j2000,
      magnitude: row.magnitude,
      spectralType: row.spectral_type
    };
  }

  findPositionsByEpoch(epoch: string): Array<{
    starId: number;
    name: string;
    chineseName: string;
    epoch: string;
    ra: number;
    dec: number;
    magnitude: number;
  }> {
    const result = this.db.exec(`
      SELECT s.id, s.name, s.chinese_name, spe.epoch, spe.ra, spe.dec, s.magnitude
      FROM star_positions_by_epoch spe
      JOIN stars s ON s.id = spe.star_id
      WHERE spe.epoch = ?
      ORDER BY s.magnitude ASC
    `, [epoch]);

    if (result.length === 0) return [];

    const rows = result[0].values;
    return rows.map(row => ({
      starId: row[0] as number,
      name: row[1] as string,
      chineseName: row[2] as string,
      epoch: row[3] as string,
      ra: row[4] as number,
      dec: row[5] as number,
      magnitude: row[6] as number
    }));
  }

  getAllEpochs(): string[] {
    const result = this.db.exec(`
      SELECT DISTINCT epoch FROM star_positions_by_epoch ORDER BY epoch
    `);

    if (result.length === 0) return [];

    return result[0].values.map(row => row[0] as string);
  }
}

export class PlanetsRepository {
  private db: Database;

  constructor(db: Database) {
    this.db = db;
  }

  findAll(): Planet[] {
    const result = this.db.exec(`
      SELECT id, name, chinese_name, orbital_period, mean_distance, inclination
      FROM planets
      ORDER BY mean_distance ASC
    `);

    if (result.length === 0) return [];

    const rows = result[0].values;
    return rows.map(row => ({
      id: row[0] as number,
      name: row[1] as string,
      chineseName: row[2] as string,
      orbitalPeriod: row[3] as number,
      meanDistance: row[4] as number,
      inclination: row[5] as number
    }));
  }

  findById(id: number): Planet | null {
    const stmt = this.db.prepare(`
      SELECT id, name, chinese_name, orbital_period, mean_distance, inclination
      FROM planets WHERE id = ?
    `);
    stmt.bind([id]);

    if (!stmt.step()) {
      stmt.free();
      return null;
    }

    const row = stmt.getAsObject() as any;
    stmt.free();

    return {
      id: row.id,
      name: row.name,
      chineseName: row.chinese_name,
      orbitalPeriod: row.orbital_period,
      meanDistance: row.mean_distance,
      inclination: row.inclination
    };
  }
}

export class StarChartsRepository {
  private db: Database;

  constructor(db: Database) {
    this.db = db;
  }

  findAll(): Array<{
    id: number;
    name: string;
    observationTime: string;
    epoch: string;
    observerLon: number;
    observerLat: number;
    starChartData: StarChartData;
    note?: string;
    createdAt: string;
  }> {
    const result = this.db.exec(`
      SELECT id, name, observation_time, epoch, observer_lon, observer_lat, star_chart_data, note, created_at
      FROM snapshots
      ORDER BY created_at DESC
    `);

    if (result.length === 0) return [];

    const rows = result[0].values;
    return rows.map(row => {
      let starChartData: StarChartData;
      try {
        starChartData = JSON.parse(row[6] as string);
      } catch {
        starChartData = {
          name: row[1] as string,
          observationTime: row[2] as string,
          epoch: row[3] as any,
          observerLocation: { lon: row[4] as number, lat: row[5] as number },
          stars: [],
          planets: [],
          precession: {
            deltaRa: 0,
            deltaDec: 0,
            yearsSinceEpoch: 0,
            sourceEpoch: 'J2000',
            targetEpoch: row[3] as any
          },
          mechanism: {
            rings: {},
            linkages: [],
            referenceDate: new Date(),
            targetRa: 0,
            targetDec: 0
          }
        };
      }

      return {
        id: row[0] as number,
        name: row[1] as string,
        observationTime: row[2] as string,
        epoch: row[3] as string,
        observerLon: row[4] as number,
        observerLat: row[5] as number,
        starChartData,
        note: row[7] as string | undefined,
        createdAt: row[8] as string
      };
    });
  }

  findById(id: number): {
    id: number;
    name: string;
    observationTime: string;
    epoch: string;
    observerLon: number;
    observerLat: number;
    starChartData: StarChartData;
    note?: string;
    createdAt: string;
  } | null {
    const stmt = this.db.prepare(`
      SELECT id, name, observation_time, epoch, observer_lon, observer_lat, star_chart_data, note, created_at
      FROM snapshots WHERE id = ?
    `);
    stmt.bind([id]);

    if (!stmt.step()) {
      stmt.free();
      return null;
    }

    const row = stmt.getAsObject() as any;
    stmt.free();

    let starChartData: StarChartData;
    try {
      starChartData = JSON.parse(row.star_chart_data);
    } catch {
      starChartData = {
        name: row.name,
        observationTime: row.observation_time,
        epoch: row.epoch,
        observerLocation: { lon: row.observer_lon, lat: row.observer_lat },
        stars: [],
        planets: [],
        precession: {
          deltaRa: 0,
          deltaDec: 0,
          yearsSinceEpoch: 0,
          sourceEpoch: 'J2000',
          targetEpoch: row.epoch
        },
        mechanism: {
          rings: {},
          linkages: [],
          referenceDate: new Date(),
          targetRa: 0,
          targetDec: 0
        }
      };
    }

    return {
      id: row.id,
      name: row.name,
      observationTime: row.observation_time,
      epoch: row.epoch,
      observerLon: row.observer_lon,
      observerLat: row.observer_lat,
      starChartData,
      note: row.note ?? undefined,
      createdAt: row.created_at
    };
  }

  create(data: {
    name: string;
    observationTime: string;
    epoch: string;
    observerLon: number;
    observerLat: number;
    starChartData: StarChartData;
    note?: string;
  }): { id: number } & typeof data {
    const starChartDataJson = JSON.stringify(data.starChartData);

    const stmt = this.db.prepare(`
      INSERT INTO snapshots (
        name, observation_time, epoch, observer_lon, observer_lat, star_chart_data, note
      ) VALUES (?, ?, ?, ?, ?, ?, ?)
    `);

    stmt.run([
      data.name,
      data.observationTime,
      data.epoch,
      data.observerLon,
      data.observerLat,
      starChartDataJson,
      data.note ?? null
    ]);
    stmt.free();

    const idResult = this.db.exec('SELECT last_insert_rowid() as id');
    const id = idResult[0].values[0][0] as number;

    return {
      id,
      ...data
    };
  }

  delete(id: number): boolean {
    const stmt = this.db.prepare('DELETE FROM snapshots WHERE id = ?');
    stmt.run([id]);
    stmt.free();

    const changes = this.db.exec('SELECT changes() as changes')[0].values[0][0] as number;
    return changes > 0;
  }
}

export interface TwentyEightMansion {
  id: number;
  name: string;
  chineseName: string;
  symbol: string | null;
  rightAscension: number;
  declination: number;
  extentRa: number;
  description: string | null;
  associatedConstellation: string | null;
}

export class TwentyEightMansionsRepository {
  private db: Database;

  constructor(db: Database) {
    this.db = db;
  }

  getAll(): TwentyEightMansion[] {
    const result = this.db.exec(`
      SELECT id, name, chinese_name, symbol, right_ascension, declination, extent_ra, description, associated_constellation
      FROM twenty_eight_mansions
      ORDER BY id ASC
    `);

    if (result.length === 0) return [];

    const rows = result[0].values;
    return rows.map(row => ({
      id: row[0] as number,
      name: row[1] as string,
      chineseName: row[2] as string,
      symbol: row[3] as string | null,
      rightAscension: row[4] as number,
      declination: row[5] as number,
      extentRa: row[6] as number,
      description: row[7] as string | null,
      associatedConstellation: row[8] as string | null
    }));
  }

  getById(id: number): TwentyEightMansion | null {
    const stmt = this.db.prepare(`
      SELECT id, name, chinese_name, symbol, right_ascension, declination, extent_ra, description, associated_constellation
      FROM twenty_eight_mansions WHERE id = ?
    `);
    stmt.bind([id]);

    if (!stmt.step()) {
      stmt.free();
      return null;
    }

    const row = stmt.getAsObject() as any;
    stmt.free();

    return {
      id: row.id,
      name: row.name,
      chineseName: row.chinese_name,
      symbol: row.symbol,
      rightAscension: row.right_ascension,
      declination: row.declination,
      extentRa: row.extent_ra,
      description: row.description,
      associatedConstellation: row.associated_constellation
    };
  }

  getByMansionGroup(group: 'east' | 'north' | 'west' | 'south'): TwentyEightMansion[] {
    const range = MANSION_GROUP_RANGES[group];

    const result = this.db.exec(`
      SELECT id, name, chinese_name, symbol, right_ascension, declination, extent_ra, description, associated_constellation
      FROM twenty_eight_mansions
      WHERE id >= ? AND id <= ?
      ORDER BY id ASC
    `, [range[0], range[1]]);

    if (result.length === 0) return [];

    const rows = result[0].values;
    return rows.map(row => ({
      id: row[0] as number,
      name: row[1] as string,
      chineseName: row[2] as string,
      symbol: row[3] as string | null,
      rightAscension: row[4] as number,
      declination: row[5] as number,
      extentRa: row[6] as number,
      description: row[7] as string | null,
      associatedConstellation: row[8] as string | null
    }));
  }
}

export interface SolarTerm {
  id: number;
  name: string;
  chineseName: string;
  angle: number;
  approximateMonth: number | null;
  approximateDay: number | null;
  description: string | null;
}

export class SolarTermsRepository {
  private db: Database;

  constructor(db: Database) {
    this.db = db;
  }

  getAll(): SolarTerm[] {
    const result = this.db.exec(`
      SELECT id, name, chinese_name, angle, approximate_month, approximate_day, description
      FROM solar_terms
      ORDER BY angle ASC
    `);

    if (result.length === 0) return [];

    const rows = result[0].values;
    return rows.map(row => ({
      id: row[0] as number,
      name: row[1] as string,
      chineseName: row[2] as string,
      angle: row[3] as number,
      approximateMonth: row[4] as number | null,
      approximateDay: row[5] as number | null,
      description: row[6] as string | null
    }));
  }

  getById(id: number): SolarTerm | null {
    const stmt = this.db.prepare(`
      SELECT id, name, chinese_name, angle, approximate_month, approximate_day, description
      FROM solar_terms WHERE id = ?
    `);
    stmt.bind([id]);

    if (!stmt.step()) {
      stmt.free();
      return null;
    }

    const row = stmt.getAsObject() as any;
    stmt.free();

    return {
      id: row.id,
      name: row.name,
      chineseName: row.chinese_name,
      angle: row.angle,
      approximateMonth: row.approximate_month,
      approximateDay: row.approximate_day,
      description: row.description
    };
  }

  getByMonth(month: number): SolarTerm[] {
    const result = this.db.exec(`
      SELECT id, name, chinese_name, angle, approximate_month, approximate_day, description
      FROM solar_terms
      WHERE approximate_month = ?
      ORDER BY angle ASC
    `, [month]);

    if (result.length === 0) return [];

    const rows = result[0].values;
    return rows.map(row => ({
      id: row[0] as number,
      name: row[1] as string,
      chineseName: row[2] as string,
      angle: row[3] as number,
      approximateMonth: row[4] as number | null,
      approximateDay: row[5] as number | null,
      description: row[6] as string | null
    }));
  }

  getCurrentTerm(dayOfYear: number): SolarTerm | null {
    const allTerms = this.getAll();

    if (allTerms.length === 0) return null;

    const DAYS_IN_MONTHS = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];

    const termsWithDayOfYear = allTerms
      .filter(t => t.approximateMonth != null && t.approximateDay != null)
      .map(t => ({
        term: t,
        termDayOfYear: (DAYS_IN_MONTHS[t.approximateMonth! - 1] ?? 0) + t.approximateDay!
      }));

    termsWithDayOfYear.sort((a, b) => a.termDayOfYear - b.termDayOfYear);

    let current: SolarTerm | null = null;
    for (const item of termsWithDayOfYear) {
      if (item.termDayOfYear <= dayOfYear) {
        current = item.term;
      } else {
        break;
      }
    }

    if (current === null && termsWithDayOfYear.length > 0) {
      current = termsWithDayOfYear[termsWithDayOfYear.length - 1].term;
    }

    return current;
  }
}

export interface StarOfficial {
  id: number;
  name: string;
  chineseName: string;
  mansionId: number | null;
  starCount: number | null;
  rightAscension: number | null;
  declination: number | null;
  description: string | null;
}

export class StarOfficialsRepository {
  private db: Database;

  constructor(db: Database) {
    this.db = db;
  }

  getAll(): StarOfficial[] {
    const result = this.db.exec(`
      SELECT id, name, chinese_name, mansion_id, star_count, right_ascension, declination, description
      FROM star_officials
      ORDER BY id ASC
    `);

    if (result.length === 0) return [];

    const rows = result[0].values;
    return rows.map(row => ({
      id: row[0] as number,
      name: row[1] as string,
      chineseName: row[2] as string,
      mansionId: row[3] as number | null,
      starCount: row[4] as number | null,
      rightAscension: row[5] as number | null,
      declination: row[6] as number | null,
      description: row[7] as string | null
    }));
  }

  getById(id: number): StarOfficial | null {
    const stmt = this.db.prepare(`
      SELECT id, name, chinese_name, mansion_id, star_count, right_ascension, declination, description
      FROM star_officials WHERE id = ?
    `);
    stmt.bind([id]);

    if (!stmt.step()) {
      stmt.free();
      return null;
    }

    const row = stmt.getAsObject() as any;
    stmt.free();

    return {
      id: row.id,
      name: row.name,
      chineseName: row.chinese_name,
      mansionId: row.mansion_id,
      starCount: row.star_count,
      rightAscension: row.right_ascension,
      declination: row.declination,
      description: row.description
    };
  }

  getByMansionId(mansionId: number): StarOfficial[] {
    const result = this.db.exec(`
      SELECT id, name, chinese_name, mansion_id, star_count, right_ascension, declination, description
      FROM star_officials
      WHERE mansion_id = ?
      ORDER BY id ASC
    `, [mansionId]);

    if (result.length === 0) return [];

    const rows = result[0].values;
    return rows.map(row => ({
      id: row[0] as number,
      name: row[1] as string,
      chineseName: row[2] as string,
      mansionId: row[3] as number | null,
      starCount: row[4] as number | null,
      rightAscension: row[5] as number | null,
      declination: row[6] as number | null,
      description: row[7] as string | null
    }));
  }
}
