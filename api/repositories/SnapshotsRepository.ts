import type { Database } from 'sql.js';
import type { Snapshot, CreateSnapshotRequest } from '@shared/types';
import { saveDatabase } from '../db/init';

export class SnapshotsRepository {
  private db: Database;

  constructor(db: Database) {
    this.db = db;
  }

  findAll(): Snapshot[] {
    const result = this.db.exec(`
      SELECT id, name, observation_time, target_ra, target_dec,
             equatorial_ring_angle, ecliptic_ring_angle, meridian_ring_angle,
             sighting_tube_angle, star_chart_data, note, created_at
      FROM snapshots
      ORDER BY created_at DESC
    `);

    if (result.length === 0) return [];

    const rows = result[0].values;
    return rows.map(row => {
      let starChartData;
      try {
        starChartData = JSON.parse(row[9] as string);
      } catch {
        starChartData = { stars: [], planets: [], observationTime: '', precessionDeltaRa: 0, precessionDeltaDec: 0 };
      }
      return {
        id: row[0] as number,
        name: row[1] as string,
        observationTime: row[2] as string,
        targetRa: row[3] as number,
        targetDec: row[4] as number,
        armillaryRotation: {
          equatorialRing: row[5] as number,
          eclipticRing: row[6] as number,
          meridianRing: row[7] as number,
          sightingTube: row[8] as number
        },
        starChartData,
        note: row[10] as string | undefined,
        createdAt: row[11] as string
      };
    });
  }

  findById(id: number): Snapshot | null {
    const stmt = this.db.prepare(`
      SELECT id, name, observation_time, target_ra, target_dec,
             equatorial_ring_angle, ecliptic_ring_angle, meridian_ring_angle,
             sighting_tube_angle, star_chart_data, note, created_at
      FROM snapshots WHERE id = ?
    `);
    stmt.bind([id]);
    
    if (!stmt.step()) {
      stmt.free();
      return null;
    }

    const row = stmt.getAsObject() as any;
    stmt.free();

    let starChartData;
    try {
      starChartData = JSON.parse(row.star_chart_data);
    } catch {
      starChartData = { stars: [], planets: [], observationTime: '', precessionDeltaRa: 0, precessionDeltaDec: 0 };
    }

    return {
      id: row.id,
      name: row.name,
      observationTime: row.observation_time,
      targetRa: row.target_ra,
      targetDec: row.target_dec,
      armillaryRotation: {
        equatorialRing: row.equatorial_ring_angle,
        eclipticRing: row.ecliptic_ring_angle,
        meridianRing: row.meridian_ring_angle,
        sightingTube: row.sighting_tube_angle
      },
      starChartData,
      note: row.note ?? undefined,
      createdAt: row.created_at
    };
  }

  create(data: CreateSnapshotRequest): Snapshot {
    const starChartDataJson = JSON.stringify(data.starChartData);
    
    const stmt = this.db.prepare(`
      INSERT INTO snapshots (
        name, observation_time, target_ra, target_dec,
        equatorial_ring_angle, ecliptic_ring_angle, meridian_ring_angle,
        sighting_tube_angle, star_chart_data, note
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    
    stmt.run([
      data.name,
      data.observationTime,
      data.targetRa,
      data.targetDec,
      data.armillaryRotation.equatorialRing,
      data.armillaryRotation.eclipticRing,
      data.armillaryRotation.meridianRing,
      data.armillaryRotation.sightingTube,
      starChartDataJson,
      data.note ?? null
    ]);
    stmt.free();

    const idResult = this.db.exec('SELECT last_insert_rowid() as id');
    const id = idResult[0].values[0][0] as number;

    saveDatabase(this.db);

    return {
      id,
      name: data.name,
      observationTime: data.observationTime,
      targetRa: data.targetRa,
      targetDec: data.targetDec,
      armillaryRotation: data.armillaryRotation,
      starChartData: data.starChartData,
      note: data.note,
      createdAt: new Date().toISOString()
    };
  }

  delete(id: number): boolean {
    const stmt = this.db.prepare('DELETE FROM snapshots WHERE id = ?');
    stmt.run([id]);
    stmt.free();
    
    const changes = this.db.exec('SELECT changes() as changes')[0].values[0][0] as number;
    if (changes > 0) {
      saveDatabase(this.db);
      return true;
    }
    return false;
  }
}
