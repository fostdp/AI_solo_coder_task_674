import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import type {
  Star,
  Planet,
  StarChartData,
  EpochName,
  AstronomicalState,
  RingId
} from '@shared/ancient-astronomy-types';

import { CoordinateConverter } from '../framework/coordinate-converter';
import { PrecessionModel } from '../framework/precession-model';
import { ArmillarySphereMechanism } from '../framework/armillary-mechanism';
import { StarChartGenerator } from '../framework/star-chart-generator';

export function useAncientAstronomyFramework(
  observerLongitude: number = 116.4,
  observerLatitude: number = 39.9
) {
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [stars, setStars] = useState<Star[]>([]);
  const [planets, setPlanets] = useState<Planet[]>([]);
  const [starCharts, setStarCharts] = useState<any[]>([]);

  const coordinateConverterRef = useRef<CoordinateConverter>();
  const precessionModelRef = useRef<PrecessionModel>();
  const armillaryMechanismRef = useRef<ArmillarySphereMechanism>();
  const starChartGeneratorRef = useRef<StarChartGenerator>();

  const [state, setState] = useState<AstronomicalState>({
    currentDate: new Date(),
    currentEpoch: 'J2000',
    observerLocation: { lon: observerLongitude, lat: observerLatitude },
    targetStar: null,
    mechanism: {
      rings: {},
      linkages: [],
      referenceDate: new Date(),
      targetRa: 0,
      targetDec: 0
    },
    starChart: null,
    isPlaying: false,
    playbackSpeed: 1
  });

  const animationFrameRef = useRef<number>();
  const lastUpdateRef = useRef<number>(Date.now());

  useEffect(() => {
    async function initFramework() {
      try {
        setIsLoading(true);

        coordinateConverterRef.current = new CoordinateConverter({
          observerLon: observerLongitude,
          observerLat: observerLatitude
        });

        precessionModelRef.current = new PrecessionModel();

        armillaryMechanismRef.current = new ArmillarySphereMechanism(
          new Date(),
          observerLongitude,
          observerLatitude
        );

        const [starsData, planetsData] = await Promise.all([
          fetch('/api/stars').then(r => r.json()).then(r => r.data),
          fetch('/api/planets').then(r => r.json()).then(r => r.data)
        ]);

        setStars(starsData || []);
        setPlanets(planetsData || []);

        starChartGeneratorRef.current = new StarChartGenerator(
          starsData || [],
          planetsData || [],
          observerLongitude,
          observerLatitude
        );

        const mechanism = armillaryMechanismRef.current.getMechanism();
        setState(prev => ({ ...prev, mechanism }));

        setIsLoading(false);
      } catch (err) {
        setError(err instanceof Error ? err.message : '初始化框架失败');
        setIsLoading(false);
      }
    }

    initFramework();

    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [observerLongitude, observerLatitude]);

  useEffect(() => {
    if (!state.isPlaying) {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
      return;
    }

    const animate = () => {
      const now = Date.now();
      const deltaMs = now - lastUpdateRef.current;
      lastUpdateRef.current = now;

      const deltaSeconds = (deltaMs / 1000) * state.playbackSpeed * 60;

      setState(prev => {
        const newDate = new Date(prev.currentDate.getTime() + deltaSeconds * 1000);

        if (armillaryMechanismRef.current) {
          armillaryMechanismRef.current.update(newDate);
        }

        if (starChartGeneratorRef.current) {
          starChartGeneratorRef.current.projectToCanvas(
            starChartGeneratorRef.current.generate(newDate),
            400, 300, 250
          );
        }

        return {
          ...prev,
          currentDate: newDate,
          mechanism: armillaryMechanismRef.current?.getMechanism() || prev.mechanism
        };
      });

      animationFrameRef.current = requestAnimationFrame(animate);
    };

    lastUpdateRef.current = Date.now();
    animationFrameRef.current = requestAnimationFrame(animate);

    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [state.isPlaying, state.playbackSpeed]);

  const setDate = useCallback((date: Date) => {
    setState(prev => ({ ...prev, currentDate: date }));

    if (armillaryMechanismRef.current) {
      armillaryMechanismRef.current.update(date);
      setState(prev => ({
        ...prev,
        mechanism: armillaryMechanismRef.current!.getMechanism()
      }));
    }
  }, []);

  const setEpoch = useCallback((epoch: EpochName) => {
    setState(prev => ({ ...prev, currentEpoch: epoch }));
  }, []);

  const setTarget = useCallback((ra: number, dec: number) => {
    if (armillaryMechanismRef.current) {
      armillaryMechanismRef.current.setTarget(ra, dec);
      setState(prev => ({
        ...prev,
        targetStar: { ra, dec },
        mechanism: armillaryMechanismRef.current!.getMechanism()
      }));
    }
  }, []);

  const setPlaying = useCallback((playing: boolean) => {
    setState(prev => ({ ...prev, isPlaying: playing }));
  }, []);

  const setPlaybackSpeed = useCallback((speed: number) => {
    setState(prev => ({ ...prev, playbackSpeed: speed }));
  }, []);

  const generateStarChart = useCallback((name?: string) => {
    if (!starChartGeneratorRef.current) return null;
    const chart = starChartGeneratorRef.current.generate(
      state.currentDate,
      state.currentEpoch,
      name
    );
    return chart;
  }, [state.currentDate, state.currentEpoch]);

  const saveStarChart = useCallback(async (name: string, note?: string) => {
    const chart = generateStarChart(name);
    if (!chart) return false;

    try {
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
        await loadStarCharts();
        return true;
      }
      return false;
    } catch {
      return false;
    }
  }, [generateStarChart]);

  const loadStarCharts = useCallback(async () => {
    try {
      const response = await fetch('/api/ancient/star-charts');
      const result = await response.json();
      if (result.success) {
        setStarCharts(result.data || []);
      }
    } catch (err) {
      console.error('加载星图失败:', err);
    }
  }, []);

  const deleteStarChart = useCallback(async (id: number) => {
    try {
      const response = await fetch(`/api/ancient/star-charts/${id}`, {
        method: 'DELETE'
      });
      const result = await response.json();
      if (result.success) {
        await loadStarCharts();
        return true;
      }
      return false;
    } catch {
      return false;
    }
  }, [loadStarCharts]);

  const getRingAngle = useCallback((ringId: RingId) => {
    return state.mechanism.rings[ringId]?.angle ?? 0;
  }, [state.mechanism.rings]);

  const getEpochStarPosition = useCallback((star: Star, epoch: EpochName) => {
    if (!precessionModelRef.current) return { ra: star.raJ2000, dec: star.decJ2000 };
    return precessionModelRef.current.getStarPositionAtEpoch(star, epoch);
  }, []);

  const compareEpochs = useCallback((star: Star, epochs: EpochName[]) => {
    if (!precessionModelRef.current) return [];
    return precessionModelRef.current.getEpochComparison(star, epochs);
  }, []);

  const convertCoordinate = useCallback((
    source: { system: string; [key: string]: any },
    targetSystem: string
  ) => {
    if (!coordinateConverterRef.current) return null;
    coordinateConverterRef.current.setContext({ date: state.currentDate });
    return coordinateConverterRef.current.convert(source as any, targetSystem as any);
  }, [state.currentDate]);

  const framework = useMemo(() => ({
    coordinateConverter: coordinateConverterRef.current,
    precessionModel: precessionModelRef.current,
    armillaryMechanism: armillaryMechanismRef.current,
    starChartGenerator: starChartGeneratorRef.current
  }), []);

  return {
    isLoading,
    error,
    state,
    stars,
    planets,
    starCharts,
    framework,

    setDate,
    setEpoch,
    setTarget,
    setPlaying,
    setPlaybackSpeed,

    generateStarChart,
    saveStarChart,
    loadStarCharts,
    deleteStarChart,

    getRingAngle,
    getEpochStarPosition,
    compareEpochs,
    convertCoordinate
  };
}

export default useAncientAstronomyFramework;
