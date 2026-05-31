import { useEffect, useState } from 'react';
import { SkyCanvas } from '@/components/SkyCanvas';
import { TimeControlPanel } from '@/components/TimeControlPanel';
import { InfoPanel } from '@/components/InfoPanel';
import { BottomControlBar } from '@/components/BottomControlBar';
import { SnapshotDrawer } from '@/components/SnapshotDrawer';
import { StarChartPanel } from '@/components/StarChartPanel';
import { useSimulationStore } from '@/store/useSimulationStore';
import { AlertCircle } from 'lucide-react';

export function MainPage() {
  const { loadStars, loadPlanets, loadSnapshots, loadSolarTerms, loadMansions, loadAstronomicalSummary, error, loading, currentDate } = useSimulationStore();
  const [dimensions, setDimensions] = useState({ width: window.innerWidth, height: window.innerHeight });
  const [showStarCharts, setShowStarCharts] = useState(false);

  useEffect(() => {
    loadStars();
    loadPlanets();
    loadSnapshots();
    loadSolarTerms();
    loadMansions();

    const handleResize = () => {
      setDimensions({ width: window.innerWidth, height: window.innerHeight });
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [loadStars, loadPlanets, loadSnapshots, loadSolarTerms, loadMansions]);

  useEffect(() => {
    loadAstronomicalSummary(currentDate);
  }, [currentDate, loadAstronomicalSummary]);

  return (
    <div className="relative w-full h-screen overflow-hidden bg-night-950">
      <div className="absolute top-0 left-0 right-0 z-10 py-4 text-center pointer-events-none">
        <h1
          className="text-3xl font-bold text-bronze-300 tracking-widest"
          style={{ fontFamily: '"Noto Serif SC", serif', textShadow: '0 0 20px rgba(212, 165, 116, 0.3)' }}
        >
          浑天仪天象模拟
        </h1>
        <p className="text-bronze-500 text-sm mt-1" style={{ fontFamily: '"Noto Serif SC", serif' }}>
          观乎天文，以察时变
        </p>
      </div>

      <SkyCanvas width={dimensions.width} height={dimensions.height} />

      <TimeControlPanel />
      <InfoPanel />
      <BottomControlBar onOpenStarCharts={() => setShowStarCharts(!showStarCharts)} />
      <SnapshotDrawer />
      <StarChartPanel isOpen={showStarCharts} onClose={() => setShowStarCharts(false)} />

      {loading && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-night-950/80 backdrop-blur-sm">
          <div className="text-center">
            <div className="w-12 h-12 border-4 border-bronze-600 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
            <p className="text-bronze-300" style={{ fontFamily: '"Noto Serif SC", serif' }}>正在加载天文数据...</p>
          </div>
        </div>
      )}

      {error && (
        <div className="absolute top-20 left-1/2 -translate-x-1/2 z-50 bg-cinnabar-500/90 text-white px-6 py-3 rounded-lg flex items-center gap-3 shadow-lg">
          <AlertCircle className="w-5 h-5" />
          <span>{error}</span>
          <button
            onClick={() => window.location.reload()}
            className="ml-2 underline hover:no-underline"
          >
            重试
          </button>
        </div>
      )}
    </div>
  );
}
