import { SnapshotsRepository } from '../repositories/SnapshotsRepository';
import type { Snapshot, CreateSnapshotRequest } from '@shared/types';

export class SnapshotsService {
  private repository: SnapshotsRepository;

  constructor(repository: SnapshotsRepository) {
    this.repository = repository;
  }

  getAllSnapshots(): Snapshot[] {
    return this.repository.findAll();
  }

  getSnapshotById(id: number): Snapshot | null {
    return this.repository.findById(id);
  }

  createSnapshot(data: CreateSnapshotRequest): Snapshot {
    if (!data.name || data.name.trim().length === 0) {
      throw new Error('Snapshot name is required');
    }
    if (!data.observationTime) {
      throw new Error('Observation time is required');
    }
    if (!data.armillaryRotation) {
      throw new Error('Armillary rotation data is required');
    }
    if (typeof data.armillaryRotation.equatorialRing !== 'number') {
      throw new Error('Equatorial ring angle is required');
    }
    if (typeof data.armillaryRotation.eclipticRing !== 'number') {
      throw new Error('Ecliptic ring angle is required');
    }
    if (typeof data.armillaryRotation.meridianRing !== 'number') {
      throw new Error('Meridian ring angle is required');
    }
    if (typeof data.armillaryRotation.sightingTube !== 'number') {
      throw new Error('Sighting tube angle is required');
    }
    if (!data.starChartData) {
      throw new Error('Star chart data is required');
    }
    if (!Array.isArray(data.starChartData.stars)) {
      throw new Error('Star chart stars array is required');
    }
    if (!Array.isArray(data.starChartData.planets)) {
      throw new Error('Star chart planets array is required');
    }
    return this.repository.create(data);
  }

  deleteSnapshot(id: number): boolean {
    return this.repository.delete(id);
  }
}
