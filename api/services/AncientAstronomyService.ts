import type { StarChartData, EpochName } from '@shared/ancient-astronomy-types';
import {
  StarsRepository,
  PlanetsRepository,
  StarChartsRepository,
  TwentyEightMansionsRepository,
  SolarTermsRepository,
  StarOfficialsRepository
} from '../repositories/ancient-astronomy-repositories';
import { saveDatabase } from '../db/init';
import { Database } from 'sql.js';

export class AncientAstronomyService {
  private starsRepo: StarsRepository;
  private planetsRepo: PlanetsRepository;
  private starChartsRepo: StarChartsRepository;
  private mansionsRepo: TwentyEightMansionsRepository;
  private solarTermsRepo: SolarTermsRepository;
  private starOfficialsRepo: StarOfficialsRepository;
  private db: Database;

  constructor(db: Database) {
    this.db = db;
    this.starsRepo = new StarsRepository(db);
    this.planetsRepo = new PlanetsRepository(db);
    this.starChartsRepo = new StarChartsRepository(db);
    this.mansionsRepo = new TwentyEightMansionsRepository(db);
    this.solarTermsRepo = new SolarTermsRepository(db);
    this.starOfficialsRepo = new StarOfficialsRepository(db);
  }

  getAllStars() {
    return this.starsRepo.findAll();
  }

  getStarById(id: number) {
    return this.starsRepo.findById(id);
  }

  getStarPositionsByEpoch(epoch: string) {
    return this.starsRepo.findPositionsByEpoch(epoch);
  }

  getAllEpochs() {
    return this.starsRepo.getAllEpochs();
  }

  getAllPlanets() {
    return this.planetsRepo.findAll();
  }

  getPlanetById(id: number) {
    return this.planetsRepo.findById(id);
  }

  getAllStarCharts() {
    return this.starChartsRepo.findAll();
  }

  getStarChartById(id: number) {
    return this.starChartsRepo.findById(id);
  }

  createStarChart(data: {
    name: string;
    observationTime: string;
    epoch: string;
    observerLon: number;
    observerLat: number;
    starChartData: StarChartData;
    note?: string;
  }) {
    if (!data.name || data.name.trim().length === 0) {
      throw new Error('星图名称不能为空');
    }
    if (!data.observationTime) {
      throw new Error('观测时间不能为空');
    }
    if (!data.epoch) {
      throw new Error('纪元不能为空');
    }
    if (!data.starChartData) {
      throw new Error('星图数据不能为空');
    }

    const result = this.starChartsRepo.create(data);
    saveDatabase(this.db);
    return result;
  }

  deleteStarChart(id: number) {
    const success = this.starChartsRepo.delete(id);
    if (success) {
      saveDatabase(this.db);
    }
    return success;
  }

  compareEpochs(starId: number, epochs: EpochName[]) {
    const star = this.starsRepo.findById(starId);
    if (!star) {
      throw new Error('恒星不存在');
    }

    const result: Array<{
      epoch: string;
      ra: number;
      dec: number;
      raDiff: number;
      decDiff: number;
    }> = [];

    let referenceRa = star.raJ2000;
    let referenceDec = star.decJ2000;

    for (const epoch of epochs) {
      const positions = this.starsRepo.findPositionsByEpoch(epoch);
      const pos = positions.find(p => p.starId === starId);

      if (pos) {
        result.push({
          epoch,
          ra: pos.ra,
          dec: pos.dec,
          raDiff: pos.ra - referenceRa,
          decDiff: pos.dec - referenceDec
        });
      }
    }

    return {
      star: {
        id: star.id,
        name: star.name,
        chineseName: star.chineseName
      },
      referenceEpoch: 'J2000',
      referenceRa: referenceRa,
      referenceDec: referenceDec,
      comparisons: result
    };
  }

  getHistoricalPoleStar(epoch: string): {
    epoch: string;
    starName: string;
    chineseName: string;
    ra: number;
    dec: number;
    distanceFromPole: number;
    historicalNote: string;
  } {
    const poleStars: Record<string, {
      starName: string;
      chineseName: string;
      ra: number;
      dec: number;
      distanceFromPole: number;
      historicalNote: string;
    }> = {
      'HAN': {
        starName: 'Kochab',
        chineseName: '帝星',
        ra: 222.89,
        dec: 74.16,
        distanceFromPole: 15.84,
        historicalNote: '汉代北极星，司马迁《史记·天官书》记载'
      },
      'TANG': {
        starName: 'Polaris',
        chineseName: '勾陈一',
        ra: 37.95,
        dec: 88.76,
        distanceFromPole: 1.24,
        historicalNote: '唐代北极星，一行和尚大衍历时期'
      },
      'SONG': {
        starName: 'Polaris',
        chineseName: '勾陈一',
        ra: 37.95,
        dec: 88.95,
        distanceFromPole: 1.05,
        historicalNote: '宋代北极星，沈括《梦溪笔谈》记载'
      },
      'B1950': {
        starName: 'Polaris',
        chineseName: '勾陈一',
        ra: 37.95,
        dec: 89.14,
        distanceFromPole: 0.86,
        historicalNote: '近代B1950.0历元'
      },
      'J2000': {
        starName: 'Polaris',
        chineseName: '勾陈一',
        ra: 37.95,
        dec: 89.26,
        distanceFromPole: 0.74,
        historicalNote: '当代J2000.0历元标准'
      }
    };

    const result = poleStars[epoch] || poleStars['J2000'];
    return { epoch, ...result };
  }

  generateEpochComparisonReport(starId: number): string {
    const epochs: EpochName[] = ['HAN', 'TANG', 'SONG', 'B1950', 'J2000'];
    const comparison = this.compareEpochs(starId, epochs);

    let report = `岁差对比报告: ${comparison.star.chineseName} (${comparison.star.name})\n`;
    report += `基准历元: ${comparison.referenceEpoch}\n`;
    report += `基准坐标: RA=${comparison.referenceRa.toFixed(2)}°, Dec=${comparison.referenceDec.toFixed(2)}°\n`;
    report += '='.repeat(60) + '\n\n';

    comparison.comparisons.forEach(c => {
      report += `[${c.epoch}]\n`;
      report += `  坐标: RA=${c.ra.toFixed(2)}°, Dec=${c.dec.toFixed(2)}°\n`;
      report += `  岁差偏移: ΔRA=${c.raDiff.toFixed(2)}°, ΔDec=${c.decDiff.toFixed(2)}°\n\n`;
    });

    return report;
  }

  getTwentyEightMansions() {
    return this.mansionsRepo.getAll();
  }

  getMansionById(id: number) {
    return this.mansionsRepo.getById(id);
  }

  getMansionsByGroup(group: 'east' | 'north' | 'west' | 'south') {
    return this.mansionsRepo.getByMansionGroup(group);
  }

  getAllSolarTerms() {
    return this.solarTermsRepo.getAll();
  }

  getSolarTermById(id: number) {
    return this.solarTermsRepo.getById(id);
  }

  getSolarTermsByMonth(month: number) {
    return this.solarTermsRepo.getByMonth(month);
  }

  getCurrentSolarTerm(date: Date) {
    const start = new Date(date.getFullYear(), 0, 0);
    const diff = date.getTime() - start.getTime();
    const dayOfYear = Math.floor(diff / (1000 * 60 * 60 * 24));
    return this.solarTermsRepo.getCurrentTerm(dayOfYear);
  }

  getAllStarOfficials() {
    return this.starOfficialsRepo.getAll();
  }

  getStarOfficialById(id: number) {
    return this.starOfficialsRepo.getById(id);
  }

  getStarOfficialsByMansion(mansionId: number) {
    return this.starOfficialsRepo.getByMansionId(mansionId);
  }

  calculateStarPositionAtEpoch(starId: number, targetEpoch: EpochName) {
    const star = this.starsRepo.findById(starId);
    if (!star) {
      throw new Error('恒星不存在');
    }

    const positions = this.starsRepo.findPositionsByEpoch(targetEpoch);
    const pos = positions.find(p => p.starId === starId);

    return {
      star: {
        id: star.id,
        name: star.name,
        chineseName: star.chineseName,
        magnitude: star.magnitude
      },
      j2000Position: {
        ra: star.raJ2000,
        dec: star.decJ2000
      },
      targetEpoch,
      precessedPosition: pos ? {
        ra: pos.ra,
        dec: pos.dec
      } : null,
      precessionDelta: pos ? {
        deltaRa: pos.ra - star.raJ2000,
        deltaDec: pos.dec - star.decJ2000
      } : null
    };
  }

  getAstronomicalSummary(date: Date) {
    const year = date.getUTCFullYear();
    const start = new Date(date.getFullYear(), 0, 0);
    const diff = date.getTime() - start.getTime();
    const dayOfYear = Math.floor(diff / (1000 * 60 * 60 * 24));

    let currentEpoch: EpochName = 'J2000';
    if (year < 300) currentEpoch = 'HAN';
    else if (year < 900) currentEpoch = 'TANG';
    else if (year < 1400) currentEpoch = 'SONG';
    else if (year < 1975) currentEpoch = 'B1950';

    const poleStar = this.getHistoricalPoleStar(currentEpoch);
    const currentTerm = this.solarTermsRepo.getCurrentTerm(dayOfYear);

    return {
      date: date.toISOString(),
      year,
      currentEpoch,
      poleStar,
      currentSolarTerm: currentTerm ? {
        name: currentTerm.chineseName,
        angle: currentTerm.angle,
        description: currentTerm.description
      } : null,
      dayOfYear
    };
  }
}
