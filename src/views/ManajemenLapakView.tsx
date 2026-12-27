import React, { useState, useEffect, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import * as api from '../services/api';
import { LapakInfo } from '../types';

export const ManajemenLapakView: React.FC = () => {
  const {
    masterData,
    merchantLists,
    isMerchantListsSyncing,
    refreshMasterData,
    refreshMerchantLists,
    refreshAttendanceReport,
    switchView,
    openReplaceMerchantModal,
    openEditMerchantModal,
    openQrModal,
    showSuccess,
    setIsLoading
  } = useApp();

  const [filterMode, setFilterMode] = useState<'ALL' | 'MULTI' | 'EMPTY'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [moveSourceLapak, setMoveSourceLapak] = useState<LapakInfo | null>(null);
  const [moveTargetId, setMoveTargetId] = useState('');

  useEffect(() => {
    refreshMasterData();
    refreshMerchantLists();
  }, []);

  const allStalls = useMemo<LapakInfo[]>(() => {
    if (!masterData?.lapak) return [];
    return Object.values(masterData.lapak).sort((a, b) =>
      a.id.localeCompare(b.id, 'id', { numeric: true })
    );
  }, [masterData]);

  const emptyStalls = useMemo(
    () => allStalls.filter(s => s.status === 'Kosong' || s.nama === 'Kosong' || !s.idPedagang),
    [allStalls]
  );

  const multiCount = useMemo(
    () => allStalls.filter(s => (s.linkedLapak?.length || 0) > 1 && s.status !== 'Kosong').length,
    [allStalls]
  );

  const filteredStalls = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allStalls.filter(s => {
      const isVacant = s.status === 'Kosong' || s.nama === 'Kosong';
      if (filterMode === 'MULTI' && ((s.linkedLapak?.length || 0) <= 1 || isVacant)) return false;
      if (filterMode === 'EMPTY' && !isVacant) return false;
      if (!q) return true;
      return (
        s.id.toLowerCase().includes(q) ||
        (s.nama || '').toLowerCase().includes(q) ||
        (s.jenis || '').toLowerCase().includes(q)
      );
    });
  }, [allStalls, filterMode, searchQuery]);

  const handleDetachLapak = async (stall: LapakInfo) => {
    if (!confirm(`Lepaskan lapak ${stall.id} dari ${stall.nama}? Lapak akan menjadi Kosong.`)) return;
    setIsLoading(true, 'GENERAL');
    try {
      const res = await api.manageStallBinding({ operation: 'DETACH', lapakId: stall.id });
      await Promise.all([refreshMasterData(), refreshMerchantLists(), refreshAttendanceReport()]);
      setIsLoading(false);
      showSuccess(res.message || `Lapak ${stall.id} berhasil dilepas.`);
    } catch (err) {
      setIsLoading(false);
      alert('Gagal melepas lapak: ' + err);
    }
  };

  const handleConfirmMove = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!moveSourceLapak || !moveTargetId) return;
    setIsLoading(true, 'GENERAL');
    try {
      const res = await api.manageStallBinding({
        operation: 'MOVE',
        fromLapakId: moveSourceLapak.id,
        toLapakId: moveTargetId
      });
      await Promise.all([refreshMasterData(), refreshMerchantLists(), refreshAttendanceReport()]);
      setIsLoading(false);
      setMoveSourceLapak(null);
      setMoveTargetId('');
      showSuccess(res.message || 'Berhasil pindah lapak!');
    } catch (err) {
      setIsLoading(false);
      alert('Gagal memindahkan lapak: ' + err);
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 flex flex-col max-w-md mx-auto relative pb-24">
      {/* Header */}
      <div className="bg-slate-900 p-4 text-white flex items-center justify-between shadow-md sticky top-0 z-30">
        <div className="flex items-center gap-3">
          <button onClick={() => switchView('viewDashboard')} className="p-1 min-w-[36px]">
            <i className="fas fa-arrow-left text-lg"></i>
          </button>
          <div>
            <h2 className="font-bold text-base leading-tight">Manajemen Lapak & Pedagang</h2>
            <p className="text-[11px] text-slate-300 tabular-nums">
              {allStalls.length} lapak · {merchantLists?.activeMerchants.length || 0} pedagang aktif
            </p>
          </div>
        </div>
        {isMerchantListsSyncing && (
          <i className="fas fa-sync-alt fa-spin text-xs text-blue-300" aria-hidden="true"></i>
        )}
      </div>

      <div className="p-4 space-y-3">
        {/* Search */}
        <div className="relative">
          <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-gray-400">
            <i className="fas fa-search text-sm"></i>
          </span>
          <input
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-3 bg-white border border-gray-300 rounded-xl text-xs font-semibold text-gray-800 shadow-xs focus:ring-2 focus:ring-blue-500 outline-none"
            placeholder="Cari nomor lapak, nama pedagang, atau dagangan..."
          />
        </div>

        {/* Filter Segmented Control */}
        <div className="grid grid-cols-3 gap-1.5 p-1 bg-white border border-gray-200 rounded-xl shadow-xs">
          <button
            type="button"
            onClick={() => setFilterMode('ALL')}
            className={`py-2 px-2 rounded-lg text-xs font-bold transition tabular-nums ${
              filterMode === 'ALL' ? 'bg-slate-900 text-white' : 'text-gray-600 hover:bg-gray-50'
            }`}
          >
            Semua ({allStalls.length})
          </button>
          <button
            type="button"
            onClick={() => setFilterMode('MULTI')}
            className={`py-2 px-2 rounded-lg text-xs font-bold transition tabular-nums ${
              filterMode === 'MULTI' ? 'bg-blue-600 text-white' : 'text-gray-600 hover:bg-gray-50'
            }`}
          >
            Multi-Lapak ({multiCount})
          </button>
          <button
            type="button"
            onClick={() => setFilterMode('EMPTY')}
            className={`py-2 px-2 rounded-lg text-xs font-bold transition tabular-nums ${
              filterMode === 'EMPTY' ? 'bg-amber-600 text-white' : 'text-gray-600 hover:bg-gray-50'
            }`}
          >
            Kosong ({emptyStalls.length})
          </button>
        </div>

        {/* List */}
        <div className="space-y-2.5">
          {filteredStalls.length > 0 ? (
            filteredStalls.map(stall => {
              const isVacant = stall.status === 'Kosong' || stall.nama === 'Kosong';
              const isMulti = !isVacant && (stall.linkedLapak?.length || 0) > 1;
              return (
                <div
                  key={stall.id}
                  className="bg-white rounded-2xl p-4 border border-gray-200 shadow-xs space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-black text-base text-slate-900 tabular-nums">
                          {stall.id}
                        </span>
                        <span className="text-gray-300" aria-hidden="true">·</span>
                        <span
                          className={`text-sm font-bold truncate ${
                            isVacant ? 'text-amber-700 italic' : 'text-gray-800'
                          }`}
                        >
                          {isVacant ? 'Lapak Kosong' : stall.nama}
                        </span>
                      </div>
                      <p className="text-[11px] text-gray-500 mt-0.5 truncate">
                        {isVacant
                          ? `Retribusi Rp ${stall.tarifRetribusi.toLocaleString('id-ID')}`
                          : `${stall.jenis} · ${stall.warga}`}
                      </p>
                      {isMulti && (
                        <p className="text-[11px] text-blue-700 font-semibold mt-1">
                          <i className="fas fa-link mr-1 text-[10px]"></i>
                          Terhubung: {stall.linkedLapak.join(', ')}
                        </p>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => openQrModal(stall.id, stall.nama, stall.status)}
                      className="w-10 h-10 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700 flex items-center justify-center shrink-0"
                      title="Tampilkan QR"
                    >
                      <i className="fas fa-qrcode text-sm"></i>
                    </button>
                  </div>

                  {/* Actions */}
                  <div className="flex flex-wrap gap-2 pt-2 border-t border-gray-100">
                    <button
                      type="button"
                      onClick={() => openReplaceMerchantModal(stall.id)}
                      className="flex-1 min-h-[40px] px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition"
                    >
                      <i className="fas fa-exchange-alt text-[11px]"></i>
                      {isVacant ? 'Isi Penyewa' : 'Ganti Penyewa'}
                    </button>

                    {!isVacant && (
                      <>
                        <button
                          type="button"
                          onClick={() => openEditMerchantModal(stall.id)}
                          className="min-h-[40px] px-3 py-1.5 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-bold transition"
                        >
                          Edit
                        </button>
                        {emptyStalls.length > 0 && (
                          <button
                            type="button"
                            onClick={() => {
                              setMoveSourceLapak(stall);
                              setMoveTargetId(emptyStalls[0]?.id || '');
                            }}
                            className="min-h-[40px] px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-xs font-bold transition"
                          >
                            Pindah
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleDetachLapak(stall)}
                          className="min-h-[40px] px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold transition"
                        >
                          Lepas
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })
          ) : (
            <div className="bg-white rounded-2xl p-8 text-center border border-gray-200 text-xs text-gray-400 italic">
              Tidak ada lapak yang cocok dengan filter ini.
            </div>
          )}
        </div>
      </div>

      {/* Modal Pindah Lapak */}
      {moveSourceLapak && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center px-4 z-50">
          <form
            onSubmit={handleConfirmMove}
            className="bg-white w-full max-w-xs rounded-2xl shadow-2xl overflow-hidden"
          >
            <div className="bg-emerald-600 p-4 text-white flex justify-between items-center">
              <h3 className="font-bold text-sm">Pindah Nomor Lapak</h3>
              <button type="button" onClick={() => setMoveSourceLapak(null)}>
                <i className="fas fa-times"></i>
              </button>
            </div>
            <div className="p-5 space-y-4 text-sm">
              <p className="text-xs text-gray-600">
                Pindahkan <strong>{moveSourceLapak.nama}</strong> dari{' '}
                <strong className="tabular-nums">{moveSourceLapak.id}</strong> ke lapak kosong:
              </p>
              <select
                value={moveTargetId}
                onChange={e => setMoveTargetId(e.target.value)}
                className="w-full p-3 border border-gray-300 rounded-xl bg-white text-sm font-bold outline-none"
                required
              >
                {emptyStalls.map(es => (
                  <option key={es.id} value={es.id}>
                    {es.id} (Retribusi Rp {es.tarifRetribusi.toLocaleString('id-ID')})
                  </option>
                ))}
              </select>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setMoveSourceLapak(null)}
                  className="flex-1 py-2.5 rounded-xl bg-gray-100 text-gray-700 font-bold text-xs"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-emerald-600 text-white font-bold text-xs shadow-md"
                >
                  Pindahkan
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
