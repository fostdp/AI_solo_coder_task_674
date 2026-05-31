import React, { useState, useEffect } from 'react';
import { Map, Eye, Trash2, Download, X, GitCompare, Clock, Calendar, Info } from 'lucide-react';
import { useSimulationStore } from '@/store/useSimulationStore';
import type { StarChartData } from '@shared/ancient-astronomy-types';

const EPOCH_LABELS: Record<string, { name: string; color: string }> = {
  HAN: { name: '汉代', color: '#4a8a4a' },
  TANG: { name: '唐代', color: '#4a4a8a' },
  SONG: { name: '宋代', color: '#8a8a4a' },
  B1950: { name: 'B1950', color: '#8a4a8a' },
  J2000: { name: 'J2000', color: '#c45c5c' },
  MODERN: { name: '现代', color: '#4a8a8a' }
};

interface StarChartPanelProps {
  isOpen: boolean;
  onClose: () => void;
}

export const StarChartPanel: React.FC<StarChartPanelProps> = ({ isOpen, onClose }) => {
  const {
    starCharts,
    loadStarCharts,
    deleteStarChart,
    setOverlayStarChart,
    overlayStarChart,
    currentDate,
    currentEpoch
  } = useSimulationStore();

  const [selectedChart, setSelectedChart] = useState<StarChartData | null>(null);
  const [isDeleting, setIsDeleting] = useState<number | null>(null);

  useEffect(() => {
    if (isOpen) {
      loadStarCharts();
    }
  }, [isOpen, loadStarCharts]);

  const handleViewChart = (chart: any) => {
    if (chart.starChartData) {
      setOverlayStarChart(chart.starChartData);
      setSelectedChart(chart.starChartData);
    }
  };

  const handleClearOverlay = () => {
    setOverlayStarChart(null);
    setSelectedChart(null);
  };

  const handleDelete = async (id: number) => {
    setIsDeleting(id);
    try {
      await deleteStarChart(id);
      if (selectedChart && overlayStarChart && id === (selectedChart as any).id) {
        handleClearOverlay();
      }
    } finally {
      setIsDeleting(null);
    }
  };

  const exportChartToCSV = (chart: any) => {
    if (!chart.starChartData?.stars) return;

    const headers = ['中文名', '英文名', '星等', '赤经(°)', '赤纬(°)', '方位角', '高度角'];
    const rows = chart.starChartData.stars.map((s: any) => [
      s.chineseName || '',
      s.name || '',
      s.magnitude?.toFixed(2) || '',
      s.equatorialPos?.ra?.toFixed(2) || s.ra?.toFixed(2) || '',
      s.equatorialPos?.dec?.toFixed(2) || s.dec?.toFixed(2) || '',
      s.horizontalPos?.az?.toFixed(2) || '',
      s.horizontalPos?.alt?.toFixed(2) || ''
    ]);

    const csv = [headers, ...rows].map(row => row.join(',')).join('\n');
    const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${chart.name}_星表.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  if (!isOpen) return null;

  const epochInfo = EPOCH_LABELS[currentEpoch] || { name: currentEpoch, color: '#888' };

  return (
    <div className="absolute right-4 top-1/2 -translate-y-1/2 w-80 bg-night-900/95 backdrop-blur-sm border border-bronze-700/50 rounded-lg shadow-xl overflow-hidden">
      <div className="bg-night-800/50 px-4 py-3 border-b border-bronze-700/30 flex items-center justify-between">
        <h3 className="text-bronze-300 font-bold flex items-center gap-2" style={{ fontFamily: '"Noto Serif SC", serif' }}>
          <Map className="w-5 h-5" />
          星图管理
        </h3>
        <button
          onClick={onClose}
          className="text-bronze-500 hover:text-bronze-300 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="p-4 max-h-[60vh] overflow-y-auto">
        <div className="bg-night-800/30 rounded-lg p-3 mb-4">
          <div className="text-xs text-bronze-400 mb-2">当前观测</div>
          <div className="flex items-center justify-between">
            <div>
              <div className="text-bronze-100 text-sm">{currentDate.toLocaleDateString('zh-CN')}</div>
              <div className="text-bronze-500 text-xs">{currentDate.toLocaleTimeString('zh-CN')}</div>
            </div>
            <div
              className="px-2 py-1 rounded text-xs font-bold"
              style={{ backgroundColor: `${epochInfo.color}30`, color: epochInfo.color }}
            >
              {epochInfo.name}
            </div>
          </div>
        </div>

        {overlayStarChart && (
          <div className="bg-bronze-900/30 border border-bronze-600/50 rounded-lg p-3 mb-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-bronze-200 text-sm font-bold">正在叠加显示</span>
              <button
                onClick={handleClearOverlay}
                className="text-xs text-cinnabar-400 hover:text-cinnabar-300"
              >
                清除
              </button>
            </div>
            <div className="text-bronze-300 text-xs">
              <div>{(overlayStarChart as any).name || '星图'}</div>
              <div className="text-bronze-500">
                历元: {overlayStarChart.epoch} | {overlayStarChart.stars?.length || 0} 星
              </div>
            </div>
          </div>
        )}

        {starCharts.length === 0 ? (
          <div className="text-center py-8">
            <Map className="w-12 h-12 text-bronze-700 mx-auto mb-3" />
            <p className="text-bronze-500 text-sm">暂无保存的星图</p>
            <p className="text-bronze-600 text-xs mt-1">在左侧控制面板点击"保存星图"</p>
          </div>
        ) : (
          <div className="space-y-3">
            {starCharts.map((chart: any) => {
              const chartEpoch = EPOCH_LABELS[chart.epoch] || { name: chart.epoch, color: '#888' };
              const isOverlay = selectedChart && (selectedChart as any).id === chart.id;

              return (
                <div
                  key={chart.id}
                  className={`bg-night-800/50 rounded-lg p-3 border transition-all ${
                    isOverlay
                      ? 'border-bronze-500 shadow-lg shadow-bronze-500/20'
                      : 'border-bronze-800/30 hover:border-bronze-700/50'
                  }`}
                >
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-bronze-200 font-bold text-sm truncate">{chart.name}</span>
                        <span
                          className="px-1.5 py-0.5 rounded text-xs"
                          style={{ backgroundColor: `${chartEpoch.color}30`, color: chartEpoch.color }}
                        >
                          {chartEpoch.name}
                        </span>
                      </div>
                      <div className="text-bronze-500 text-xs mt-1 flex items-center gap-1">
                        <Calendar className="w-3 h-3" />
                        {new Date(chart.observationTime).toLocaleDateString('zh-CN')}
                        <Clock className="w-3 h-3 ml-2" />
                        {new Date(chart.observationTime).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })}
                      </div>
                    </div>
                  </div>

                  {chart.note && (
                    <p className="text-bronze-500 text-xs mb-2 line-clamp-2">{chart.note}</p>
                  )}

                  <div className="flex items-center justify-between text-xs">
                    <div className="text-bronze-500 flex items-center gap-1">
                      <Info className="w-3 h-3" />
                      {chart.starChartData?.stars?.length || 0} 颗恒星
                      {chart.starChartData?.planets?.length ? ` · ${chart.starChartData.planets.length} 颗行星` : ''}
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => handleViewChart(chart)}
                        className={`p-1.5 rounded transition-colors ${
                          isOverlay
                            ? 'bg-bronze-600 text-white'
                            : 'hover:bg-night-700 text-bronze-400 hover:text-bronze-200'
                        }`}
                        title="叠加显示"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => exportChartToCSV(chart)}
                        className="p-1.5 rounded hover:bg-night-700 text-bronze-400 hover:text-bronze-200 transition-colors"
                        title="导出星表"
                      >
                        <Download className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleDelete(chart.id)}
                        disabled={isDeleting === chart.id}
                        className="p-1.5 rounded hover:bg-night-700 text-cinnabar-500 hover:text-cinnabar-400 transition-colors disabled:opacity-50"
                        title="删除星图"
                      >
                        {isDeleting === chart.id ? (
                          <div className="w-3.5 h-3.5 border-2 border-cinnabar-500 border-t-transparent rounded-full animate-spin" />
                        ) : (
                          <Trash2 className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="bg-night-800/30 border-t border-bronze-700/30 px-4 py-3">
        <div className="text-xs text-bronze-500 flex items-center gap-2">
          <GitCompare className="w-3.5 h-3.5" />
          <span>星图数据包含完整星表，支持科学分析</span>
        </div>
      </div>
    </div>
  );
};

export default StarChartPanel;
