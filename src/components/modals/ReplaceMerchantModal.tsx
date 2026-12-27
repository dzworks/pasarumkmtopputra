import React, { useState, useEffect, useMemo } from 'react';
import { useApp } from '../../context/AppContext';
import * as api from '../../services/api';
import { ReplaceMerchantForm } from '../../types';

const DEFAULT_WARGA_OPTIONS = [
  'Non Warga TPR',
  'Pedagang Pasar',
  'Warga Blok A',
  'Warga Blok B',
  'Warga Blok C',
  'Warga Blok D',
  'Warga Blok E',
  'Warga Blok F',
  'Warga Blok G',
  'Warga Blok H',
  'Warga Blok I',
  'Warga Blok J'
];

const DEFAULT_KATEGORI_DAGANGAN = [
  'Kuliner',
  'Sayuran & Bahan Mentah',
  'Fashion & Aksesoris',
  'Dunia Anak',
  'Perabotan & Unik',
  'Hobi & Lain-lain',
  'Serba Ada'
];

export const ReplaceMerchantModal: React.FC = () => {
  const {
    isReplaceMerchantModalOpen,
    setIsReplaceMerchantModalOpen,
    replaceModalLapakId,
    replaceModalPresetWaitingId,
    masterData,
    merchantLists,
    refreshMasterData,
    refreshMerchantLists,
    refreshAttendanceReport,
    showSuccess,
    setIsLoading
  } = useApp();

  const [scope, setScope] = useState<'SINGLE' | 'ALL'>('SINGLE');
  const [replacementType, setReplacementType] = useState<'NEW' | 'WAITING' | 'EXISTING' | 'VACATE'>('NEW');
  const [selectedExistingId, setSelectedExistingId] = useState('');
  const [vacateReason, setVacateReason] = useState('');

  // Form Pedagang Baru
  const [nama, setNama] = useState('');
  const [warga, setWarga] = useState('Pedagang Pasar');
  const [kategori, setKategori] = useState('Kuliner');
  const [jenis, setJenis] = useState('');
  const [wa, setWa] = useState('');
  const [surat, setSurat] = useState(false);
  const [joinDate, setJoinDate] = useState(new Date().toISOString().split('T')[0]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const lapakInfo = replaceModalLapakId ? masterData?.lapak[replaceModalLapakId] : undefined;
  const linkedLapaks = useMemo(
    () => (lapakInfo?.linkedLapak && lapakInfo.linkedLapak.length > 0 ? lapakInfo.linkedLapak : replaceModalLapakId ? [replaceModalLapakId] : []),
    [lapakInfo, replaceModalLapakId]
  );
  const isMultiLapak = linkedLapaks.length > 1;
  const isCurrentlyVacant = !lapakInfo || lapakInfo.status === 'Kosong' || lapakInfo.nama === 'Kosong';

  const wargaOptions = useMemo(() => {
    const set = new Set<string>([...DEFAULT_WARGA_OPTIONS, ...(merchantLists?.wargaOptions || [])]);
    return Array.from(set);
  }, [merchantLists]);

  const kategoriOptions = useMemo(() => {
    const set = new Set<string>([...DEFAULT_KATEGORI_DAGANGAN, ...(merchantLists?.kategoriDaganganOptions || [])]);
    return Array.from(set);
  }, [merchantLists]);

  const waitingList = merchantLists?.waitingList || [];
  const activeMerchants = useMemo(
    () => (merchantLists?.activeMerchants || []).filter(m => m.idPedagang !== lapakInfo?.idPedagang),
    [merchantLists, lapakInfo]
  );

  useEffect(() => {
    if (!isReplaceMerchantModalOpen) return;
    setErrorMsg(null);
    setScope('SINGLE');
    setVacateReason('');
    setNama('');
    setWarga('Pedagang Pasar');
    setKategori('Kuliner');
    setJenis('');
    setWa('');
    setSurat(false);
    setJoinDate(new Date().toISOString().split('T')[0]);

    if (replaceModalPresetWaitingId) {
      setReplacementType('WAITING');
      setSelectedExistingId(replaceModalPresetWaitingId);
    } else {
      setReplacementType('NEW');
      setSelectedExistingId('');
    }
    refreshMerchantLists();
  }, [isReplaceMerchantModalOpen, replaceModalLapakId, replaceModalPresetWaitingId]);

  if (!isReplaceMerchantModalOpen || !replaceModalLapakId) return null;

  const affectedIds = scope === 'ALL' && isMultiLapak ? linkedLapaks : [replaceModalLapakId];
  const remainingIds = linkedLapaks.filter(id => !affectedIds.includes(id));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (replacementType === 'NEW' && !nama.trim()) {
      setErrorMsg('Nama pedagang baru wajib diisi.');
      return;
    }
    if ((replacementType === 'WAITING' || replacementType === 'EXISTING') && !selectedExistingId) {
      setErrorMsg(
        replacementType === 'WAITING'
          ? 'Pilih calon pedagang dari Daftar Tunggu terlebih dahulu.'
          : 'Pilih pedagang aktif yang akan dihubungkan.'
      );
      return;
    }

    const payload: ReplaceMerchantForm = {
      targetLapakId: replaceModalLapakId,
      scope: isMultiLapak ? scope : 'SINGLE',
      replacementType,
      existingPedagangId: (replacementType === 'WAITING' || replacementType === 'EXISTING') ? selectedExistingId : undefined,
      joinDate,
      vacateReason: vacateReason.trim() || undefined,
      newMerchant:
        replacementType === 'NEW'
          ? {
              nama: nama.trim(),
              warga,
              wa: wa.trim() || '-',
              kategori,
              jenis: jenis.trim() || 'Stand Dagang',
              surat,
              joinDate
            }
          : undefined
    };

    setIsLoading(true, 'GENERAL');
    try {
      const res = await api.replaceMerchantOnStall(payload);
      if (res.status !== 'SUCCESS') {
        setIsLoading(false);
        setErrorMsg(res.message || 'Gagal memproses pergantian penyewa.');
        return;
      }
      await Promise.all([refreshMasterData(), refreshMerchantLists(), refreshAttendanceReport()]);
      setIsLoading(false);
      setIsReplaceMerchantModalOpen(false);
      showSuccess(res.message || 'Pergantian penyewa berhasil disimpan!');
    } catch (err) {
      setIsLoading(false);
      setErrorMsg(String(err));
    }
  };

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-xs flex items-center justify-center px-4 z-50 overflow-y-auto">
      <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl my-6 relative flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="bg-slate-900 p-4 flex justify-between items-center text-white rounded-t-2xl sticky top-0 z-10">
          <div>
            <h3 className="font-bold text-sm flex items-center gap-2">
              <i className="fas fa-exchange-alt text-blue-400"></i>
              Ganti / Kelola Penyewa ({replaceModalLapakId})
            </h3>
            <p className="text-[11px] text-slate-300 mt-0.5">
              {isCurrentlyVacant
                ? 'Lapak ini berstatus Kosong'
                : `Pemilik aktif: ${lapakInfo?.nama} (${linkedLapaks.join(', ')})`}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setIsReplaceMerchantModalOpen(false)}
            className="w-9 h-9 rounded-full bg-slate-800 text-slate-300 hover:text-white flex items-center justify-center"
            aria-label="Tutup"
          >
            <i className="fas fa-times"></i>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 overflow-y-auto space-y-4 text-sm">
          {/* Step 1: Scope (Hanya jika pemilik lama memegang >= 2 lapak) */}
          {!isCurrentlyVacant && isMultiLapak && (
            <div className="space-y-2">
              <label className="block text-xs font-bold text-gray-700">
                1. Cakupan Pergantian (Pemilik Memegang {linkedLapaks.length} Lapak)
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setScope('SINGLE')}
                  className={`p-3 rounded-xl border text-left transition ${
                    scope === 'SINGLE'
                      ? 'bg-blue-50 border-blue-500 text-blue-900 ring-1 ring-blue-500'
                      : 'bg-gray-50 border-gray-200 text-gray-700 hover:bg-gray-100'
                  }`}
                >
                  <p className="font-bold text-xs">Hanya {replaceModalLapakId}</p>
                  <p className="text-[10px] text-gray-500 mt-0.5">
                    Pisahkan dari {remainingIds.join(', ')}
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => setScope('ALL')}
                  className={`p-3 rounded-xl border text-left transition ${
                    scope === 'ALL'
                      ? 'bg-blue-50 border-blue-500 text-blue-900 ring-1 ring-blue-500'
                      : 'bg-gray-50 border-gray-200 text-gray-700 hover:bg-gray-100'
                  }`}
                >
                  <p className="font-bold text-xs">Semua ({linkedLapaks.length} Lapak)</p>
                  <p className="text-[10px] text-gray-500 mt-0.5">
                    Borongan: {linkedLapaks.join(', ')}
                  </p>
                </button>
              </div>
            </div>
          )}

          {/* Step 2: Sumber Penyewa Pengganti */}
          <div className="space-y-2">
            <label className="block text-xs font-bold text-gray-700">
              {!isCurrentlyVacant && isMultiLapak ? '2. Sumber Penyewa Pengganti' : '1. Pilih Aksi / Sumber Penyewa'}
            </label>
            <div className="grid grid-cols-2 gap-1.5 p-1 bg-gray-100 rounded-xl">
              <button
                type="button"
                onClick={() => setReplacementType('NEW')}
                className={`py-2 px-2 rounded-lg text-xs font-bold transition ${
                  replacementType === 'NEW' ? 'bg-white text-blue-700 shadow-xs' : 'text-gray-600'
                }`}
              >
                Pedagang Baru
              </button>
              <button
                type="button"
                onClick={() => setReplacementType('WAITING')}
                className={`py-2 px-2 rounded-lg text-xs font-bold transition ${
                  replacementType === 'WAITING' ? 'bg-white text-amber-700 shadow-xs' : 'text-gray-600'
                }`}
              >
                Daftar Tunggu ({waitingList.length})
              </button>
              <button
                type="button"
                onClick={() => setReplacementType('EXISTING')}
                className={`py-2 px-2 rounded-lg text-xs font-bold transition ${
                  replacementType === 'EXISTING' ? 'bg-white text-emerald-700 shadow-xs' : 'text-gray-600'
                }`}
              >
                Pedagang Aktif Lain
              </button>
              {!isCurrentlyVacant && (
                <button
                  type="button"
                  onClick={() => setReplacementType('VACATE')}
                  className={`py-2 px-2 rounded-lg text-xs font-bold transition ${
                    replacementType === 'VACATE' ? 'bg-white text-rose-700 shadow-xs' : 'text-gray-600'
                  }`}
                >
                  Kosongkan Lapak
                </button>
              )}
            </div>
          </div>

          {/* Form sesuai replacementType */}
          {replacementType === 'NEW' && (
            <div className="space-y-3 pt-1">
              <div>
                <label className="block text-xs font-bold text-gray-500 mb-1">Nama Pedagang Baru</label>
                <input
                  type="text"
                  value={nama}
                  onChange={e => setNama(e.target.value)}
                  className="w-full p-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none font-medium"
                  placeholder="Nama lengkap penyewa baru..."
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-bold text-gray-500 mb-1">Status Warga</label>
                  <select
                    value={warga}
                    onChange={e => setWarga(e.target.value)}
                    className="w-full p-2.5 border border-gray-300 rounded-xl bg-white text-xs font-medium outline-none"
                  >
                    {wargaOptions.map(opt => (
                      <option key={opt} value={opt}>{opt}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-500 mb-1">Kategori</label>
                  <select
                    value={kategori}
                    onChange={e => setKategori(e.target.value)}
                    className="w-full p-2.5 border border-gray-300 rounded-xl bg-white text-xs font-medium outline-none"
                  >
                    {kategoriOptions.map(opt => (
                      <option key={opt} value={opt}>{opt}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-bold text-gray-500 mb-1">Detail Dagangan</label>
                  <input
                    type="text"
                    value={jenis}
                    onChange={e => setJenis(e.target.value)}
                    className="w-full p-2.5 border border-gray-300 rounded-xl text-xs font-medium outline-none"
                    placeholder="Contoh: Bakso & Es"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-500 mb-1">No WhatsApp</label>
                  <input
                    type="tel"
                    value={wa}
                    onChange={e => setWa(e.target.value)}
                    className="w-full p-2.5 border border-gray-300 rounded-xl text-xs font-medium outline-none"
                    placeholder="08xxxxxxxxxx"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5 items-center">
                <div>
                  <label className="block text-xs font-bold text-gray-500 mb-1">Tanggal Mulai Gabung</label>
                  <input
                    type="date"
                    value={joinDate}
                    onChange={e => setJoinDate(e.target.value)}
                    className="w-full p-2.5 border border-gray-300 rounded-xl text-xs font-semibold outline-none"
                  />
                </div>
                <label className="flex items-center justify-between bg-gray-50 p-2.5 rounded-xl border border-gray-200 mt-4 cursor-pointer">
                  <span className="text-xs font-bold text-gray-600">Ada Surat</span>
                  <input
                    type="checkbox"
                    checked={surat}
                    onChange={e => setSurat(e.target.checked)}
                    className="w-4 h-4 accent-blue-600"
                  />
                </label>
              </div>
            </div>
          )}

          {replacementType === 'WAITING' && (
            <div className="space-y-3 pt-1">
              <div>
                <label className="block text-xs font-bold text-gray-500 mb-1">
                  Pilih dari Daftar Tunggu
                </label>
                {waitingList.length > 0 ? (
                  <select
                    value={selectedExistingId}
                    onChange={e => setSelectedExistingId(e.target.value)}
                    className="w-full p-3 border border-gray-300 rounded-xl bg-white text-sm font-medium outline-none focus:ring-2 focus:ring-amber-500"
                  >
                    <option value="">-- Pilih Pendaftar --</option>
                    {waitingList.map(w => (
                      <option key={w.idPedagang} value={w.idPedagang}>
                        {w.nama} · {w.jenis !== '-' ? w.jenis : w.kategori} ({w.wa})
                      </option>
                    ))}
                  </select>
                ) : (
                  <p className="text-xs text-amber-700 bg-amber-50 p-3 rounded-xl border border-amber-200">
                    Daftar Tunggu masih kosong. Anda dapat menambahkan pendaftar baru di menu Daftar Tunggu atau pilih tab Pedagang Baru.
                  </p>
                )}
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-500 mb-1">Tanggal Mulai Aktif</label>
                <input
                  type="date"
                  value={joinDate}
                  onChange={e => setJoinDate(e.target.value)}
                  className="w-full p-2.5 border border-gray-300 rounded-xl text-xs font-semibold outline-none"
                />
              </div>
            </div>
          )}

          {replacementType === 'EXISTING' && (
            <div className="space-y-2 pt-1">
              <label className="block text-xs font-bold text-gray-500 mb-1">
                Pilih Pedagang Aktif untuk Mengambil / Menambah Lapak Ini
              </label>
              <select
                value={selectedExistingId}
                onChange={e => setSelectedExistingId(e.target.value)}
                className="w-full p-3 border border-gray-300 rounded-xl bg-white text-sm font-medium outline-none focus:ring-2 focus:ring-emerald-500"
              >
                <option value="">-- Pilih Pedagang Aktif --</option>
                {activeMerchants.map(m => (
                  <option key={m.idPedagang} value={m.idPedagang}>
                    {m.nama} (Pegang: {m.lapakIds.join(', ') || '-'})
                  </option>
                ))}
              </select>
              <p className="text-[11px] text-gray-500">
                Lapak {affectedIds.join(', ')} otomatis tergabung ke profil pedagang terpilih lewat ID_Pedagang.
              </p>
            </div>
          )}

          {!isCurrentlyVacant && (
            <div>
              <label className="block text-xs font-bold text-gray-500 mb-1">
                Catatan / Alasan Penggantian (Opsional)
              </label>
              <input
                type="text"
                value={vacateReason}
                onChange={e => setVacateReason(e.target.value)}
                className="w-full p-2.5 border border-gray-300 rounded-xl text-xs outline-none"
                placeholder="Misal: Tidak hadir 3x berturut-turut / mengundurkan diri"
              />
            </div>
          )}

          {/* Ringkasan Dampak */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs space-y-1">
            <p className="font-bold text-slate-700">Ringkasan Perubahan:</p>
            {!isCurrentlyVacant && (
              <p className="text-slate-600">
                • <strong>{lapakInfo?.nama}</strong>:{' '}
                {remainingIds.length > 0
                  ? `Tetap Aktif memegang ${remainingIds.join(', ')} (lepas dari ${affectedIds.join(', ')})`
                  : 'Otomatis diarsipkan ke status Non-Aktif'}
              </p>
            )}
            <p className="text-slate-600">
              • Lapak <strong>{affectedIds.join(', ')}</strong>:{' '}
              {replacementType === 'VACATE'
                ? 'Ditandai Kosong'
                : 'Dihubungkan ke penyewa pengganti dengan absensi bersih sesuai tanggal mulai.'}
            </p>
          </div>

          {errorMsg && (
            <p className="text-xs font-semibold text-rose-600 bg-rose-50 p-2.5 rounded-xl border border-rose-200">
              {errorMsg}
            </p>
          )}

          <div className="flex gap-2 pt-1">
            <button
              type="button"
              onClick={() => setIsReplaceMerchantModalOpen(false)}
              className="flex-1 min-h-[44px] bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl font-bold text-xs transition"
            >
              Batal
            </button>
            <button
              type="submit"
              className="flex-[2] min-h-[44px] bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold text-xs shadow-md transition active:scale-95"
            >
              Simpan Perubahan Relasi
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
