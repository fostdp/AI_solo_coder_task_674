import { Play, Pause, RotateCcw, Calendar, Clock, ChevronUp, ChevronDown, Save, BarChart3, Map, GitCompare } from 'lucide-react';
import { useSimulationStore } from '@/store/useSimulationStore';
import { useEffect, useState } from 'react';
import type { EpochName } from '@shared/ancient-astronomy-types';

const EPOCH_OPTIONS: { value: EpochName; label: string; period: string }[] = [
  { value: 'HAN', label: '汉代', period: '前206-220' },
  { value: 'TANG', label: '唐代', period: '618-907' },
  { value: 'SONG', label: '宋代', period: '960-1279' },
  { value: 'B1950', label: 'B1950', period: '1950' },
  { value: 'J2000', label: 'J2000', period: '2000' },
  { value: 'MODERN', label: '现代', period: '至今' },
];

export function TimeControlPanel() {
  const {
    currentDate,
    isPlaying,
    playbackSpeed,
    currentEpoch,
    astronomicalSummary,
    setDate,
    setPlaying,
    setPlaybackSpeed,
    setEpoch,
    saveStarChart,
    loadStarCharts,
    setShowEpochComparison,
    showEpochComparison,
    comparisonStar,
    setComparisonStar
  } = useSimulationStore();

  const [isSaving, setIsSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!isPlaying) return;

    const interval = setInterval(() => {
      setDate(new Date(currentDate.getTime() + 60000 * playbackSpeed));
    }, 100);

    return () => clearInterval(interval);
  }, [isPlaying, playbackSpeed, currentDate, setDate]);

  const handleYear = (delta: number) => {
    const newDate = new Date(currentDate);
    newDate.setFullYear(newDate.getFullYear() + delta);
    setDate(newDate);
  };

  const handleMonth = (delta: number) => {
    const newDate = new Date(currentDate);
    newDate.setMonth(newDate.getMonth() + delta);
    setDate(newDate);
  };

  const handleDay = (delta: number) => {
    const newDate = new Date(currentDate);
    newDate.setDate(newDate.getDate() + delta);
    setDate(newDate);
  };

  const handleHour = (delta: number) => {
    const newDate = new Date(currentDate);
    newDate.setHours(newDate.getHours() + delta);
    setDate(newDate);
  };

  const resetToNow = () => {
    setDate(new Date());
    setEpoch('J2000');
  };

  const handleSaveStarChart = async () => {
    setIsSaving(true);
    setSaveMessage(null);
    try {
      const epochLabel = EPOCH_OPTIONS.find(e => e.value === currentEpoch)?.label || currentEpoch;
      const name = `${epochLabel}_${currentDate.getFullYear()}年${currentDate.getMonth() + 1}月${currentDate.getDate()}日星图`;
      const note = `${epochLabel}时期星图，观测时间: ${currentDate.toLocaleString()}`;
      const success = await saveStarChart(name, note);
      if (success) {
        setSaveMessage('✓ 星图保存成功');
        await loadStarCharts();
      } else {
        setSaveMessage('✗ 星图保存失败');
      }
    } catch {
      setSaveMessage('✗ 星图保存失败');
    } finally {
      setIsSaving(false);
      setTimeout(() => setSaveMessage(null), 3000);
    }
  };

  const formatDate = (date: Date) => {
    return date.toLocaleDateString('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    });
  };

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString('zh-CN', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false
    });
  };

  const getYearDescription = () => {
    const year = currentDate.getFullYear();
    if (year < 300) return '（汉代）';
    if (year < 900) return '（唐代）';
    if (year < 1400) return '（宋代）';
    if (year < 1975) return '（近代）';
    return '（现代）';
  };

  return (
    <div className="absolute left-4 top-1/2 -translate-y-1/2 w-64 bg-night-900/90 backdrop-blur-sm border border-bronze-700/50 rounded-lg p-4 shadow-lg max-h-[90vh] overflow-y-auto">
      <h3 className="text-bronze-300 font-bold text-lg mb-4 flex items-center gap-2" style={{ fontFamily: '"Noto Serif SC", serif' }}>
        <Calendar className="w-5 h-5" />
        时间控制
      </h3>

      <div className="space-y-4">
        <div>
          <div className="flex items-center justify-between mb-2">
            <span className="text-bronze-200 text-sm">日期</span>
            <span className="text-bronze-100 font-mono text-sm">{formatDate(currentDate)}</span>
          </div>
          <div className="text-xs text-bronze-500 mb-2">{getYearDescription()}</div>
          <div className="grid grid-cols-3 gap-2">
            <div className="text-center">
              <button
                onClick={() => handleYear(1)}
                className="w-full p-1 text-bronze-300 hover:text-bronze-100 hover:bg-bronze-800/50 rounded transition-colors"
              >
                <ChevronUp className="w-4 h-4 mx-auto" />
              </button>
            </div>
            <div className="text-bronze-100 font-mono text-xs flex items-center justify-center">
              {currentDate.getFullYear()}
            </div>
            <div className="text-center">
              <button
                onClick={() => handleYear(-1)}
                className="w-full p-1 text-bronze-300 hover:text-bronze-100 hover:bg-bronze-800/50 rounded transition-colors"
              >
                <ChevronDown className="w-4 h-4 mx-auto" />
              </button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2 text-center text-xs">
          <div>
            <button
              onClick={() => handleMonth(1)}
              className="w-full p-1 text-bronze-300 hover:text-bronze-100 hover:bg-bronze-800/50 rounded transition-colors"
            >
              <ChevronUp className="w-3 h-3 mx-auto" />
            </button>
            <div className="text-bronze-100 font-mono">{String(currentDate.getMonth() + 1).padStart(2, '0')}月</div>
            <button
              onClick={() => handleMonth(-1)}
              className="w-full p-1 text-bronze-300 hover:text-bronze-100 hover:bg-bronze-800/50 rounded transition-colors"
            >
              <ChevronDown className="w-3 h-3 mx-auto" />
            </button>
          </div>
          <div>
            <button
              onClick={() => handleDay(1)}
              className="w-full p-1 text-bronze-300 hover:text-bronze-100 hover:bg-bronze-800/50 rounded transition-colors"
            >
              <ChevronUp className="w-3 h-3 mx-auto" />
            </button>
            <div className="text-bronze-100 font-mono">{String(currentDate.getDate()).padStart(2, '0')}日</div>
            <button
              onClick={() => handleDay(-1)}
              className="w-full p-1 text-bronze-300 hover:text-bronze-100 hover:bg-bronze-800/50 rounded transition-colors"
            >
              <ChevronDown className="w-3 h-3 mx-auto" />
            </button>
          </div>
          <div>
            <button
              onClick={() => handleHour(1)}
              className="w-full p-1 text-bronze-300 hover:text-bronze-100 hover:bg-bronze-800/50 rounded transition-colors"
            >
              <ChevronUp className="w-3 h-3 mx-auto" />
            </button>
            <div className="text-bronze-100 font-mono">{String(currentDate.getHours()).padStart(2, '0')}时</div>
            <button
              onClick={() => handleHour(-1)}
              className="w-full p-1 text-bronze-300 hover:text-bronze-100 hover:bg-bronze-800/50 rounded transition-colors"
            >
              <ChevronDown className="w-3 h-3 mx-auto" />
            </button>
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-2">
            <span className="text-bronze-200 text-sm flex items-center gap-1">
              <Clock className="w-4 h-4" />
              时刻
            </span>
            <span className="text-bronze-100 font-mono text-sm">{formatTime(currentDate)}</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex-1">
              <input
                type="range"
                min="0"
                max="1439"
                value={currentDate.getHours() * 60 + currentDate.getMinutes()}
                onChange={(e) => {
                  const minutes = parseInt(e.target.value);
                  const newDate = new Date(currentDate);
                  newDate.setHours(Math.floor(minutes / 60), minutes % 60);
                  setDate(newDate);
                }}
                className="w-full h-2 bg-night-800 rounded-lg appearance-none cursor-pointer accent-bronze-500"
              />
            </div>
          </div>
        </div>

        <div className="border-t border-bronze-700/30 pt-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-bronze-200 text-sm">历元</span>
            <select
              value={currentEpoch}
              onChange={(e) => setEpoch(e.target.value as EpochName)}
              className="bg-night-800 border border-bronze-700/50 rounded px-2 py-1 text-bronze-100 text-xs"
            >
              {EPOCH_OPTIONS.map(opt => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
            </select>
          </div>
          {astronomicalSummary?.poleStar && (
            <div className="bg-night-800/50 rounded p-2 text-xs">
              <div className="text-bronze-400">当前北极星:</div>
              <div className="text-bronze-200 font-bold">{astronomicalSummary.poleStar.chineseName}</div>
              <div className="text-bronze-500 text-xs">{astronomicalSummary.poleStar.historicalNote}</div>
            </div>
          )}
        </div>

        <div className="border-t border-bronze-700/30 pt-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-bronze-200 text-sm">播放速度</span>
            <span className="text-bronze-100 font-mono text-sm">{playbackSpeed}x</span>
          </div>
          <div className="flex gap-2">
            {[0.5, 1, 2, 5, 10].map((speed) => (
              <button
                key={speed}
                onClick={() => setPlaybackSpeed(speed)}
                className={`flex-1 py-1 px-2 text-xs rounded transition-colors ${
                  playbackSpeed === speed
                    ? 'bg-bronze-600 text-white'
                    : 'bg-night-800 text-bronze-300 hover:bg-night-700'
                }`}
              >
                {speed}x
              </button>
            ))}
          </div>
        </div>

        <div className="border-t border-bronze-700/30 pt-4">
          <div className="text-bronze-200 text-sm mb-2">星图操作</div>
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={handleSaveStarChart}
              disabled={isSaving}
              className="py-2 px-3 bg-bronze-600 hover:bg-bronze-500 disabled:opacity-50 text-white text-xs rounded flex items-center justify-center gap-1 transition-colors"
            >
              <Save className="w-3 h-3" />
              {isSaving ? '保存中...' : '保存星图'}
            </button>
            <button
              onClick={() => setShowEpochComparison(!showEpochComparison)}
              className={`py-2 px-3 text-xs rounded flex items-center justify-center gap-1 transition-colors ${
                showEpochComparison
                  ? 'bg-cinnabar-600 text-white'
                  : 'bg-night-800 text-bronze-300 hover:bg-night-700'
              }`}
            >
              <GitCompare className="w-3 h-3" />
              岁差对比
            </button>
          </div>
          {saveMessage && (
            <div className={`text-xs mt-2 text-center ${
              saveMessage.includes('成功') ? 'text-green-400' : 'text-cinnabar-400'
            }`}>
              {saveMessage}
            </div>
          )}
        </div>

        <div className="flex gap-2">
          <button
            onClick={() => setPlaying(!isPlaying)}
            className={`flex-1 py-2 rounded flex items-center justify-center gap-2 font-medium transition-all ${
              isPlaying
                ? 'bg-cinnabar-500 hover:bg-cinnabar-600 text-white'
                : 'bg-bronze-600 hover:bg-bronze-500 text-white'
            }`}
          >
            {isPlaying ? (
              <>
                <Pause className="w-4 h-4" /> 暂停
              </>
            ) : (
              <>
                <Play className="w-4 h-4" /> 播放
              </>
            )}
          </button>
          <button
            onClick={resetToNow}
            className="px-4 py-2 bg-night-800 hover:bg-night-700 text-bronze-300 rounded flex items-center gap-1 transition-colors"
            title="重置到当前时间"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
