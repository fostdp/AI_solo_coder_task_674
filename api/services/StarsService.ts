import { StarsRepository } from '../repositories/StarsRepository';
import type { Star } from '@shared/types';

export class StarsService {
  private repository: StarsRepository;

  constructor(repository: StarsRepository) {
    this.repository = repository;
  }

  getAllStars(): Star[] {
    return this.repository.findAll();
  }

  getStarById(id: number): Star | null {
    return this.repository.findById(id);
  }
}
