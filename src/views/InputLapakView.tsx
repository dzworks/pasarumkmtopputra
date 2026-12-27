import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';

const formatNumber = (num: number) => new Intl.NumberFormat('id-ID').format(num);

export const InputLapakView: React.FC = () => {
  const {
    selectedLapakId,
    masterData,
    currentUser,
    addToQueue,
    showSuccess,
    switchView,
    returnToAbsensiFlag,
    setReturnToAbsensiFlag,
    openEditMerchantModal,
    openReplaceMerchantModal
  } = useApp();

  const [namaPenyewa, setNamaPenyewa] = useState('');
  const [tanggalInput, setTanggalInput] = useState(new Date().toISOString().split('T')[0]);
  const [retribusiStr, setRetribusiStr] = useState('10000');
  const [listrikStr, setListrikStr] = useState('0');
  const [formError, setFormError] = useState<string | null>(null);

  const idLapak = selectedLapakId || 'A001';
  const info = masterData?.lapak[idLapak];
  const isPaidToday = Boolean(masterData?.paid[idLapak]);
  const isVacant = Boolean(
    info && (info.status === 'Kosong' || info.nama.trim().toLowerCase() === 'kosong')
  );
  const isFormLocked = isPaidToday || isVacant;

  useEffect(() => {
    if (info) {
      setNamaPenyewa(isVacant ? 'Lapak Kosong' : info.nama || '');
      const family = info.linkedLapak || [info.id];
      const count = family.length || 1;

      if (info.tarifRetribusi > 0) {
        setRetribusiStr(formatNumber(info.tarifRetribusi * count));
      } else {
        setRetribusiStr(formatNumber(count * 10000));
      }

      if (info.tarifListrik > 0) {
        setListrikStr(formatNumber(info.tarifListrik * count));
      } else {
        setListrikStr('0');
      }
    } else {
      setNamaPenyewa('Belum Terdaftar');
      setRetribusiStr('10000');
      setListrikStr('0');
    }
  }, [idLapak, info, isVacant]);

  const handleAddNominal = (field: 'retribusi' | 'listrik', val: number) => {
    if (isFormLocked) return;
    if (field === 'retribusi') {
      const curr = parseInt(retribusiStr.replace(/\D/g, '')) || 0;
      setRetribusiStr(formatNumber(Math.max(0, curr + val)));
    } else {
      const curr = parseInt(listrikStr.replace(/\D/g, '')) || 0;
      setListrikStr(formatNumber(Math.max(0, curr + val)));
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (isVacant) {
      setFormError('Lapak sedang kosong. Isi atau tempatkan penyewa terlebih dahulu.');
      return;
    }
    const cleanRet = parseInt(retribusiStr.replace(/\D/g, '')) || 0;
    const cleanLis = parseInt(listrikStr.replace(/\D/g, '')) || 0;

    if (!cleanRet) {
      setFormError('Nominal Retribusi wajib diisi.');
      return;
    }

    const form = {
      idLapak,
      idPedagang: info?.idPedagang || '',
      namaPenyewa,
      retribusi: cleanRet,
      listrik: cleanLis,
      petugas: currentUser?.nama || 'Petugas',
      username: currentUser?.username || 'petugas',
      linkedLapak: info?.linkedLapak || [idLapak],
      tanggalInput
    };

    addToQueue('RETRIBUSI', form);

    showSuccess('Retribusi Tersimpan & Mengirim...', () => {
      if (returnToAbsensiFlag) {
        setReturnToAbsensiFlag(false);
        switchView('viewAbsensi');
      } else {
        switchView('viewScan');
      }
    });
  };

  const handleBack = () => {
    if (returnToAbsensiFlag) {
      setReturnToAbsensiFlag(false);
      switchView('viewAbsensi');
    } else {
      switchView('viewDashboard');
    }
  };

  const linkedCount = info?.linkedLapak?.length || 1;

  return (
    <div className="min-h-screen bg-gray-100 flex flex-col max-w-md mx-auto relative pb-10">
      {/* Header */}
      <div className="bg-blue-600 p-4 text-white flex items-center justify-between shadow-md z-20">
        <div className="flex items-center gap-3">
          <button onClick={handleBack} className="p-1">
            <i className="fas fa-arrow-left text-lg"></i>
          </button>
          <h2 className="font-bold text-base">Input Retribusi</h2>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto pb-10">
        {/* Banner Section */}
        <div className="relative">
          <div className="bg-blue-600 p-6 pb-12 rounded-b-[2rem] text-center shadow-lg relative z-10">
            <p className="text-blue-200 text-xs font-extrabold uppercase tracking-wider mb-1">
              ID Lapak
            </p>
            <h1 className="text-5xl font-black text-white tracking-tight drop-shadow-md">
              {idLapak}
            </h1>
            <div
              className={`absolute top-4 right-4 text-white px-3 py-1 rounded-full text-[10px] font-bold border ${
                isPaidToday
                  ? 'bg-rose-500 border-rose-400'
                  : isVacant
                    ? 'bg-amber-500 border-amber-400'
                    : 'bg-emerald-500 border-emerald-400'
              }`}
            >
              {isPaidToday ? 'SUDAH BAYAR HARI INI' : isVacant ? 'LAPAK KOSONG' : (info?.status || 'Aktif')}
            </div>
            {linkedCount > 1 && !isVacant && (
              <p className="text-blue-100 text-xs font-bold mt-2">
                {linkedCount} Lapak Terhubung ({info?.linkedLapak?.join(', ')})
              </p>
            )}
          </div>

          {/* Merchant Info Card */}
          <div className="mx-5 -mt-8 bg-white rounded-2xl shadow-xl p-6 text-center relative z-20 border border-gray-100">
            <div className="absolute top-3 right-3 flex items-center gap-1">
              <button
                type="button"
                onClick={() => openReplaceMerchantModal(idLapak)}
                className="text-amber-600 hover:text-amber-700 bg-amber-50 hover:bg-amber-100 p-2 rounded-lg transition"
                title={isVacant ? 'Isi Penyewa Baru' : 'Ganti / Kelola Penyewa Lapak'}
              >
                <i className="fas fa-exchange-alt text-xs"></i>
              </button>
              {currentUser?.isAdmin && (
                <button
                  type="button"
                  onClick={() => openEditMerchantModal(idLapak)}
                  className="text-gray-400 hover:text-blue-600 p-2 transition"
                  title="Edit Data Pedagang"
                >
                  <i className="fas fa-pencil-alt text-sm"></i>
                </button>
              )}
            </div>

            <label className="block text-[10px] text-gray-400 font-bold uppercase mb-1">
              Nama Pedagang {info?.idPedagang && !isVacant ? `(${info.idPedagang})` : ''}
            </label>
            <input
              type="text"
              value={namaPenyewa}
              readOnly={isVacant}
              onChange={e => setNamaPenyewa(e.target.value)}
              className={`w-full text-center text-2xl font-black border-none focus:ring-0 p-0 bg-transparent placeholder-gray-300 ${
                isVacant ? 'text-amber-600' : 'text-gray-800'
              }`}
              placeholder="Nama..."
            />

            {isVacant && (
              <div className="mt-4 bg-amber-50 border border-amber-200 rounded-xl p-3 space-y-2.5">
                <p className="text-[11px] font-semibold text-amber-800">
                  Lapak ini belum memiliki penyewa aktif.
                </p>
                <button
                  type="button"
                  onClick={() => openReplaceMerchantModal(idLapak)}
                  className="w-full bg-amber-500 hover:bg-amber-600 text-white py-2.5 px-4 rounded-xl text-xs font-extrabold shadow-xs active:scale-95 transition flex items-center justify-center gap-2"
                >
                  <i className="fas fa-user-plus"></i> Isi / Tempatkan Penyewa
                </button>
              </div>
            )}

            <div className="flex justify-center gap-2 mt-3 flex-wrap">
              <span className="text-[10px] bg-gray-100 text-gray-600 px-2.5 py-1 rounded-lg border border-gray-200 font-medium flex items-center">
                <i className="fas fa-calendar-alt mr-1"></i> {info?.joinDateLabel || '-'}
              </span>
              <span className="text-[10px] bg-blue-50 text-blue-600 px-2.5 py-1 rounded-lg border border-blue-100 font-bold">
                {info?.warga || 'Non Warga'}
              </span>
              <span
                className={`text-[10px] px-2.5 py-1 rounded-lg border font-bold ${
                  info?.hasSurat
                    ? 'bg-emerald-50 text-emerald-600 border-emerald-100'
                    : 'bg-rose-50 text-rose-600 border-rose-100'
                }`}
              >
                {info?.hasSurat ? '✓ Ada Surat' : '✕ Tanpa Surat'}
              </span>
            </div>

            <div className="mt-3 flex justify-center">
              <span className="inline-block bg-amber-100 text-amber-800 px-4 py-1.5 rounded-full text-xs font-bold border border-amber-200 shadow-xs">
                {info?.jenis || 'Umum'}
              </span>
            </div>

            {/* 5-Week History */}
            <div className="mt-5 bg-gray-50 p-3.5 rounded-xl border border-gray-100">
              <div className="flex items-center justify-center mb-2.5">
                <i className="fas fa-history text-gray-400 mr-2 text-xs"></i>
                <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wide">
                  Riwayat 5 Minggu
                </span>
              </div>
              {info?.history && info.history.length > 0 ? (
                <div className="grid grid-cols-5 gap-1.5">
                  {info.history.slice(0, 5).map((h, i) => {
                    const isPaid = h.status === 1;
                    const isNotJoined = h.status === -1;
                    return (
                      <div key={i} className="text-center min-w-0">
                        <div
                          className={`w-8 h-8 rounded-full flex items-center justify-center text-xs mx-auto shadow-xs ${
                            isPaid
                              ? 'bg-emerald-100 text-emerald-600'
                              : isNotJoined
                                ? 'bg-gray-200 text-gray-400'
                                : 'bg-rose-100 text-rose-600'
                          }`}
                          title={
                            isPaid
                              ? 'Hadir / Bayar'
                              : isNotJoined
                                ? 'Belum Bergabung'
                                : 'Tidak Hadir'
                          }
                        >
                          <i
                            className={`fas ${
                              isPaid ? 'fa-check' : isNotJoined ? 'fa-minus' : 'fa-times'
                            }`}
                          ></i>
                        </div>
                        <span className="text-[10px] text-gray-600 font-semibold tabular-nums mt-1 block truncate">
                          {h.tgl}
                        </span>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-[10px] text-gray-400 italic text-center">Belum ada riwayat</p>
              )}
            </div>
          </div>
        </div>

        {/* Input Form */}
        <form onSubmit={handleSubmit} className="p-5 mt-2 space-y-5">
          <div className="bg-white p-6 rounded-2xl shadow-md border border-gray-200 space-y-5">
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5">
                Tanggal Transaksi
              </label>
              <input
                type="date"
                value={tanggalInput}
                onChange={e => setTanggalInput(e.target.value)}
                className="w-full p-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none text-gray-800 font-semibold text-sm"
              />
            </div>

            <div>
              <label className="flex justify-between items-center text-xs font-bold text-gray-700 mb-2">
                <span>Retribusi Harian</span>
                {linkedCount > 1 && (
                  <span className="text-[10px] text-blue-600 bg-blue-50 px-2 py-0.5 rounded-md font-bold">
                    (Total {linkedCount} Lapak)
                  </span>
                )}
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-4 flex items-center font-bold text-gray-400 text-lg">
                  Rp
                </span>
                <input
                  type="text"
                  inputMode="numeric"
                  value={retribusiStr}
                  disabled={isFormLocked}
                  onChange={e => setRetribusiStr(e.target.value)}
                  className="block w-full pl-12 pr-4 py-3 border-2 border-gray-200 rounded-xl focus:border-blue-500 outline-none text-2xl font-bold text-gray-800 bg-gray-50 focus:bg-white disabled:bg-gray-100 disabled:text-gray-400"
                  placeholder="0"
                />
              </div>
              <div className="flex gap-2 mt-3">
                <button
                  type="button"
                  disabled={isFormLocked}
                  onClick={() => handleAddNominal('retribusi', 5000)}
                  className="flex-1 bg-emerald-50 text-emerald-700 py-3 rounded-xl text-xs font-bold border border-emerald-200 shadow-xs hover:bg-emerald-100 active:scale-95 disabled:opacity-50 transition"
                >
                  +5.000
                </button>
                <button
                  type="button"
                  disabled={isFormLocked}
                  onClick={() => handleAddNominal('retribusi', -5000)}
                  className="flex-1 bg-rose-50 text-rose-700 py-3 rounded-xl text-xs font-bold border border-rose-200 shadow-xs hover:bg-rose-100 active:scale-95 disabled:opacity-50 transition"
                >
                  -5.000
                </button>
              </div>
            </div>

            <div className="pt-4 border-t border-dashed border-gray-200">
              <label className="flex justify-between items-center text-xs font-bold text-gray-700 mb-2">
                <span>Biaya Listrik</span>
                {linkedCount > 1 && (
                  <span className="text-[10px] text-blue-600 bg-blue-50 px-2 py-0.5 rounded-md font-bold">
                    (Total {linkedCount} Lapak)
                  </span>
                )}
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-4 flex items-center font-bold text-gray-400 text-lg">
                  Rp
                </span>
                <input
                  type="text"
                  inputMode="numeric"
                  value={listrikStr}
                  disabled={isFormLocked}
                  onChange={e => setListrikStr(e.target.value)}
                  className="block w-full pl-12 pr-4 py-3 border-2 border-gray-200 rounded-xl focus:border-blue-500 outline-none text-2xl font-bold text-gray-800 bg-gray-50 focus:bg-white disabled:bg-gray-100 disabled:text-gray-400"
                  placeholder="0"
                />
              </div>
              <div className="flex gap-2 mt-3">
                <button
                  type="button"
                  disabled={isFormLocked}
                  onClick={() => handleAddNominal('listrik', 5000)}
                  className="flex-1 bg-emerald-50 text-emerald-700 py-3 rounded-xl text-xs font-bold border border-emerald-200 shadow-xs hover:bg-emerald-100 active:scale-95 disabled:opacity-50 transition"
                >
                  +5.000
                </button>
                <button
                  type="button"
                  disabled={isFormLocked}
                  onClick={() => handleAddNominal('listrik', -5000)}
                  className="flex-1 bg-rose-50 text-rose-700 py-3 rounded-xl text-xs font-bold border border-rose-200 shadow-xs hover:bg-rose-100 active:scale-95 disabled:opacity-50 transition"
                >
                  -5.000
                </button>
              </div>
            </div>

            {formError && (
              <div
                role="alert"
                className="bg-rose-50 border border-rose-200 rounded-xl p-3.5 flex items-start gap-2.5 text-left"
              >
                <i className="fas fa-circle-exclamation text-rose-600 text-sm mt-0.5 shrink-0"></i>
                <p className="text-xs font-semibold text-rose-800 leading-relaxed">
                  {formError}
                </p>
              </div>
            )}

            <button
              type="submit"
              disabled={isFormLocked}
              className="w-full bg-blue-600 text-white py-4 rounded-xl font-bold text-base hover:bg-blue-700 flex items-center justify-center shadow-xl shadow-blue-200 transition transform active:scale-95 disabled:bg-gray-300 disabled:shadow-none"
            >
              <i className="fas fa-save mr-2"></i> Simpan & Bayar
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
