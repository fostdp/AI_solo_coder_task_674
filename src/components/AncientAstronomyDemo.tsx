import React, { useState, useEffect } from 'react';
import { Calendar, Play, Pause, Clock, Settings, Star, Globe, Cog } from 'lucide-react';
import { useAncientAstronomyFramework } from '@/hooks/useAncientAstronomyFramework';
import type { EpochName } from '@shared/ancient-astronomy-types';

const EPOCH_LABELS: Record<EpochName, { name: string; period: string }> = {
  HAN: { name: '汉代', period: '公元前206-公元220年' },
  TANG: { name: '唐代', period: '公元618-907年' },
  SONG: { name: '宋代', period: '公元960-1279年' },
  B1950: { name: 'B1950', period: '1950年历元' },
  J2000: { name: 'J2000', period: '2000年历元' },
  MODERN: { name: '现代', period: '当前时代' }
};

export const AncientAstronomyDemo: React.FC = () => {
  const framework = useAncientAstronomyFramework();
  const [selectedStarId, setSelectedStarId] = useState<number | null>(null);
  const [showEpochCompare, setShowEpochCompare] = useState(false);

  const {
    state,
    stars,
    starCharts,
    setDate,
    setEpoch,
    setPlaying,
    setPlaybackSpeed,
    saveStarChart,
    loadStarCharts,
    getEpochStarPosition,
    compareEpochs
  } = framework;

  useEffect(() => {
    loadStarCharts();
  }, [loadStarCharts]);

  const selectedStar = stars.find(s => s.id === selectedStarId);

  const formatDate = (date: Date) => {
    return date.toLocaleDateString('zh-CN', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const handleDateChange = (delta: { years?: number; months?: number; days?: number; hours?: number }) => {
    const newDate = new Date(state.currentDate);
    if (delta.years) newDate.setFullYear(newDate.getFullYear() + delta.years);
    if (delta.months) newDate.setMonth(newDate.getMonth() + delta.months);
    if (delta.days) newDate.setDate(newDate.getDate() + delta.days);
    if (delta.hours) newDate.setHours(newDate.getHours() + delta.hours);
    setDate(newDate);
  };

  return (
    <div className="min-h-screen bg-night-900 text-bronze-100">
      <header className="bg-night-800 border-b border-bronze-800 p-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Globe className="w-8 h-8 text-bronze-400" />
            <div>
              <h1 className="text-xl font-bold text-bronze-300">古代天文仪器框架演示</h1>
              <p className="text-xs text-bronze-500">Ancient Astronomical Instrument Framework</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-sm text-bronze-400">当前历元:</span>
            <select
              value={state.currentEpoch}
              onChange={(e) => setEpoch(e.target.value as EpochName)}
              className="bg-night-700 border border-bronze-700 rounded px-3 py-1 text-sm"
            >
              {Object.entries(EPOCH_LABELS).map(([key, val]) => (
                <option key={key} value={key}>{val.name} - {val.period}</option>
              ))}
            </select>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto p-6 grid grid-cols-12 gap-6">
        <div className="col-span-3 space-y-4">
          <div className="bg-night-800 rounded-lg border border-bronze-700 p-4">
            <h2 className="text-lg font-bold text-bronze-300 mb-4 flex items-center gap-2">
              <Clock className="w-5 h-5" /> 时间控制
            </h2>
            <div className="text-center mb-4">
              <div className="text-2xl font-mono text-bronze-100">
                {formatDate(state.currentDate)}
              </div>
            </div>
            <div className="grid grid-cols-4 gap-2 mb-4">
              {[
                { label: '年', delta: { years: -1 } },
                { label: '月', delta: { months: -1 } },
                { label: '日', delta: { days: -1 } },
                { label: '时', delta: { hours: -1 } },
              ].map(({ label, delta }) => (
                <button
                  key={`prev-${label}`}
                  onClick={() => handleDateChange(delta as any)}
                  className="bg-night-700 hover:bg-night-600 py-2 rounded text-sm"
                >
                  -{label}
                </button>
              ))}
              {[
                { label: '年', delta: { years: 1 } },
                { label: '月', delta: { months: 1 } },
                { label: '日', delta: { days: 1 } },
                { label: '时', delta: { hours: 1 } },
              ].map(({ label, delta }) => (
                <button
                  key={`next-${label}`}
                  onClick={() => handleDateChange(delta as any)}
                  className="bg-night-700 hover:bg-night-600 py-2 rounded text-sm"
                >
                  +{label}
                </button>
              ))}
            </div>
            <div className="flex gap-2 mb-3">
              <button
                onClick={() => setPlaying(!state.isPlaying)}
                className={`flex-1 py-2 rounded flex items-center justify-center gap-2 ${
                  state.isPlaying
                    ? 'bg-cinnabar-600 hover:bg-cinnabar-700'
                    : 'bg-bronze-600 hover:bg-bronze-700'
                }`}
              >
                {state.isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                {state.isPlaying ? '暂停' : '播放'}
              </button>
              <select
                value={state.playbackSpeed}
                onChange={(e) => setPlaybackSpeed(Number(e.target.value))}
                className="bg-night-700 border border-bronze-700 rounded px-3"
              >
                <option value={0.5}>0.5x</option>
                <option value={1}>1x</option>
                <option value={2}>2x</option>
                <option value={5}>5x</option>
                <option value={10}>10x</option>
              </select>
            </div>
            <button
              onClick={() => setDate(new Date())}
              className="w-full py-2 bg-night-700 hover:bg-night-600 rounded text-sm"
            >
              重置到当前时间
            </button>
          </div>

          <div className="bg-night-800 rounded-lg border border-bronze-700 p-4">
            <h2 className="text-lg font-bold text-bronze-300 mb-4 flex items-center gap-2">
              <Cog className="w-5 h-5" /> 浑仪环圈角度
            </h2>
            <div className="space-y-3">
              {[
                { id: 'meridian', name: '子午环' },
                { id: 'equatorial', name: '赤道环' },
                { id: 'ecliptic', name: '黄道环' },
                { id: 'sightingTube', name: '窥管' },
              ].map(({ id, name }) => (
                <div key={id} className="flex justify-between items-center">
                  <span className="text-bronze-400">{name}</span>
                  <span className="font-mono text-bronze-100">
                    {(state.mechanism.rings[id as any]?.angle ?? 0).toFixed(2)}°
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-night-800 rounded-lg border border-bronze-700 p-4">
            <h2 className="text-lg font-bold text-bronze-300 mb-4 flex items-center gap-2">
              <Settings className="w-5 h-5" /> 岁差对比
            </h2>
            <button
              onClick={() => setShowEpochCompare(!showEpochCompare)}
              className="w-full py-2 bg-bronze-600 hover:bg-bronze-700 rounded text-sm mb-3"
            >
              {showEpochCompare ? '隐藏对比' : '显示历元对比'}
            </button>
            {showEpochCompare && selectedStar && (
              <div className="space-y-2">
                <p className="text-sm text-bronze-400">
                  选中: {selectedStar.chineseName} ({selectedStar.name})
                </p>
                {(['HAN', 'TANG', 'SONG', 'J2000'] as EpochName[]).map(epoch => {
                  const pos = getEpochStarPosition(selectedStar, epoch);
                  return (
                    <div key={epoch} className="text-xs bg-night-700 p-2 rounded">
                      <span className="text-bronze-400">{EPOCH_LABELS[epoch].name}:</span>
                      <span className="ml-2 font-mono">
                        RA {pos.ra.toFixed(2)}°, Dec {pos.dec.toFixed(2)}°
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        <div className="col-span-6 space-y-4">
          <div className="bg-night-800 rounded-lg border border-bronze-700 p-4">
            <h2 className="text-lg font-bold text-bronze-300 mb-4 flex items-center gap-2">
              <Star className="w-5 h-5" /> 主要恒星
            </h2>
            <div className="grid grid-cols-3 gap-2 max-h-80 overflow-y-auto">
              {stars.map(star => (
                <button
                  key={star.id}
                  onClick={() => setSelectedStarId(selectedStarId === star.id ? null : star.id)}
                  className={`p-3 rounded text-left text-sm transition-colors ${
                    selectedStarId === star.id
                      ? 'bg-bronze-600'
                      : 'bg-night-700 hover:bg-night-600'
                  }`}
                >
                  <div className="font-bold text-bronze-100">{star.chineseName}</div>
                  <div className="text-xs text-bronze-400">{star.name}</div>
                  <div className="text-xs text-bronze-500 mt-1">
                    星等: {star.magnitude.toFixed(2)}
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className="bg-night-800 rounded-lg border border-bronze-700 p-4">
            <h2 className="text-lg font-bold text-bronze-300 mb-4 flex items-center gap-2">
              <Globe className="w-5 h-5" /> 已保存星图
            </h2>
            {starCharts.length === 0 ? (
              <p className="text-bronze-500 text-center py-8">暂无保存的星图</p>
            ) : (
              <div className="space-y-2 max-h-60 overflow-y-auto">
                {starCharts.map((chart: any) => (
                  <div
                    key={chart.id}
                    className="bg-night-700 p-3 rounded flex justify-between items-center"
                  >
                    <div>
                      <div className="font-bold text-bronze-100">{chart.name}</div>
                      <div className="text-xs text-bronze-500">
                        {EPOCH_LABELS[chart.epoch as EpochName]?.name || chart.epoch} · {new Date(chart.observationTime).toLocaleDateString()}
                      </div>
                    </div>
                    <span className="text-xs text-bronze-400">
                      {chart.starChartData?.stars?.length || 0} 星
                    </span>
                  </div>
                ))}
              </div>
            )}
            <button
              onClick={() => saveStarChart(`星图_${Date.now()}`)}
              className="w-full mt-4 py-2 bg-bronze-600 hover:bg-bronze-700 rounded text-sm"
            >
              保存当前星图
            </button>
          </div>
        </div>

        <div className="col-span-3 space-y-4">
          <div className="bg-night-800 rounded-lg border border-bronze-700 p-4">
            <h2 className="text-lg font-bold text-bronze-300 mb-4 flex items-center gap-2">
              <Calendar className="w-5 h-5" /> 观测信息
            </h2>
            <div className="space-y-3 text-sm">
              <div>
                <span className="text-bronze-500">观测地点:</span>
                <span className="ml-2 text-bronze-100">北京</span>
              </div>
              <div>
                <span className="text-bronze-500">经度:</span>
                <span className="ml-2 font-mono text-bronze-100">
                  {state.observerLocation.lon.toFixed(1)}°E
                </span>
              </div>
              <div>
                <span className="text-bronze-500">纬度:</span>
                <span className="ml-2 font-mono text-bronze-100">
                  {state.observerLocation.lat.toFixed(1)}°N
                </span>
              </div>
              <div className="border-t border-bronze-700 pt-3 mt-3">
                <span className="text-bronze-500">当前历元:</span>
                <span className="ml-2 text-bronze-100">
                  {EPOCH_LABELS[state.currentEpoch]?.name}
                </span>
              </div>
              <div>
                <span className="text-bronze-500">历元时期:</span>
                <span className="ml-2 text-bronze-400 text-xs">
                  {EPOCH_LABELS[state.currentEpoch]?.period}
                </span>
              </div>
            </div>
          </div>

          <div className="bg-night-800 rounded-lg border border-bronze-700 p-4">
            <h2 className="text-lg font-bold text-bronze-300 mb-4">框架模块</h2>
            <div className="space-y-2 text-sm">
              <div className="bg-night-700 p-3 rounded">
                <div className="font-bold text-bronze-200">CoordinateConverter</div>
                <div className="text-xs text-bronze-500">天球坐标转换（赤道/黄道/地平/银道）</div>
              </div>
              <div className="bg-night-700 p-3 rounded">
                <div className="font-bold text-bronze-200">PrecessionModel</div>
                <div className="text-xs text-bronze-500">岁差模型与纪元星位存储</div>
              </div>
              <div className="bg-night-700 p-3 rounded">
                <div className="font-bold text-bronze-200">ArmillaryMechanism</div>
                <div className="text-xs text-bronze-500">浑仪机械传动模型（环圈联动）</div>
              </div>
              <div className="bg-night-700 p-3 rounded">
                <div className="font-bold text-bronze-200">StarChartGenerator</div>
                <div className="text-xs text-bronze-500">星图生成器与纪元星图</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AncientAstronomyDemo;
