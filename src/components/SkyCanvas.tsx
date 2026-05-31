import { useEffect, useRef, useMemo, useState } from 'react';
import { useSimulationStore } from '@/store/useSimulationStore';
import {
  drawSkyBackground,
  drawFillerStars,
  drawMilkyWay,
  drawStars,
  drawPlanets,
  drawArmillarySphere,
  drawArmillarySphereWithMechanism,
  drawStarsWithPrecession,
  drawEpochComparisonOverlay,
  drawStarChartOverlay,
  drawTwentyEightMansions,
  drawPoleStarIndicator
} from '@/utils/canvasRenderer';
import {
  calculateStarPosition,
  calculatePlanetPosition,
  generateFillerStars
} from '@/utils/astronomy';
import { localSiderealTime } from '@/utils/astronomy';
import { PrecessionModel } from '@/framework/precession-model';
import { ArmillarySphereMechanism } from '@/framework/armillary-mechanism';
import { StarChartGenerator } from '@/framework/star-chart-generator';
import type { EpochName, StarChartData } from '@shared/ancient-astronomy-types';

interface SkyCanvasProps {
  width: number;
  height: number;
}

export function SkyCanvas({ width, height }: SkyCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationRef = useRef<number>(0);
  const {
    currentDate,
    armillaryRotation,
    setArmillaryRotation,
    stars,
    planets,
    targetRa,
    targetDec,
    currentEpoch,
    showEpochComparison,
    comparisonStar,
    overlayStarChart
  } = useSimulationStore();

  const [useFrameworkRender, setUseFrameworkRender] = useState(true);

  const fillerStars = useMemo(() => generateFillerStars(200), []);
  const precessionModel = useMemo(() => new PrecessionModel(), []);

  const armillaryMechanism = useMemo(() => {
    return new ArmillarySphereMechanism(
      new Date(),
      116.4,
      39.9
    );
  }, []);

  const starChartGenerator = useMemo(() => {
    return new StarChartGenerator(
      stars,
      planets,
      116.4,
      39.9
    );
  }, [stars, planets]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const centerX = width / 2;
    const centerY = height / 2;
    const scale = Math.min(width, height) * 0.4;

    const render = (time: number) => {
      ctx.clearRect(0, 0, width, height);

      drawSkyBackground(ctx, width, height);
      drawMilkyWay(ctx, width, height, time);
      drawFillerStars(ctx, width, height, time);

      armillaryMechanism.update(currentDate);
      const mechanism = armillaryMechanism.getMechanism();
      const ringAngles = {
        meridianRing: mechanism.rings.meridian?.angle ?? 0,
        equatorialRing: mechanism.rings.equatorial?.angle ?? 0,
        eclipticRing: mechanism.rings.ecliptic?.angle ?? 0,
        sightingTube: mechanism.rings.sightingTube?.angle ?? 0
      };
      setArmillaryRotation(ringAngles);

      if (useFrameworkRender) {
        const starChart = starChartGenerator.generate(currentDate, currentEpoch as EpochName);
        const chartStars = starChart.stars.map(entry => ({
          ...entry,
          isPoleStar: entry.chineseName === precessionModel.getHistoricalPoleStar(currentDate).chineseName
        }));

        drawStarsWithPrecession(ctx, chartStars, centerX, centerY, scale, time, currentEpoch);
      } else {
        const starPositions = stars.map(star =>
          calculateStarPosition(star, currentDate, centerX, centerY, scale)
        );

        const visibleStars = starPositions.filter(pos => {
          const dx = pos.x - centerX;
          const dy = pos.y - centerY;
          return Math.sqrt(dx * dx + dy * dy) < scale * 0.9;
        });

        drawStars(ctx, visibleStars, time);
      }

      const planetPositions = planets.map(planet =>
        calculatePlanetPosition(planet, currentDate, centerX, centerY, scale)
      );
      drawPlanets(ctx, planetPositions, planets, time);

      const lst = localSiderealTime(currentDate);
      drawTwentyEightMansions(ctx, centerX, centerY, scale, lst);

      const poleStar = precessionModel.getHistoricalPoleStar(currentDate);
      drawPoleStarIndicator(ctx, centerX, centerY, scale, poleStar.chineseName, poleStar.dec, time);

      if (useFrameworkRender) {
        drawArmillarySphereWithMechanism(ctx, centerX, centerY, scale, mechanism, time);
      } else {
        drawArmillarySphere(ctx, centerX, centerY, scale, armillaryRotation, time);
      }

      if (showEpochComparison && comparisonStar) {
        const epochs = ['HAN', 'TANG', 'SONG', 'J2000'] as EpochName[];
        const comparison = precessionModel.getEpochComparison(comparisonStar as any, epochs);
        drawEpochComparisonOverlay(ctx, centerX, centerY, scale, comparison as any, time);
      }

      if (overlayStarChart) {
        drawStarChartOverlay(ctx, centerX, centerY, scale, overlayStarChart, time);
      }

      animationRef.current = requestAnimationFrame(render);
    };

    animationRef.current = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(animationRef.current);
    };
  }, [
    width, height, currentDate, stars, planets, armillaryRotation,
    precessionModel, armillaryMechanism, starChartGenerator,
    useFrameworkRender, currentEpoch, showEpochComparison,
    comparisonStar, overlayStarChart, setArmillaryRotation
  ]);

  return (
    <div className="relative">
      <canvas
        ref={canvasRef}
        width={width}
        height={height}
        className="block"
      />
      <div className="absolute bottom-4 left-4 bg-night-900/80 backdrop-blur-sm rounded-lg p-3 border border-bronze-700/50">
        <div className="flex items-center gap-3 text-xs">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={useFrameworkRender}
              onChange={(e) => setUseFrameworkRender(e.target.checked)}
              className="w-3 h-3 accent-bronze-500"
            />
            <span className="text-bronze-300">使用古代天文框架</span>
          </label>
          <span className="text-bronze-600">|</span>
          <span className="text-bronze-400">
            历元: <span className="text-bronze-200 font-bold">{currentEpoch}</span>
          </span>
        </div>
      </div>
    </div>
  );
}
