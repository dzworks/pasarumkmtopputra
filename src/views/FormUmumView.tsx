import React, { useState, useEffect, useMemo } from 'react';
import { useApp } from '../context/AppContext';

export const FormUmumView: React.FC<{ mode: 'IN' | 'OUT' }> = ({ mode }) => {
  const {
    kategoriList,
    isKategoriSyncing,
    refreshKategoriList,
    currentUser,
    addToQueue,
    showSuccess,
    switchView
  } = useApp();

  const isIncome = mode === 'IN';
  const categories = useMemo<string[]>(() => {
    if (!kategoriList) return [];
    return isIncome ? (kategoriList.pemasukan || []) : (kategoriList.pengeluaran || []);
  }, [kategoriList, isIncome]);

  const [kategori, setKategori] = useState(categories[0] || '');
  const [ket, setKet] = useState('');
  const [nominalStr, setNominalStr] = useState('');

  // Muat ulang kategori asli dari Spreadsheet jika belum tersedia atau saat membuka form
  useEffect(() => {
    refreshKategoriList();
  }, [mode]);

  // Reset pilihan dropdown saat berpindah mode IN ↔ OUT atau saat data MasterKategori baru selesai dimuat
  useEffect(() => {
    if (categories.length === 0) {
      setKategori('');
    } else if (!categories.includes(kategori)) {
      setKategori(categories[0]);
    }
  }, [categories, kategori]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!kategori) return alert("Kategori belum termuat dari Spreadsheet. Silakan coba lagi.");
    const cleanNom = parseInt(nominalStr.replace(/\D/g, '')) || 0;
    if (!cleanNom) return alert("Isi nominal!");

    const form = {
      kategori,
      ket: ket.trim() || "-",
      nominal: cleanNom,
      petugas: currentUser?.nama || 'Petugas',
      username: currentUser?.username || 'petugas'
    };

    if (isIncome) {
      addToQueue('MASUK', form);
    } else {
      addToQueue('KELUAR', form);
    }

    showSuccess('Data Disimpan (Antrian)!', () => {
      switchView('viewDashboard');
    });
  };

  return (
    <div className="min-h-screen bg-gray-100 flex flex-col max-w-md mx-auto relative pb-10">
      {/* Header */}
      <div
        className={`${
          isIncome ? 'bg-emerald-600' : 'bg-rose-600'
        } p-4 text-white flex items-center shadow-md`}
      >
        <button onClick={() => switchView('viewDashboard')} className="p-1">
          <i className="fas fa-arrow-left text-lg"></i>
        </button>
        <h2 className="font-bold text-base ml-4">
          {isIncome ? 'Pemasukan Umum' : 'Catat Operasional'}
        </h2>
      </div>

      <div className="p-5 flex-1">
        <form onSubmit={handleSubmit} className="bg-white p-6 rounded-2xl shadow-md border border-gray-200 space-y-5">
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-bold text-gray-700">
                Kategori
              </label>
              {isKategoriSyncing && (
                <span className="text-[10px] text-gray-400 flex items-center gap-1">
                  <i className="fas fa-sync-alt fa-spin text-[9px]"></i>
                  Menyinkronkan...
                </span>
              )}
            </div>
            <select
              value={kategori}
              disabled={categories.length === 0}
              onChange={e => setKategori(e.target.value)}
              className="w-full p-3.5 border border-gray-300 rounded-xl bg-white focus:ring-2 focus:ring-blue-500 outline-none text-sm font-medium text-gray-800 disabled:bg-gray-100 disabled:text-gray-400"
            >
              {categories.length === 0 ? (
                <option value="">
                  {isKategoriSyncing ? 'Memuat kategori dari Spreadsheet...' : 'Kategori belum tersedia'}
                </option>
              ) : (
                categories.map((c, i) => (
                  <option key={i} value={c}>{c}</option>
                ))
              )}
            </select>
            {categories.length === 0 && !isKategoriSyncing && (
              <button
                type="button"
                onClick={() => refreshKategoriList()}
                className="mt-2 text-xs font-semibold text-blue-600 hover:text-blue-700 underline underline-offset-2"
              >
                Muat ulang kategori dari Spreadsheet
              </button>
            )}
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1.5">
              Keterangan
            </label>
            <input
              type="text"
              value={ket}
              onChange={e => setKet(e.target.value)}
              className="w-full p-3.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none text-sm font-medium text-gray-800"
              placeholder="Detail rincian..."
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1.5">
              Nominal (Rp)
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-4 flex items-center font-bold text-gray-400 text-lg">
                Rp
              </span>
              <input
                type="text"
                inputMode="numeric"
                value={nominalStr}
                onChange={e => setNominalStr(e.target.value)}
                className="block w-full pl-12 pr-4 py-3.5 border-2 border-gray-200 rounded-xl focus:border-blue-500 outline-none text-2xl font-bold text-gray-800 bg-gray-50 focus:bg-white"
                placeholder="0"
                required
              />
            </div>
          </div>

          {!isIncome && (
            <div className="pt-2">
              <label className="block text-xs font-bold text-gray-700 mb-1.5">
                Foto Nota / Struk (Opsional)
              </label>
              <div className="border-2 border-dashed border-gray-300 rounded-xl p-4 text-center text-gray-400 hover:border-gray-400 cursor-pointer transition">
                <i className="fas fa-camera text-2xl mb-1"></i>
                <p className="text-xs">Klik untuk upload foto nota</p>
              </div>
            </div>
          )}

          <button
            type="submit"
            className={`w-full py-4 rounded-xl font-bold text-base text-white shadow-xl transition active:scale-95 mt-4 ${
              isIncome
                ? 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-200'
                : 'bg-rose-600 hover:bg-rose-700 shadow-rose-200'
            }`}
          >
            <i className="fas fa-save mr-2"></i> Simpan Data
          </button>
        </form>
      </div>
    </div>
  );
};
