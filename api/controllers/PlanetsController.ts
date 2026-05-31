import type { Request, Response } from 'express';
import { PlanetsService } from '../services/PlanetsService';
import type { ApiResponse } from '@shared/types';

export class PlanetsController {
  private service: PlanetsService;

  constructor(service: PlanetsService) {
    this.service = service;
  }

  getAll(req: Request, res: Response<ApiResponse<any>>): void {
    try {
      const planets = this.service.getAllPlanets();
      res.json({ success: true, data: planets });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error instanceof Error ? error.message : 'Failed to fetch planets'
      });
    }
  }

  getById(req: Request, res: Response<ApiResponse<any>>): void {
    try {
      const id = parseInt(req.params.id, 10);
      if (isNaN(id)) {
        res.status(400).json({ success: false, message: 'Invalid planet ID' });
        return;
      }
      const planet = this.service.getPlanetById(id);
      if (!planet) {
        res.status(404).json({ success: false, message: 'Planet not found' });
        return;
      }
      res.json({ success: true, data: planet });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error instanceof Error ? error.message : 'Failed to fetch planet'
      });
    }
  }
}
