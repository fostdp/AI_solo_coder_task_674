import type { Database } from 'sql.js';
import type { Star } from '@shared/types';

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
      ra: row[3] as number,
      dec: row[4] as number,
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
      ra: row.ra_j2000,
      dec: row.dec_j2000,
      raJ2000: row.ra_j2000,
      decJ2000: row.dec_j2000,
      magnitude: row.magnitude,
      spectralType: row.spectral_type
    };
  }
}
