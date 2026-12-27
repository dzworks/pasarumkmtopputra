import React, { useState, useEffect, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import * as api from '../services/api';
import { MerchantRecord } from '../types';

export const DaftarTungguView: React.FC = () => {
  const {
    masterData,
    merchantLists,
    isMerchantListsSyncing,
    refreshMerchantLists,
    switchView,
    openReplaceMerchantModal,
    showSuccess,
    setIsLoading
  } = useApp();

  const [searchQuery, setSearchQuery] = useState('');
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [assignCandidate, setAssignCandidate] = useState<MerchantRecord | null>(null);
  const [targetLapakId, setTargetLapakId] = useState('');

  // Form tambah pendaftar
  const [nama, setNama] = useState('');
  const [warga, setWarga] = useState('Non Warga TPR');
  const [wa, setWa] = useState('');
  const [kategori, setKategori] = useState('Kuliner');
  const [jenis, setJenis] = useState('');
  const [catatan, setCatatan] = useState('');

  useEffect(() => {
    refreshMerchantLists();
  }, []);

  const allLapakIds = useMemo(() => {
    if (!masterData?.lapak) return [];
    return Object.values(masterData.lapak).sort((a, b) =>
      a.id.localeCompare(b.id, 'id', { numeric: true })
    );
  }, [masterData]);

  const waitingList = merchantLists?.waitingList || [];

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return waitingList;
    return waitingList.filter(
      w =>
        w.nama.toLowerCase().includes(q) ||
        w.jenis.toLowerCase().includes(q) ||
        w.kategori.toLowerCase().includes(q) ||
        w.wa.toLowerCase().includes(q)
    );
  }, [waitingList, searchQuery]);

  const handleAddWaiting = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nama.trim()) return alert('Nama pendaftar wajib diisi.');
    setIsLoading(true, 'GENERAL');
    try {
      const res = await api.addWaitingListMerchant({
        nama: nama.trim(),
        warga,
        wa: wa.trim() || '-',
        kategori,
        jenis: jenis.trim() || '-',
        catatan: catatan.trim() || 'Pendaftar daftar tunggu'
      });
      await refreshMerchantLists();
      setIsLoading(false);
      setIsAddOpen(false);
      setNama('');
      setWa('');
      setJenis('');
      setCatatan('');
      showSuccess(res.message || 'Pendaftar berhasil ditambahkan!');
    } catch (err) {
      setIsLoading(false);
      alert('Gagal menyimpan: ' + err);
    }
  };

  const handleOpenAssign = (candidate: MerchantRecord) => {
    const firstEmpty = allLapakIds.find(l => l.status === 'Kosong' || l.nama === 'Kosong');
    setTargetLapakId(firstEmpty?.id || allLapakIds[0]?.id || '');
    setAssignCandidate(candidate);
  };

  const handleProceedAssign = () => {
    if (!assignCandidate || !targetLapakId) return;
    const candId = assignCandidate.idPedagang;
    setAssignCandidate(null);
    openReplaceMerchantModal(targetLapakId, candId);
  };

  return (
    <div className="min-h-screen bg-gray-100 flex flex-col max-w-md mx-auto relative pb-24">
      <div className="bg-amber-600 p-4 text-white flex items-center justify-between shadow-md sticky top-0 z-30">
        <div className="flex items-center gap-3">
          <button onClick={() => switchView('viewDashboard')} className="p-1 min-w-[36px]">
            <i className="fas fa-arrow-left text-lg"></i>
          </button>
          <div>
            <h2 className="font-bold text-base">Daftar Tunggu Pedagang</h2>
            <p className="text-[11px] text-amber-100 tabular-nums">
              {waitingList.length} calon pedagang menunggu lapak
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setIsAddOpen(true)}
          className="px-3 py-1.5 rounded-xl bg-white text-amber-800 text-xs font-bold shadow-xs active:scale-95 transition"
        >
          + Daftar
        </button>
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
            className="w-full pl-10 pr-4 py-3 bg-white border border-gray-300 rounded-xl text-xs font-semibold text-gray-800 shadow-xs focus:ring-2 focus:ring-amber-500 outline-none"
            placeholder="Cari nama pendaftar, dagangan, atau WA..."
          />
        </div>

        {isMerchantListsSyncing && waitingList.length === 0 ? (
          <div className="bg-white rounded-2xl p-8 text-center text-xs text-gray-500">
            <i className="fas fa-circle-notch fa-spin text-amber-600 mr-2"></i>
            Memuat Daftar Tunggu dari Spreadsheet...
          </div>
        ) : filtered.length > 0 ? (
          <div className="space-y-2.5">
            {filtered.map((item, idx) => (
              <div
                key={item.idPedagang}
                className="bg-white rounded-2xl p-4 border border-gray-200 shadow-xs space-y-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-amber-700 tabular-nums">
                        #{idx + 1}
                      </span>
                      <span className="text-sm font-bold text-gray-900 truncate">
                        {item.nama}
                      </span>
                    </div>
                    <p className="text-xs text-gray-500 mt-0.5">
                      {item.jenis !== '-' ? item.jenis : item.kategori} · {item.warga}
                    </p>
                    <p className="text-[11px] text-gray-400 mt-0.5 tabular-nums">
                      WA: {item.wa} {item.joinDate ? `· Daftar: ${item.joinDate}` : ''}
                    </p>
                    {item.catatan && (
                      <p className="text-[11px] text-gray-500 italic mt-1">{item.catatan}</p>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handleOpenAssign(item)}
                  className="w-full min-h-[42px] bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition active:scale-95"
                >
                  <i className="fas fa-store-alt"></i>
                  Tempatkan ke Lapak
                </button>
              </div>
            ))}
          </div>
        ) : (
          <div className="bg-white rounded-2xl p-8 text-center border border-gray-200 space-y-3">
            <p className="text-xs text-gray-500">
              Belum ada pendaftar di Daftar Tunggu.
            </p>
            <button
              type="button"
              onClick={() => setIsAddOpen(true)}
              className="px-4 py-2.5 rounded-xl bg-amber-600 text-white text-xs font-bold"
            >
              + Tambah Pendaftar Baru
            </button>
          </div>
        )}
      </div>

      {/* Modal Tambah Pendaftar */}
      {isAddOpen && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center px-4 z-50 overflow-y-auto">
          <form
            onSubmit={handleAddWaiting}
            className="bg-white w-full max-w-sm rounded-2xl shadow-2xl overflow-hidden my-6"
          >
            <div className="bg-amber-600 p-4 text-white flex justify-between items-center">
              <h3 className="font-bold text-sm">Tambah ke Daftar Tunggu</h3>
              <button type="button" onClick={() => setIsAddOpen(false)}>
                <i className="fas fa-times"></i>
              </button>
            </div>
            <div className="p-5 space-y-3 text-sm">
              <div>
                <label className="block text-xs font-bold text-gray-500 mb-1">Nama Lengkap</label>
                <input
                  type="text"
                  value={nama}
                  onChange={e => setNama(e.target.value)}
                  className="w-full p-2.5 border border-gray-300 rounded-xl outline-none"
                  placeholder="Nama calon pedagang..."
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-bold text-gray-500 mb-1">Status Warga</label>
                  <input
                    type="text"
                    value={warga}
                    onChange={e => setWarga(e.target.value)}
                    className="w-full p-2.5 border border-gray-300 rounded-xl text-xs outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-500 mb-1">No WhatsApp</label>
                  <input
                    type="tel"
                    value={wa}
                    onChange={e => setWa(e.target.value)}
                    className="w-full p-2.5 border border-gray-300 rounded-xl text-xs outline-none"
                    placeholder="08..."
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-bold text-gray-500 mb-1">Kategori</label>
                  <input
                    type="text"
                    value={kategori}
                    onChange={e => setKategori(e.target.value)}
                    className="w-full p-2.5 border border-gray-300 rounded-xl text-xs outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-500 mb-1">Rencana Dagangan</label>
                  <input
                    type="text"
                    value={jenis}
                    onChange={e => setJenis(e.target.value)}
                    className="w-full p-2.5 border border-gray-300 rounded-xl text-xs outline-none"
                    placeholder="Mis. Dimsum"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-500 mb-1">Catatan</label>
                <input
                  type="text"
                  value={catatan}
                  onChange={e => setCatatan(e.target.value)}
                  className="w-full p-2.5 border border-gray-300 rounded-xl text-xs outline-none"
                  placeholder="Catatan tambahan..."
                />
              </div>
              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsAddOpen(false)}
                  className="flex-1 py-2.5 rounded-xl bg-gray-100 text-gray-700 font-bold text-xs"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-amber-600 text-white font-bold text-xs shadow-md"
                >
                  Simpan
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* Modal Pilih Lapak Tujuan Penempatan */}
      {assignCandidate && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center px-4 z-50">
          <div className="bg-white w-full max-w-xs rounded-2xl shadow-2xl overflow-hidden">
            <div className="bg-slate-900 p-4 text-white flex justify-between items-center">
              <h3 className="font-bold text-sm">Pilih Nomor Lapak</h3>
              <button type="button" onClick={() => setAssignCandidate(null)}>
                <i className="fas fa-times"></i>
              </button>
            </div>
            <div className="p-5 space-y-4 text-sm">
              <p className="text-xs text-gray-600">
                Tempatkan <strong>{assignCandidate.nama}</strong> ke nomor lapak:
              </p>
              <select
                value={targetLapakId}
                onChange={e => setTargetLapakId(e.target.value)}
                className="w-full p-3 border border-gray-300 rounded-xl bg-white text-xs font-bold outline-none"
              >
                {allLapakIds.map(l => {
                  const isEmpty = l.status === 'Kosong' || l.nama === 'Kosong';
                  return (
                    <option key={l.id} value={l.id}>
                      {l.id} — {isEmpty ? 'KOSONG' : `Terisi (${l.nama})`}
                    </option>
                  );
                })}
              </select>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setAssignCandidate(null)}
                  className="flex-1 py-2.5 rounded-xl bg-gray-100 text-gray-700 font-bold text-xs"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={handleProceedAssign}
                  className="flex-1 py-2.5 rounded-xl bg-blue-600 text-white font-bold text-xs shadow-md"
                >
                  Lanjutkan
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
