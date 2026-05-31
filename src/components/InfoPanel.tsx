import { Info, Sun, Moon, Globe, CloudSun } from 'lucide-react';
import { useSimulationStore } from '@/store/useSimulationStore';
import { localSiderealTime } from '@/utils/astronomy';

export function InfoPanel() {
  const { currentDate, armillaryRotation, targetRa, targetDec, stars, currentEpoch, astronomicalSummary, solarTerms } = useSimulationStore();

  const lst = localSiderealTime(currentDate);

  const formatAngle = (deg: number) => {
    const degrees = Math.floor(deg);
    const minutes = Math.floor((deg - degrees) * 60);
    return `${degrees}°${Math.abs(minutes).toFixed(0)}'`;
  };

  const formatHMS = (deg: number) => {
    const hours = Math.floor(deg / 15);
    const minutes = Math.floor((deg / 15 - hours) * 60);
    const seconds = ((deg / 15 - hours) * 60 - minutes) * 60;
    return `${hours}h ${Math.abs(minutes).toFixed(0)}m ${Math.abs(seconds).toFixed(0)}s`;
  };

  const brightestStars = stars
    .filter(s => s.magnitude < 1.5)
    .slice(0, 5);

  const currentSolarTerm = solarTerms.length > 0 ? (() => {
    const dayOfYear = Math.floor((currentDate.getTime() - new Date(currentDate.getFullYear(), 0, 0).getTime()) / (1000 * 60 * 60 * 24));
    let term = solarTerms[0];
    for (const t of solarTerms) {
      if (t.approximateMonth != null && t.approximateDay != null) {
        const termDayOfYear = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334][t.approximateMonth - 1] + t.approximateDay;
        if (termDayOfYear <= dayOfYear) {
          term = t;
        }
      }
    }
    return term;
  })() : null;

  const EPOCH_LABELS: Record<string, string> = {
    HAN: '汉代', TANG: '唐代', SONG: '宋代', B1950: 'B1950', J2000: 'J2000', MODERN: '现代'
  };

  return (
    <div className="absolute right-4 top-1/2 -translate-y-1/2 w-72 bg-night-900/90 backdrop-blur-sm border border-bronze-700/50 rounded-lg p-4 shadow-lg max-h-[80vh] overflow-y-auto">
      <h3 className="text-bronze-300 font-bold text-lg mb-4 flex items-center gap-2" style={{ fontFamily: '"Noto Serif SC", serif' }}>
        <Info className="w-5 h-5" />
        天文信息
      </h3>

      <div className="space-y-4 text-sm">
        <div className="bg-night-800/50 rounded p-3">
          <h4 className="text-bronze-200 font-medium mb-2 flex items-center gap-2">
            <Globe className="w-4 h-4" />
            天球坐标
          </h4>
          <div className="space-y-1 text-bronze-100/80">
            <div className="flex justify-between">
              <span className="text-bronze-300">目标赤经:</span>
              <span className="font-mono">{formatHMS(targetRa)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-bronze-300">目标赤纬:</span>
              <span className="font-mono">{formatAngle(targetDec)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-bronze-300">地方恒星时:</span>
              <span className="font-mono">{formatHMS(lst)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-bronze-300">当前历元:</span>
              <span className="font-mono text-xs">{EPOCH_LABELS[currentEpoch] || currentEpoch}</span>
            </div>
          </div>
        </div>

        <div className="bg-night-800/50 rounded p-3">
          <h4 className="text-bronze-200 font-medium mb-2 flex items-center gap-2">
            <Sun className="w-4 h-4" />
            浑天仪转动
          </h4>
          <div className="space-y-1 text-bronze-100/80">
            <div className="flex justify-between">
              <span className="text-bronze-300">赤道环:</span>
              <span className="font-mono">{armillaryRotation.equatorialRing.toFixed(1)}°</span>
            </div>
            <div className="flex justify-between">
              <span className="text-bronze-300">黄道环:</span>
              <span className="font-mono">{armillaryRotation.eclipticRing.toFixed(1)}°</span>
            </div>
            <div className="flex justify-between">
              <span className="text-bronze-300">子午环:</span>
              <span className="font-mono">{armillaryRotation.meridianRing.toFixed(1)}°</span>
            </div>
            <div className="flex justify-between">
              <span className="text-bronze-300">窥管:</span>
              <span className="font-mono">{armillaryRotation.sightingTube.toFixed(1)}°</span>
            </div>
          </div>
        </div>

        <div className="bg-night-800/50 rounded p-3">
          <h4 className="text-bronze-200 font-medium mb-2 flex items-center gap-2">
            <CloudSun className="w-4 h-4" />
            节气与历法
          </h4>
          <div className="space-y-1 text-bronze-100/80">
            {currentSolarTerm && (
              <div className="flex justify-between">
                <span className="text-bronze-300">当前节气:</span>
                <span className="font-mono text-cinnabar-400">{currentSolarTerm.chineseName}</span>
              </div>
            )}
            {astronomicalSummary?.poleStar && (
              <>
                <div className="flex justify-between">
                  <span className="text-bronze-300">北极星:</span>
                  <span className="font-mono">{astronomicalSummary.poleStar.chineseName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-bronze-300">距极角度:</span>
                  <span className="font-mono">{astronomicalSummary.poleStar.distanceFromPole.toFixed(1)}°</span>
                </div>
              </>
            )}
          </div>
        </div>

        <div className="bg-night-800/50 rounded p-3">
          <h4 className="text-bronze-200 font-medium mb-2 flex items-center gap-2">
            <Moon className="w-4 h-4" />
            主要亮星
          </h4>
          <div className="space-y-1">
            {brightestStars.map((star) => (
              <div key={star.id} className="flex justify-between text-bronze-100/80">
                <span className="text-bronze-300">{star.chineseName}</span>
                <span className="font-mono text-xs">{star.magnitude.toFixed(2)}等</span>
              </div>
            ))}
          </div>
        </div>

        <div className="text-bronze-400/60 text-xs pt-2 border-t border-bronze-700/30">
          <p>观测地点: 北京 (39.9°N, 116.4°E)</p>
          <p>岁差模型: 简化线性 (50.29″/年)</p>
        </div>
      </div>
    </div>
  );
}
