import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { FailedQueueItem } from '../types';

const formatFailedLabel = (item: FailedQueueItem): string => {
  if (item.type === 'RETRIBUSI') {
    const ids = Array.isArray(item.data?.linkedLapak) && item.data.linkedLapak.length > 0
      ? item.data.linkedLapak.join(', ')
      : item.data?.idLapak || '-';
    return `Retribusi ${ids}${item.data?.namaPenyewa ? ` · ${item.data.namaPenyewa}` : ''}`;
  }
  if (item.type === 'MASUK') {
    return `Pemasukan · ${item.data?.kategori || 'Umum'}`;
  }
  return `Pengeluaran · ${item.data?.kategori || 'Operasional'}`;
};

export const SyncIndicator: React.FC = () => {
  const {
    isOnline,
    isSyncing,
    pendingQueue,
    failedQueue,
    retryFailedItem,
    dismissFailedItem
  } = useApp();
  const [isPanelOpen, setIsPanelOpen] = useState(false);

  return (
    <>
      {failedQueue.length > 0 ? (
        <button
          type="button"
          onClick={() => setIsPanelOpen(true)}
          className="fixed top-4 right-4 z-50 bg-rose-600 hover:bg-rose-700 text-white border border-rose-400 px-3 py-2 rounded-full flex items-center gap-2 text-[11px] font-bold shadow-md active:scale-95 transition"
          aria-label="Lihat transaksi gagal sinkron"
        >
          <i className="fas fa-exclamation-triangle"></i>
          <span>Gagal ({failedQueue.length})</span>
        </button>
      ) : !isOnline ? (
        <div className="fixed top-5 right-4 z-50 bg-red-500 text-white border border-red-400 px-3 py-1.5 rounded-full flex items-center gap-2 text-[10px] font-bold shadow-md">
          <i className="fas fa-wifi-slash"></i>
          <span>{pendingQueue.length > 0 ? `Offline (${pendingQueue.length})` : 'Offline'}</span>
        </div>
      ) : pendingQueue.length > 0 || isSyncing ? (
        <div className="fixed top-5 right-4 z-50 bg-amber-500 text-white border border-amber-300 px-3 py-1.5 rounded-full flex items-center gap-2 text-[10px] font-bold shadow-md">
          <i className="fas fa-circle-notch fa-spin"></i>
          <span>Syncing... ({pendingQueue.length})</span>
        </div>
      ) : (
        <div className="fixed top-5 right-4 z-50 bg-emerald-500 text-white border border-emerald-300 px-3 py-1.5 rounded-full flex items-center gap-2 text-[10px] font-bold shadow-md">
          <i className="fas fa-check-circle"></i>
          <span>Terhubung</span>
        </div>
      )}

      {isPanelOpen && failedQueue.length > 0 && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center px-4">
          <div className="bg-white w-full max-w-sm rounded-2xl shadow-2xl overflow-hidden">
            <div className="bg-rose-600 p-4 flex justify-between items-center text-white">
              <h3 className="font-bold text-sm flex items-center gap-2">
                <i className="fas fa-triangle-exclamation"></i>
                Transaksi Gagal Sinkron ({failedQueue.length})
              </h3>
              <button
                type="button"
                onClick={() => setIsPanelOpen(false)}
                className="min-w-[36px] min-h-[36px] flex items-center justify-center text-rose-100 hover:text-white"
                aria-label="Tutup"
              >
                <i className="fas fa-times"></i>
              </button>
            </div>

            <div className="p-4 max-h-80 overflow-y-auto divide-y divide-gray-100">
              {failedQueue.map(item => (
                <div key={item.id} className="py-3 first:pt-0 last:pb-0 space-y-2">
                  <div>
                    <p className="text-xs font-bold text-gray-900">
                      {formatFailedLabel(item)}
                    </p>
                    <p className="text-[11px] text-rose-700 font-medium mt-0.5 leading-snug">
                      {item.reason}
                    </p>
                    <p className="text-[10px] text-gray-400 mt-0.5 tabular-nums">
                      Ditolak pukul {item.failedAt}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => retryFailedItem(item.id)}
                      className="flex-1 bg-blue-600 hover:bg-blue-700 text-white py-2 px-3 rounded-xl text-xs font-bold transition active:scale-95"
                    >
                      Kirim Ulang
                    </button>
                    <button
                      type="button"
                      onClick={() => dismissFailedItem(item.id)}
                      className="bg-gray-100 hover:bg-gray-200 text-gray-700 py-2 px-3 rounded-xl text-xs font-bold transition active:scale-95"
                    >
                      Hapus
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
