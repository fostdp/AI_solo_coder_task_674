import { create } from 'zustand';
import type { Star, Planet, Snapshot, ArmillaryRotation, CreateSnapshotRequest } from '@shared/types';
import type { EpochName, StarChartData, Star as AncientStar } from '@shared/ancient-astronomy-types';
import { generateStarChartData, calculateArmillaryRotation, localSiderealTime } from '@/utils/astronomy';
import { PrecessionModel } from '@/framework/precession-model';
import { ArmillarySphereMechanism } from '@/framework/armillary-mechanism';
import { StarChartGenerator } from '@/framework/star-chart-generator';

interface SolarTerm {
  id: number;
  name: string;
  chineseName: string;
  angle: number;
  approximateMonth: number | null;
  approximateDay: number | null;
  description: string | null;
}

interface Mansion {
  id: number;
  name: string;
  chineseName: string;
  symbol: string | null;
  rightAscension: number;
  declination: number;
  extentRa: number;
  description: string | null;
  associatedConstellation: string | null;
}

interface AstronomicalSummary {
  date: string;
  year: number;
  currentEpoch: EpochName;
  poleStar: {
    epoch: string;
    starName: string;
    chineseName: string;
    ra: number;
    dec: number;
    distanceFromPole: number;
    historicalNote: string;
  };
  currentSolarTerm: {
    name: string;
    angle: number;
    description: string | null;
  } | null;
  dayOfYear: number;
}

interface SimulationState {
  currentDate: Date;
  isPlaying: boolean;
  playbackSpeed: number;
  targetRa: number;
  targetDec: number;
  armillaryRotation: ArmillaryRotation;
  stars: Star[];
  planets: Planet[];
  snapshots: Snapshot[];
  showSnapshotDrawer: boolean;
  loading: boolean;
  error: string | null;

  currentEpoch: EpochName;
  solarTerms: SolarTerm[];
  mansions: Mansion[];
  astronomicalSummary: AstronomicalSummary | null;
  precessionModel: PrecessionModel;
  armillaryMechanism: ArmillarySphereMechanism | null;
  starChartGenerator: StarChartGenerator | null;

  showEpochComparison: boolean;
  comparisonStar: AncientStar | null;
  overlayStarChart: StarChartData | null;
  starCharts: any[];

  setDate: (date: Date) => void;
  setPlaying: (playing: boolean) => void;
  setPlaybackSpeed: (speed: number) => void;
  setTarget: (ra: number, dec: number) => void;
  setArmillaryRotation: (rotation: ArmillaryRotation) => void;
  setShowSnapshotDrawer: (show: boolean) => void;
  setEpoch: (epoch: EpochName) => void;

  setShowEpochComparison: (show: boolean) => void;
  setComparisonStar: (star: AncientStar | null) => void;
  setOverlayStarChart: (chart: StarChartData | null) => void;

  loadStars: () => Promise<void>;
  loadPlanets: () => Promise<void>;
  loadSnapshots: () => Promise<void>;
  saveSnapshot: (data: {
    name: string;
    note?: string;
    observationTime?: string;
    targetRa?: number;
    targetDec?: number;
    armillaryRotation?: ArmillaryRotation;
  }) => Promise<Snapshot | null>;
  deleteSnapshot: (id: number) => Promise<boolean>;
  loadSnapshot: (snapshot: Snapshot) => void;
  loadSolarTerms: () => Promise<void>;
  loadMansions: () => Promise<void>;
  loadAstronomicalSummary: (date?: Date) => Promise<void>;
  updateMechanism: () => void;

  loadStarCharts: () => Promise<void>;
  saveStarChart: (name: string, note?: string) => Promise<boolean>;
  deleteStarChart: (id: number) => Promise<boolean>;
  getEpochComparison: (starId: number, epochs?: EpochName[]) => Promise<any>;
}

export const useSimulationStore = create<SimulationState>((set, get) => ({
  currentDate: new Date(),
  isPlaying: false,
  playbackSpeed: 1,
  targetRa: 0,
  targetDec: 0,
  armillaryRotation: {
    equatorialRing: 0,
    eclipticRing: 0,
    meridianRing: 0,
    sightingTube: 0
  },
  stars: [],
  planets: [],
  snapshots: [],
  showSnapshotDrawer: false,
  loading: false,
  error: null,

  currentEpoch: 'J2000' as EpochName,
  solarTerms: [],
  mansions: [],
  astronomicalSummary: null,
  precessionModel: new PrecessionModel(),
  armillaryMechanism: null,
  starChartGenerator: null,

  showEpochComparison: false,
  comparisonStar: null,
  overlayStarChart: null,
  starCharts: [],

  setDate: (date) => {
    const rotation = calculateArmillaryRotation(date, get().targetRa, get().targetDec);
    set({
      currentDate: date,
      armillaryRotation: rotation
    });
    get().updateMechanism();
  },
  setPlaying: (playing) => set({ isPlaying: playing }),
  setPlaybackSpeed: (speed) => set({ playbackSpeed: speed }),
  setTarget: (ra, dec) => {
    set({ targetRa: ra, targetDec: dec });
    const rotation = calculateArmillaryRotation(get().currentDate, ra, dec);
    set({ armillaryRotation: rotation });
  },
  setArmillaryRotation: (rotation) => set({ armillaryRotation: rotation }),
  setShowSnapshotDrawer: (show) => set({ showSnapshotDrawer: show }),
  setEpoch: (epoch) => set({ currentEpoch: epoch }),

  setShowEpochComparison: (show) => set({ showEpochComparison: show }),
  setComparisonStar: (star) => set({ comparisonStar: star }),
  setOverlayStarChart: (chart) => set({ overlayStarChart: chart }),

  updateMechanism: () => {
    const { currentDate, armillaryMechanism } = get();
    if (armillaryMechanism) {
      armillaryMechanism.update(currentDate);
    }
  },

  loadStars: async () => {
    try {
      set({ loading: true, error: null });
      const response = await fetch('/api/stars');
      const data = await response.json();
      if (data.success) {
        set({ stars: data.data });

        const mechanism = new ArmillarySphereMechanism(get().currentDate);
        const generator = new StarChartGenerator(data.data, get().planets);
        set({ armillaryMechanism: mechanism, starChartGenerator: generator });
      } else {
        set({ error: data.message || 'Failed to load stars' });
      }
    } catch (error) {
      set({ error: 'Failed to connect to server' });
    } finally {
      set({ loading: false });
    }
  },

  loadPlanets: async () => {
    try {
      set({ loading: true, error: null });
      const response = await fetch('/api/planets');
      const data = await response.json();
      if (data.success) {
        set({ planets: data.data });
        if (get().stars.length > 0) {
          const generator = new StarChartGenerator(get().stars, data.data);
          set({ starChartGenerator: generator });
        }
      } else {
        set({ error: data.message || 'Failed to load planets' });
      }
    } catch (error) {
      set({ error: 'Failed to connect to server' });
    } finally {
      set({ loading: false });
    }
  },

  loadSnapshots: async () => {
    try {
      set({ loading: true, error: null });
      const response = await fetch('/api/snapshots');
      const data = await response.json();
      if (data.success) {
        set({ snapshots: data.data });
      } else {
        set({ error: data.message || 'Failed to load snapshots' });
      }
    } catch (error) {
      set({ error: 'Failed to connect to server' });
    } finally {
      set({ loading: false });
    }
  },

  saveSnapshot: async (data) => {
    try {
      const state = get();
      const starChartData = generateStarChartData(state.stars, state.planets, state.currentDate);
      const requestData: CreateSnapshotRequest = {
        name: data.name,
        observationTime: data.observationTime || state.currentDate.toISOString(),
        targetRa: data.targetRa ?? state.targetRa,
        targetDec: data.targetDec ?? state.targetDec,
        armillaryRotation: data.armillaryRotation || state.armillaryRotation,
        starChartData,
        note: data.note
      };

      const response = await fetch('/api/snapshots', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(requestData)
      });
      const result = await response.json();
      if (result.success) {
        await get().loadSnapshots();
        return result.data;
      } else {
        set({ error: result.message || 'Failed to save snapshot' });
        return null;
      }
    } catch (error) {
      set({ error: 'Failed to connect to server' });
      return null;
    }
  },

  deleteSnapshot: async (id) => {
    try {
      const response = await fetch(`/api/snapshots/${id}`, {
        method: 'DELETE'
      });
      const result = await response.json();
      if (result.success) {
        await get().loadSnapshots();
        return true;
      } else {
        set({ error: result.message || 'Failed to delete snapshot' });
        return false;
      }
    } catch (error) {
      set({ error: 'Failed to connect to server' });
      return false;
    }
  },

  loadSnapshot: (snapshot) => {
    set({
      currentDate: new Date(snapshot.observationTime),
      targetRa: snapshot.targetRa,
      targetDec: snapshot.targetDec,
      armillaryRotation: snapshot.armillaryRotation
    });
  },

  loadSolarTerms: async () => {
    try {
      const response = await fetch('/api/ancient/solar-terms');
      const data = await response.json();
      if (data.success) {
        set({ solarTerms: data.data });
      }
    } catch (error) {
      console.error('Failed to load solar terms:', error);
    }
  },

  loadMansions: async () => {
    try {
      const response = await fetch('/api/ancient/mansions');
      const data = await response.json();
      if (data.success) {
        set({ mansions: data.data });
      }
    } catch (error) {
      console.error('Failed to load mansions:', error);
    }
  },

  loadAstronomicalSummary: async (date) => {
    try {
      const targetDate = date || get().currentDate;
      const response = await fetch(`/api/ancient/summary?date=${targetDate.toISOString()}`);
      const data = await response.json();
      if (data.success) {
        set({ astronomicalSummary: data.data });
      }
    } catch (error) {
      console.error('Failed to load astronomical summary:', error);
    }
  },

  loadStarCharts: async () => {
    try {
      const response = await fetch('/api/ancient/star-charts');
      const data = await response.json();
      if (data.success) {
        set({ starCharts: data.data || [] });
      }
    } catch (error) {
      console.error('Failed to load star charts:', error);
    }
  },

  saveStarChart: async (name, note) => {
    try {
      const state = get();
      if (!state.starChartGenerator) return false;

      const chart = state.starChartGenerator.generate(
        state.currentDate,
        state.currentEpoch,
        name
      );

      const response = await fetch('/api/ancient/star-charts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          observationTime: chart.observationTime,
          epoch: chart.epoch,
          observerLon: chart.observerLocation.lon,
          observerLat: chart.observerLocation.lat,
          starChartData: chart,
          note
        })
      });

      const result = await response.json();
      if (result.success) {
        await get().loadStarCharts();
        return true;
      }
      return false;
    } catch (error) {
      console.error('Failed to save star chart:', error);
      return false;
    }
  },

  deleteStarChart: async (id) => {
    try {
      const response = await fetch(`/api/ancient/star-charts/${id}`, {
        method: 'DELETE'
      });
      const result = await response.json();
      if (result.success) {
        await get().loadStarCharts();
        return true;
      }
      return false;
    } catch (error) {
      console.error('Failed to delete star chart:', error);
      return false;
    }
  },

  getEpochComparison: async (starId, epochs) => {
    try {
      const epochList = epochs?.join(',') || 'HAN,TANG,SONG,J2000';
      const response = await fetch(`/api/ancient/stars/${starId}/compare-epochs?epochs=${epochList}`);
      const data = await response.json();
      if (data.success) {
        return data.data;
      }
      return null;
    } catch (error) {
      console.error('Failed to get epoch comparison:', error);
      return null;
    }
  }
}));
