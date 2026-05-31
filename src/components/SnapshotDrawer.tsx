import { X, Trash2, Download, Calendar, Clock } from 'lucide-react';
import { useSimulationStore } from '@/store/useSimulationStore';
import { useState } from 'react';

export function SnapshotDrawer() {
  const {
    snapshots,
    showSnapshotDrawer,
    setShowSnapshotDrawer,
    deleteSnapshot,
    loadSnapshot
  } = useSimulationStore();

  const [deleteConfirm, setDeleteConfirm] = useState<number | null>(null);

  if (!showSnapshotDrawer) return null;

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleString('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const handleDelete = async (id: number) => {
    if (deleteConfirm === id) {
      await deleteSnapshot(id);
      setDeleteConfirm(null);
    } else {
      setDeleteConfirm(id);
      setTimeout(() => setDeleteConfirm(null), 3000);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        onClick={() => setShowSnapshotDrawer(false)}
      />
      <div className="relative w-96 h-full bg-night-900 border-l border-bronze-700/50 shadow-2xl overflow-hidden flex flex-col">
        <div className="flex items-center justify-between p-4 border-b border-bronze-700/30">
          <h3 className="text-bronze-300 font-bold text-lg flex items-center gap-2" style={{ fontFamily: '"Noto Serif SC", serif' }}>
            <Download className="w-5 h-5" />
            观测快照
          </h3>
          <button
            onClick={() => setShowSnapshotDrawer(false)}
            className="p-2 text-bronze-400 hover:text-bronze-200 hover:bg-night-800 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          {snapshots.length === 0 ? (
            <div className="text-center py-12 text-bronze-400/60">
              <Calendar className="w-12 h-12 mx-auto mb-3 opacity-50" />
              <p>暂无观测快照</p>
              <p className="text-sm mt-1">点击底部"保存快照"按钮保存当前观测状态</p>
            </div>
          ) : (
            <div className="space-y-3">
              {snapshots.map((snapshot) => (
                <div
                  key={snapshot.id}
                  className="bg-night-800/50 border border-bronze-700/30 rounded-lg p-4 hover:border-bronze-600/50 transition-colors group"
                >
                  <div className="flex items-start justify-between mb-2">
                    <h4 className="text-bronze-200 font-medium">{snapshot.name}</h4>
                    <button
                      onClick={() => handleDelete(snapshot.id)}
                      className={`p-1.5 rounded transition-colors ${
                        deleteConfirm === snapshot.id
                          ? 'bg-cinnabar-500 text-white'
                          : 'text-bronze-400 hover:text-cinnabar-500 hover:bg-night-700 opacity-0 group-hover:opacity-100'
                      }`}
                      title={deleteConfirm === snapshot.id ? '再次点击确认删除' : '删除快照'}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  
                  <div className="space-y-1 text-xs text-bronze-300/70 mb-3">
                    <div className="flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      <span>观测时间: {formatDate(snapshot.observationTime)}</span>
                    </div>
                    <div className="font-mono">
                      目标: RA {snapshot.targetRa.toFixed(1)}°, Dec {snapshot.targetDec.toFixed(1)}°
                    </div>
                  </div>

                  {snapshot.note && (
                    <p className="text-xs text-bronze-400/60 italic mb-3 border-l-2 border-bronze-600/50 pl-2">
                      {snapshot.note}
                    </p>
                  )}

                  <button
                    onClick={() => {
                      loadSnapshot(snapshot);
                      setShowSnapshotDrawer(false);
                    }}
                    className="w-full py-2 bg-bronze-700/50 hover:bg-bronze-600/70 text-bronze-100 rounded text-sm transition-colors"
                  >
                    加载此快照
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
