import type { Request, Response } from 'express';
import { SnapshotsService } from '../services/SnapshotsService';
import type { ApiResponse, CreateSnapshotRequest } from '@shared/types';

export class SnapshotsController {
  private service: SnapshotsService;

  constructor(service: SnapshotsService) {
    this.service = service;
  }

  getAll(req: Request, res: Response<ApiResponse<any>>): void {
    try {
      const snapshots = this.service.getAllSnapshots();
      res.json({ success: true, data: snapshots });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error instanceof Error ? error.message : 'Failed to fetch snapshots'
      });
    }
  }

  getById(req: Request, res: Response<ApiResponse<any>>): void {
    try {
      const id = parseInt(req.params.id, 10);
      if (isNaN(id)) {
        res.status(400).json({ success: false, message: 'Invalid snapshot ID' });
        return;
      }
      const snapshot = this.service.getSnapshotById(id);
      if (!snapshot) {
        res.status(404).json({ success: false, message: 'Snapshot not found' });
        return;
      }
      res.json({ success: true, data: snapshot });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error instanceof Error ? error.message : 'Failed to fetch snapshot'
      });
    }
  }

  create(req: Request<{}, {}, CreateSnapshotRequest>, res: Response<ApiResponse<any>>): void {
    try {
      const snapshot = this.service.createSnapshot(req.body);
      res.status(201).json({ success: true, data: snapshot });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error instanceof Error ? error.message : 'Failed to create snapshot'
      });
    }
  }

  delete(req: Request, res: Response<ApiResponse<any>>): void {
    try {
      const id = parseInt(req.params.id, 10);
      if (isNaN(id)) {
        res.status(400).json({ success: false, message: 'Invalid snapshot ID' });
        return;
      }
      const deleted = this.service.deleteSnapshot(id);
      if (!deleted) {
        res.status(404).json({ success: false, message: 'Snapshot not found' });
        return;
      }
      res.json({ success: true, message: 'Snapshot deleted successfully' });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error instanceof Error ? error.message : 'Failed to delete snapshot'
      });
    }
  }
}
