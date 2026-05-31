import type { Database } from 'sql.js';
import type { Planet } from '@shared/types';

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
