import React, { useState, useEffect, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import * as api from '../services/api';
import { MerchantRecord } from '../types';

export const NonAktifView: React.FC = () => {
  const {
    masterData,
    merchantLists,
    isMerchantListsSyncing,
    refreshMasterData,
    refreshMerchantLists,
    refreshAttendanceReport,
    switchView,
    showSuccess,
    setIsLoading
  } = useApp();

  const [searchQuery, setSearchQuery] = useState('');
  const [reactivateMerchant, setReactivateMerchant] = useState<MerchantRecord | null>(null);
  const [targetLapakId, setTargetLapakId] = useState('');

  useEffect(() => {
    refreshMerchantLists();
  }, []);

  const emptyStalls = useMemo(() => {
    if (!masterData?.lapak) return [];
    return Object.values(masterData.lapak)
      .filter(l => l.status === 'Kosong' || l.nama === 'Kosong' || !l.idPedagang)
      .sort((a, b) => a.id.localeCompare(b.id, 'id', { numeric: true }));
  }, [masterData]);

  const nonActiveList = merchantLists?.nonActiveList || [];

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return nonActiveList;
    return nonActiveList.filter(
      m =>
        m.nama.toLowerCase().includes(q) ||
        m.jenis.toLowerCase().includes(q) ||
        (m.catatan || '').toLowerCase().includes(q) ||
        (m.lastLapakRaw || '').toLowerCase().includes(q)
    );
  }, [nonActiveList, searchQuery]);

  const handleConfirmReactivate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reactivateMerchant || !targetLapakId) return;
    setIsLoading(true, 'GENERAL');
    try {
      const res = await api.manageStallBinding({
        operation: 'ATTACH',
        lapakId: targetLapakId,
        idPedagang: reactivateMerchant.idPedagang
      });
      await Promise.all([refreshMasterData(), refreshMerchantLists(), refreshAttendanceReport()]);
      setIsLoading(false);
      setReactivateMerchant(null);
      showSuccess(res.message || `${reactivateMerchant.nama} diaktifkan kembali di ${targetLapakId}!`);
    } catch (err) {
      setIsLoading(false);
      alert('Gagal mengaktifkan kembali: ' + err);
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 flex flex-col max-w-md mx-auto relative pb-24">
      <div className="bg-slate-700 p-4 text-white flex items-center justify-between shadow-md sticky top-0 z-30">
        <div className="flex items-center gap-3">
          <button onClick={() => switchView('viewDashboard')} className="p-1 min-w-[36px]">
            <i className="fas fa-arrow-left text-lg"></i>
          </button>
          <div>
            <h2 className="font-bold text-base">Arsip Pedagang Non-Aktif</h2>
            <p className="text-[11px] text-slate-300 tabular-nums">
              {nonActiveList.length} pedagang terarsipkan
            </p>
          </div>
        </div>
      </div>

      <div className="p-4 space-y-3">
        <div className="relative">
          <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-gray-400">
            <i className="fas fa-search text-sm"></i>
          </span>
          <input
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-3 bg-white border border-gray-300 rounded-xl text-xs font-semibold text-gray-800 shadow-xs focus:ring-2 focus:ring-slate-500 outline-none"
            placeholder="Cari nama, alasan keluar, atau bekas lapak..."
          />
        </div>

        {isMerchantListsSyncing && nonActiveList.length === 0 ? (
          <div className="bg-white rounded-2xl p-8 text-center text-xs text-gray-500">
            <i className="fas fa-circle-notch fa-spin text-slate-600 mr-2"></i>
            Memuat Arsip Pedagang Non-Aktif...
          </div>
        ) : filtered.length > 0 ? (
          <div className="space-y-2.5">
            {filtered.map(item => (
              <div
                key={item.idPedagang}
                className="bg-white rounded-2xl p-4 border border-gray-200 shadow-xs space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-slate-500 tabular-nums">
                        {item.idPedagang}
                      </span>
                      <span className="text-gray-300" aria-hidden="true">·</span>
                      <span className="text-sm font-bold text-gray-800 truncate">
                        {item.nama}
                      </span>
                    </div>
                    <p className="text-xs text-gray-500 mt-0.5">
                      {item.jenis !== '-' ? item.jenis : item.kategori} · {item.warga}
                    </p>
                    <p className="text-[11px] text-gray-400 mt-0.5 tabular-nums">
                      Keluar: {item.exitDate || '-'} {item.wa !== '-' ? `· WA: ${item.wa}` : ''}
                    </p>
                    {item.catatan && (
                      <p className="text-[11px] text-rose-700 bg-rose-50 px-2.5 py-1.5 rounded-lg border border-rose-100 mt-1.5">
                        {item.catatan}
                      </p>
                    )}
                  </div>
                </div>

                {emptyStalls.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setReactivateMerchant(item);
                      setTargetLapakId(emptyStalls[0]?.id || '');
                    }}
                    className="w-full min-h-[40px] bg-slate-800 hover:bg-slate-900 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition active:scale-95"
                  >
                    <i className="fas fa-redo-alt text-[11px]"></i>
                    Aktifkan Kembali ke Lapak Kosong
                  </button>
                )}
              </div>
            ))}
          </div>
        ) : (
          <div className="bg-white rounded-2xl p-8 text-center border border-gray-200 text-xs text-gray-400 italic">
            Belum ada pedagang berstatus Non-Aktif.
          </div>
        )}
      </div>

      {/* Modal Aktifkan Kembali */}
      {reactivateMerchant && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center px-4 z-50">
          <form
            onSubmit={handleConfirmReactivate}
            className="bg-white w-full max-w-xs rounded-2xl shadow-2xl overflow-hidden"
          >
            <div className="bg-slate-800 p-4 text-white flex justify-between items-center">
              <h3 className="font-bold text-sm">Aktifkan Kembali</h3>
              <button type="button" onClick={() => setReactivateMerchant(null)}>
                <i className="fas fa-times"></i>
              </button>
            </div>
            <div className="p-5 space-y-4 text-sm">
              <p className="text-xs text-gray-600">
                Hubungkan kembali <strong>{reactivateMerchant.nama}</strong> ke lapak kosong:
              </p>
              <select
                value={targetLapakId}
                onChange={e => setTargetLapakId(e.target.value)}
                className="w-full p-3 border border-gray-300 rounded-xl bg-white text-sm font-bold outline-none"
                required
              >
                {emptyStalls.map(es => (
                  <option key={es.id} value={es.id}>
                    {es.id}
                  </option>
                ))}
              </select>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setReactivateMerchant(null)}
                  className="flex-1 py-2.5 rounded-xl bg-gray-100 text-gray-700 font-bold text-xs"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-blue-600 text-white font-bold text-xs shadow-md"
                >
                  Aktifkan
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
