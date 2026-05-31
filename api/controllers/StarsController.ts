import type { Request, Response } from 'express';
import { StarsService } from '../services/StarsService';
import type { ApiResponse } from '@shared/types';

export class StarsController {
  private service: StarsService;

  constructor(service: StarsService) {
    this.service = service;
  }

  getAll(req: Request, res: Response<ApiResponse<any>>): void {
    try {
      const stars = this.service.getAllStars();
      res.json({ success: true, data: stars });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error instanceof Error ? error.message : 'Failed to fetch stars'
      });
    }
  }

  getById(req: Request, res: Response<ApiResponse<any>>): void {
    try {
      const id = parseInt(req.params.id, 10);
      if (isNaN(id)) {
        res.status(400).json({ success: false, message: 'Invalid star ID' });
        return;
      }
      const star = this.service.getStarById(id);
      if (!star) {
        res.status(404).json({ success: false, message: 'Star not found' });
        return;
      }
      res.json({ success: true, data: star });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error instanceof Error ? error.message : 'Failed to fetch star'
      });
    }
  }
}
