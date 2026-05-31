import { Save, BookOpen, Settings, Crosshair, Map } from 'lucide-react';
import { useSimulationStore } from '@/store/useSimulationStore';
import { useState } from 'react';

interface BottomControlBarProps {
  onOpenStarCharts: () => void;
}

export function BottomControlBar({ onOpenStarCharts }: BottomControlBarProps) {
  const {
    saveSnapshot,
    setShowSnapshotDrawer,
    setTarget,
    targetRa,
    targetDec,
    armillaryRotation
  } = useSimulationStore();

  const [showSaveDialog, setShowSaveDialog] = useState(false);
  const [snapshotName, setSnapshotName] = useState('');
  const [snapshotNote, setSnapshotNote] = useState('');

  const handleSave = async () => {
    if (!snapshotName.trim()) return;
    
    await saveSnapshot({
      name: snapshotName,
      note: snapshotNote || undefined
    });
    
    setShowSaveDialog(false);
    setSnapshotName('');
    setSnapshotNote('');
  };

  return (
    <>
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-4 bg-night-900/90 backdrop-blur-sm border border-bronze-700/50 rounded-lg px-6 py-3 shadow-lg">
        <div className="flex items-center gap-3 pr-4 border-r border-bronze-700/30">
          <Crosshair className="w-5 h-5 text-bronze-400" />
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs">
              <span className="text-bronze-400">赤经:</span>
              <input
                type="number"
                value={targetRa.toFixed(1)}
                onChange={(e) => setTarget(parseFloat(e.target.value) || 0, targetDec)}
                className="w-20 bg-night-800 border border-bronze-700/50 rounded px-2 py-1 text-bronze-100 font-mono text-center focus:outline-none focus:border-bronze-500"
                min="0"
                max="360"
                step="0.1"
              />
              <span className="text-bronze-300">°</span>
            </div>
            <div className="flex items-center gap-2 text-xs">
              <span className="text-bronze-400">赤纬:</span>
              <input
                type="number"
                value={targetDec.toFixed(1)}
                onChange={(e) => setTarget(targetRa, parseFloat(e.target.value) || 0)}
                className="w-20 bg-night-800 border border-bronze-700/50 rounded px-2 py-1 text-bronze-100 font-mono text-center focus:outline-none focus:border-bronze-500"
                min="-90"
                max="90"
                step="0.1"
              />
              <span className="text-bronze-300">°</span>
            </div>
          </div>
        </div>

        <button
          onClick={() => setShowSaveDialog(true)}
          className="flex items-center gap-2 px-4 py-2 bg-bronze-600 hover:bg-bronze-500 text-white rounded-lg transition-colors"
        >
          <Save className="w-4 h-4" />
          <span className="text-sm font-medium">保存快照</span>
        </button>

        <button
          onClick={() => setShowSnapshotDrawer(true)}
          className="flex items-center gap-2 px-4 py-2 bg-night-800 hover:bg-night-700 text-bronze-300 rounded-lg transition-colors"
        >
          <BookOpen className="w-4 h-4" />
          <span className="text-sm font-medium">历史快照</span>
        </button>

        <button
          onClick={onOpenStarCharts}
          className="flex items-center gap-2 px-4 py-2 bg-bronze-800/50 hover:bg-bronze-700/50 text-bronze-200 rounded-lg transition-colors"
        >
          <Map className="w-4 h-4" />
          <span className="text-sm font-medium">星图管理</span>
        </button>

        <div className="flex items-center gap-2 pl-4 border-l border-bronze-700/30">
          <div className="text-xs space-y-0.5">
            <div className="text-bronze-500">
              子午: <span className="text-bronze-300 font-mono">{armillaryRotation.meridianRing.toFixed(1)}°</span>
            </div>
            <div className="text-bronze-500">
              赤道: <span className="text-bronze-300 font-mono">{armillaryRotation.equatorialRing.toFixed(1)}°</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 pl-4 border-l border-bronze-700/30">
          <Settings className="w-4 h-4 text-bronze-400" />
          <span className="text-xs text-bronze-400">浑天仪 v1.0</span>
        </div>
      </div>

      {showSaveDialog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => setShowSaveDialog(false)}
          />
          <div className="relative bg-night-900 border border-bronze-700/50 rounded-xl p-6 w-96 shadow-2xl">
            <h3 className="text-bronze-300 font-bold text-lg mb-4" style={{ fontFamily: '"Noto Serif SC", serif' }}>
              保存观测快照
            </h3>
            
            <div className="space-y-4">
              <div>
                <label className="block text-bronze-300 text-sm mb-1">快照名称</label>
                <input
                  type="text"
                  value={snapshotName}
                  onChange={(e) => setSnapshotName(e.target.value)}
                  placeholder="例如：冬至子夜星空"
                  className="w-full bg-night-800 border border-bronze-700/50 rounded-lg px-3 py-2 text-bronze-100 placeholder-bronze-500/50 focus:outline-none focus:border-bronze-500"
                  autoFocus
                />
              </div>
              
              <div>
                <label className="block text-bronze-300 text-sm mb-1">备注（可选）</label>
                <textarea
                  value={snapshotNote}
                  onChange={(e) => setSnapshotNote(e.target.value)}
                  placeholder="记录观测心得..."
                  rows={3}
                  className="w-full bg-night-800 border border-bronze-700/50 rounded-lg px-3 py-2 text-bronze-100 placeholder-bronze-500/50 focus:outline-none focus:border-bronze-500 resize-none"
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  onClick={() => setShowSaveDialog(false)}
                  className="flex-1 py-2 bg-night-800 hover:bg-night-700 text-bronze-300 rounded-lg transition-colors"
                >
                  取消
                </button>
                <button
                  onClick={handleSave}
                  disabled={!snapshotName.trim()}
                  className="flex-1 py-2 bg-bronze-600 hover:bg-bronze-500 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg transition-colors"
                >
                  保存
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
