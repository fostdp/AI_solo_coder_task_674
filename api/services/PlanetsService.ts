import { PlanetsRepository } from '../repositories/PlanetsRepository';
import type { Planet } from '@shared/types';

export class PlanetsService {
  private repository: PlanetsRepository;

  constructor(repository: PlanetsRepository) {
    this.repository = repository;
  }

  getAllPlanets(): Planet[] {
    return this.repository.findAll();
  }

  getPlanetById(id: number): Planet | null {
    return this.repository.findById(id);
  }
}
