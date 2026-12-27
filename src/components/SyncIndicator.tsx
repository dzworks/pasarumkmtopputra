import React from 'react';
import { useApp } from '../context/AppContext';

export const SyncIndicator: React.FC = () => {
  const { isOnline, pendingQueue } = useApp();

  if (!isOnline) {
    return (
      <div className="fixed top-5 right-4 z-50 bg-red-500 text-white border border-red-400 px-3 py-1.5 rounded-full flex items-center gap-2 text-[10px] font-bold shadow-md">
        <i className="fas fa-wifi-slash"></i>
        <span>Offline</span>
      </div>
    );
  }

  if (pendingQueue.length > 0) {
    return (
      <div className="fixed top-5 right-4 z-50 bg-amber-500 text-white border border-amber-300 px-3 py-1.5 rounded-full flex items-center gap-2 text-[10px] font-bold shadow-md">
        <i className="fas fa-circle-notch fa-spin"></i>
        <span>Syncing... ({pendingQueue.length})</span>
      </div>
    );
  }

  return (
    <div className="fixed top-5 right-4 z-50 bg-emerald-500 text-white border border-emerald-300 px-3 py-1.5 rounded-full flex items-center gap-2 text-[10px] font-bold shadow-md">
      <i className="fas fa-check-circle"></i>
      <span>Terhubung</span>
    </div>
  );
};
