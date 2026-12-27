import React, { useState, useEffect, useMemo } from 'react';
import { useApp } from '../../context/AppContext';
import * as api from '../../services/api';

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

const DEFAULT_KATEGORI_DAGANGAN_OPTIONS = [
  'Sayuran & Bahan Mentah',
  'Kuliner',
  'Fashion & Aksesoris',
  'Dunia Anak',
  'Perabotan & Unik',
  'Hobi & Lain-lain',
  'Serba Ada'
];

export const EditMerchantModal: React.FC = () => {
  const {
    isEditMerchantModalOpen,
    setIsEditMerchantModalOpen,
    selectedMerchantId,
    masterData,
    merchantLists,
    refreshMasterData,
    refreshMerchantLists,
    refreshAttendanceReport,
    openReplaceMerchantModal,
    showSuccess,
    setIsLoading
  } = useApp();

  const [nama, setNama] = useState('');
  const [warga, setWarga] = useState('-');
  const [kategori, setKategori] = useState('-');
  const [jenis, setJenis] = useState('');
  const [surat, setSurat] = useState(false);
  const [joinDate, setJoinDate] = useState('');
  const [wa, setWa] = useState('');
  const [retribusi, setRetribusi] = useState('');
  const [listrik, setListrik] = useState('');

  const wargaOptions = useMemo(() => {
    const combined = new Set<string>([
      ...DEFAULT_WARGA_OPTIONS,
      ...(merchantLists?.wargaOptions || [])
    ]);
    if (warga && warga !== '-') combined.add(warga);
    return Array.from(combined);
  }, [merchantLists, warga]);

  const kategoriOptions = useMemo(() => {
    const combined = new Set<string>([
      ...DEFAULT_KATEGORI_DAGANGAN_OPTIONS,
      ...(merchantLists?.kategoriDaganganOptions || [])
    ]);
    if (kategori && kategori !== '-') combined.add(kategori);
    return Array.from(combined);
  }, [merchantLists, kategori]);

  useEffect(() => {
    if (!isEditMerchantModalOpen) return;
    if (selectedMerchantId && masterData && masterData.lapak[selectedMerchantId]) {
      const info = masterData.lapak[selectedMerchantId];
      setNama(info.nama === 'Kosong' ? '' : info.nama || '');
      setWarga(info.warga && info.warga !== '-' ? info.warga : '-');
      setKategori(info.kategori && info.kategori !== '-' ? info.kategori : '-');
      setJenis(info.jenis && info.jenis !== '-' ? info.jenis : '');
      setSurat(Boolean(info.hasSurat));
      setJoinDate(info.joinDate || new Date().toISOString().split('T')[0]);
      setRetribusi(info.tarifRetribusi ? String(info.tarifRetribusi) : '10000');
      setListrik(info.tarifListrik ? String(info.tarifListrik) : '0');

      api.getPedagangContact(selectedMerchantId).then(res => {
        setWa(res === '-' ? '' : res);
      });
    } else {
      setNama('');
      setWarga('-');
      setKategori('-');
      setJenis('');
      setSurat(false);
      setJoinDate(new Date().toISOString().split('T')[0]);
      setRetribusi('10000');
      setListrik('0');
      setWa('');
    }
  }, [selectedMerchantId, masterData, isEditMerchantModalOpen]);

  if (!isEditMerchantModalOpen) return null;

  const currentInfo = selectedMerchantId ? masterData?.lapak[selectedMerchantId] : undefined;
  const linkedCount = currentInfo?.linkedLapak?.length || 1;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!selectedMerchantId) return;
    if (!nama.trim()) return alert('Nama Penyewa wajib diisi!');
    if (warga === '-') return alert('Status Warga wajib dipilih!');
    if (kategori === '-') return alert('Kategori Dagangan wajib dipilih!');
    if (!jenis.trim()) return alert('Detail Jenis Dagangan wajib diisi!');
    if (!joinDate) return alert('Tanggal Bergabung wajib diisi!');

    const cleanRet = parseInt(retribusi.replace(/\D/g, ''), 10) || 0;
    const cleanLis = parseInt(listrik.replace(/\D/g, ''), 10) || 0;

    const form = {
      id: selectedMerchantId,
      nama: nama.trim(),
      warga,
      kategori,
      jenis: jenis.trim(),
      surat,
      joinDate,
      wa: wa.trim() || '-',
      retribusi: cleanRet,
      listrik: cleanLis
    };

    setIsEditMerchantModalOpen(false);
    setIsLoading(true, 'GENERAL');
    try {
      await api.updateMerchantData(form);
      await Promise.all([refreshMasterData(), refreshMerchantLists(), refreshAttendanceReport()]);
      setIsLoading(false);
      showSuccess('Data Pedagang Berhasil Diperbarui!');
    } catch (err) {
      setIsLoading(false);
      alert('Gagal memperbarui data pedagang: ' + err);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center px-4 z-50 overflow-y-auto">
      <div className="bg-white w-full max-w-sm rounded-2xl shadow-2xl my-8 relative flex flex-col max-h-[90vh]">
        <div className="bg-gray-800 p-4 flex justify-between items-center text-white rounded-t-2xl sticky top-0 z-10">
          <div>
            <h3 className="font-bold text-sm flex items-center gap-2">
              <i className="fas fa-pencil-alt"></i>
              Edit Profil Pedagang ({selectedMerchantId})
            </h3>
            {linkedCount > 1 && currentInfo && (
              <p className="text-[10px] text-amber-300 mt-0.5">
                Terhubung {linkedCount} lapak ({currentInfo.linkedLapak.join(', ')})
              </p>
            )}
          </div>
          <button
            onClick={() => setIsEditMerchantModalOpen(false)}
            className="text-gray-400 hover:text-white"
          >
            <i className="fas fa-times"></i>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 overflow-y-auto space-y-4 text-sm">
          {/* Tombol pintas Ganti Penyewa / Lepas Ikatan */}
          {selectedMerchantId && (
            <button
              type="button"
              onClick={() => {
                setIsEditMerchantModalOpen(false);
                openReplaceMerchantModal(selectedMerchantId);
              }}
              className="w-full min-h-[44px] bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 rounded-xl px-3 py-2 text-xs font-bold flex items-center justify-center gap-2 transition"
            >
              <i className="fas fa-exchange-alt"></i>
              Ganti Penyewa / Lepas Ikatan Multi-Lapak
            </button>
          )}

          <div>
            <label className="block text-xs font-bold text-gray-500 mb-1">Nama Penyewa</label>
            <input
              type="text"
              value={nama}
              onChange={e => setNama(e.target.value)}
              className="w-full p-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none font-medium"
              placeholder="Nama pedagang..."
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-500 mb-1">Status Warga</label>
            <select
              value={warga}
              onChange={e => setWarga(e.target.value)}
              className="w-full p-2.5 border border-gray-300 rounded-xl bg-white focus:ring-2 focus:ring-blue-500 outline-none"
            >
              <option value="-">-- Pilih Status Warga --</option>
              {wargaOptions.map(opt => (
                <option key={opt} value={opt}>{opt}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-500 mb-1">Kategori Dagangan</label>
            <select
              value={kategori}
              onChange={e => setKategori(e.target.value)}
              className="w-full p-2.5 border border-gray-300 rounded-xl bg-white focus:ring-2 focus:ring-blue-500 outline-none"
            >
              <option value="-">-- Pilih Kategori --</option>
              {kategoriOptions.map(opt => (
                <option key={opt} value={opt}>{opt}</option>
              ))}
            </select>
          </div>

          <div className="flex items-center justify-between bg-gray-50 p-3 rounded-xl border border-gray-200">
            <span className="text-xs font-bold text-gray-600">Surat Perjanjian</span>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={surat}
                onChange={e => setSurat(e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
              <span className="ml-2 text-xs font-bold text-gray-500 peer-checked:text-blue-600">
                {surat ? 'Ada' : 'Tidak'}
              </span>
            </label>
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-500 mb-1">Jenis Dagangan (Detail)</label>
            <input
              type="text"
              value={jenis}
              onChange={e => setJenis(e.target.value)}
              className="w-full p-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none"
              placeholder="Contoh: Gorengan & Es Teh"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-500 mb-1">Tanggal Bergabung</label>
            <input
              type="date"
              value={joinDate}
              onChange={e => setJoinDate(e.target.value)}
              className="w-full p-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-500 mb-1">No WhatsApp (08...)</label>
            <input
              type="tel"
              value={wa}
              onChange={e => setWa(e.target.value)}
              className="w-full p-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none"
              placeholder="08xxxxxxxxxx"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-gray-500 mb-1">Tarif Retribusi (Lapak Ini)</label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-gray-400 text-xs">Rp</span>
                <input
                  type="text"
                  value={retribusi}
                  onChange={e => setRetribusi(e.target.value)}
                  className="w-full pl-8 p-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none text-right font-bold"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-500 mb-1">Tarif Listrik (Lapak Ini)</label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-gray-400 text-xs">Rp</span>
                <input
                  type="text"
                  value={listrik}
                  onChange={e => setListrik(e.target.value)}
                  className="w-full pl-8 p-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none text-right font-bold"
                />
              </div>
            </div>
          </div>

          <div className="pt-2">
            <button
              type="submit"
              className="w-full min-h-[44px] bg-blue-600 hover:bg-blue-700 text-white py-3 rounded-xl font-bold shadow-lg text-sm transition active:scale-95"
            >
              Simpan Semua Perubahan
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
