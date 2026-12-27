import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { DashboardData } from '../types';
import * as api from '../services/api';

const formatRupiah = (num: number) =>
  new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(num);

export const RekapView: React.FC = () => {
  const {
    currentUser,
    pendingQueue,
    showSuccess,
    switchView,
    setIsLoading
  } = useApp();

  const [rekapData, setRekapData] = useState<DashboardData | null>(null);

  useEffect(() => {
    let isMounted = true;
    setIsLoading(true);

    api.fetchRekapData()
      .then((data) => {
        if (isMounted) {
          setRekapData(data);
        }
      })
      .catch((err) => {
        console.warn("Gagal memuat rekap:", err);
      })
      .finally(() => {
        if (isMounted) {
          setIsLoading(false);
        }
      });

    return () => {
      isMounted = false;
      setIsLoading(false);
    };
  }, []);

  const dt = rekapData;
  // Jika tanggal terakhir di RekapHarian SAMA dengan tanggal terakhir di Retribusi -> isLocked = true
  // Jika TIDAK SAMA -> isLocked = false (tombol Kunci Data aktif)
  const isLocked = Boolean(dt?.isLocked ?? dt?.isHistorical);
  const masukLain = dt?.details?.masukLain || {};
  const keluarItems = dt?.details?.keluarItems || [];

  const handleCopyReport = () => {
    if (!dt) return alert("Data belum dimuat");

    let text = `*LAPORAN KEUANGAN PASAR UMKM*\n`;
    text += `Tanggal: ${dt.tgl} ${isLocked ? '(Arsip Tanggal Terakhir)' : ''}\n\n`;

    text += `*PEMASUKAN*\n`;
    text += `- Stand Bayar: ${dt.details?.jumlahLapak || 0} Unit\n`;
    text += `- Retribusi: ${formatRupiah(dt.details?.retribusiPokok || 0)}\n`;
    if (Boolean(dt.details?.listrik)) {
      text += `- Listrik: ${formatRupiah(dt.details?.listrik || 0)}\n`;
    }

    if (dt.details?.masukLain) {
      Object.entries(dt.details.masukLain).forEach(([cat, val]) => {
        if (val > 0) text += `- ${cat}: ${formatRupiah(val)}\n`;
      });
    }
    text += `*Total Masuk: ${formatRupiah(dt.masuk || 0)}*\n\n`;

    text += `*PENGELUARAN*\n`;
    if (dt.details?.keluarItems && dt.details.keluarItems.length > 0) {
      dt.details.keluarItems.forEach(item => {
        text += `- ${item.kategori} (${item.item}): ${formatRupiah(item.nominal)}\n`;
      });
    } else {
      text += `- (Nihil)\n`;
    }
    text += `\n*Total Keluar: ${formatRupiah(dt.keluar || 0)}*\n\n`;

    text += `*LABA BERSIH: ${formatRupiah(dt.saldo || 0)}*\n\n`;
    text += `Petugas: ${currentUser?.nama || dt.petugasKunci || 'Petugas'}`;

    navigator.clipboard.writeText(text);
    alert("Laporan berhasil disalin! Silakan paste di WhatsApp.");
  };

  const handleLockData = async () => {
    if (!dt) return;
    if (isLocked) {
      return alert("Data tanggal terakhir ini sudah dikunci di RekapHarian.");
    }

    if (pendingQueue.length > 0) {
      return alert(`Masih ada ${pendingQueue.length} data dalam antrian pengiriman. Tunggu hingga indikator berwarna hijau.`);
    }

    if (!confirm(`Apakah Anda yakin ingin Kunci Data / Tutup Buku untuk transaksi tanggal ${dt.tgl}?`)) return;

    setIsLoading(true, 'LOCK_REKAP');
    try {
      const msg = await api.prosesTutupBuku(dt, currentUser?.nama || 'Petugas', currentUser?.username || 'petugas');
      const nowTime = new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }).replace('.', ':');
      setRekapData({
        ...dt,
        isLocked: true,
        isHistorical: true,
        isToday: false,
        waktuKunci: nowTime,
        petugasKunci: currentUser?.nama || 'Petugas'
      });
      setIsLoading(false);
      showSuccess(msg || 'Tutup Buku Berhasil!', () => {
        switchView('viewDashboard');
      });
    } catch (err) {
      setIsLoading(false);
      alert("Gagal Tutup Buku: " + err);
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 flex flex-col max-w-md mx-auto relative pb-24">
      {/* Header */}
      <div className="bg-purple-700 p-4 text-white flex items-center justify-between shadow-md">
        <div className="flex items-center gap-3">
          <button onClick={() => switchView('viewDashboard')} className="p-1">
            <i className="fas fa-arrow-left text-lg"></i>
          </button>
          <h2 className="font-bold text-base">Tutup Buku & Rekapitulasi</h2>
        </div>
      </div>

      <div className="p-4 flex-1">
        <div className="bg-white rounded-2xl shadow-xl overflow-hidden border border-gray-200">
          {/* Header Card */}
          <div className="p-4 bg-gray-50 border-b border-gray-100 text-center">
            <p className="text-gray-400 text-xs font-semibold uppercase tracking-wider">
              {isLocked ? 'Arsip Tutup Buku Tanggal Terakhir' : 'Rekapitulasi Tanggal Terakhir (Belum Dikunci)'}
            </p>
            <p className="font-black text-2xl text-gray-800 mt-1">
              {dt?.tgl || 'Memuat...'}
            </p>
          </div>

          <div className="p-5 space-y-5 text-sm">
            {/* Status Banner */}
            {isLocked ? (
              <div className="bg-amber-50 border border-amber-300 text-amber-900 p-3.5 rounded-xl text-xs flex items-start gap-2.5">
                <i className="fas fa-archive text-amber-600 text-base mt-0.5 flex-shrink-0"></i>
                <div>
                  <p className="font-bold">Arsip Tanggal Terakhir ({dt?.tgl})</p>
                  <p className="text-[11px] text-amber-800 mt-0.5 leading-relaxed">
                    Tanggal terakhir di sheet <b>RekapHarian</b> sudah sama dengan tanggal transaksi terakhir di <b>Retribusi</b>. Data ini telah ditutup buku.
                  </p>
                  {(dt?.waktuKunci || dt?.petugasKunci) && (
                    <p className="text-[10px] text-amber-700 font-semibold mt-1">
                      Dikunci {dt.waktuKunci ? `pukul ${dt.waktuKunci} WIB` : ''} {dt.petugasKunci ? `oleh ${dt.petugasKunci}` : ''}
                    </p>
                  )}
                </div>
              </div>
            ) : (
              <div className="bg-emerald-50 border border-emerald-200 text-emerald-900 p-3.5 rounded-xl text-xs flex items-start gap-2.5">
                <i className="fas fa-unlock-alt text-emerald-600 text-base mt-0.5 flex-shrink-0"></i>
                <div className="flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold">Siap Kunci Data ({dt?.tgl})</span>
                    <span className="text-[10px] bg-emerald-200 text-emerald-900 px-2 py-0.5 rounded-full font-extrabold">
                      Belum Dikunci
                    </span>
                  </div>
                  <p className="text-[11px] text-emerald-800 mt-0.5 leading-relaxed">
                    Rekapitulasi transaksi tanggal terakhir ({dt?.tgl}) belum tercatat di <b>RekapHarian</b>. Silakan tekan tombol <b>Kunci Data</b> untuk menutup buku.
                  </p>
                </div>
              </div>
            )}

            {/* Pemasukan Section */}
            <div>
              <h4 className="text-[10px] font-extrabold text-gray-400 uppercase tracking-wider mb-2.5">
                Pemasukan
              </h4>
              <div className="space-y-2 text-xs">
                <div className="flex justify-between text-gray-700 bg-gray-50 p-2 rounded-xl font-medium">
                  <span>Stand Membayar</span>
                  <span className="font-bold text-gray-900">{dt?.details?.jumlahLapak || 0} Unit</span>
                </div>
                <div className="flex justify-between text-gray-600 px-2">
                  <span>Retribusi Lapak</span>
                  <span className="font-bold">{formatRupiah(dt?.details?.retribusiPokok || 0)}</span>
                </div>
                {Boolean(dt?.details?.listrik) && (
                  <div className="flex justify-between text-gray-600 px-2">
                    <span>Biaya Listrik</span>
                    <span className="font-bold">{formatRupiah(dt?.details?.listrik || 0)}</span>
                  </div>
                )}

                {Object.entries(masukLain).map(([cat, val]) => (
                  <div key={cat} className="flex justify-between text-gray-600 px-2">
                    <span>{cat}</span>
                    <span className="font-bold">{formatRupiah(val)}</span>
                  </div>
                ))}
              </div>

              <div className="flex justify-between mt-3 pt-2 border-t border-dashed border-gray-200 font-extrabold text-emerald-600 text-sm">
                <span>Total Pemasukan</span>
                <span>{formatRupiah(dt?.masuk || 0)}</span>
              </div>
            </div>

            {/* Pengeluaran Section */}
            <div>
              <h4 className="text-[10px] font-extrabold text-gray-400 uppercase tracking-wider mb-2.5">
                Pengeluaran
              </h4>
              <div className="space-y-2 text-xs">
                {keluarItems.length > 0 ? (
                  keluarItems.map((item, i) => (
                    <div key={i} className="flex justify-between text-gray-600 px-2">
                      <span>{item.kategori} ({item.item})</span>
                      <span className="font-bold">{formatRupiah(item.nominal)}</span>
                    </div>
                  ))
                ) : (
                  <p className="text-gray-400 text-xs italic px-2">Belum ada pengeluaran</p>
                )}
              </div>

              <div className="flex justify-between mt-3 pt-2 border-t border-dashed border-gray-200 font-extrabold text-rose-500 text-sm">
                <span>Total Pengeluaran</span>
                <span>{formatRupiah(dt?.keluar || 0)}</span>
              </div>
            </div>

            {/* Laba Bersih Asli (Tanpa Pembagian Kas Masjid / Kas Blok) */}
            <div className="bg-amber-50 p-4 rounded-xl border border-amber-200 shadow-xs">
              <div className="flex justify-between items-center">
                <div>
                  <span className="font-extrabold text-gray-700 text-xs uppercase tracking-wide block">
                    Laba Bersih
                  </span>
                  <span className="text-[10px] text-gray-500 font-medium">
                    Pemasukan - Pengeluaran
                  </span>
                </div>
                <span className="font-black text-2xl text-emerald-700">
                  {formatRupiah(dt?.saldo || 0)}
                </span>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="p-4 bg-gray-50 border-t border-gray-100 flex gap-2.5">
            <button
              onClick={handleCopyReport}
              className="flex-1 bg-emerald-600 text-white py-3 rounded-xl font-bold shadow-md hover:bg-emerald-700 transition flex justify-center items-center text-xs active:scale-95"
            >
              <i className="fas fa-copy mr-1.5"></i> Salin Laporan WA
            </button>

            {isLocked ? (
              <button
                type="button"
                disabled={true}
                className="flex-1 bg-gray-200 text-gray-400 py-3 rounded-xl font-bold text-xs cursor-not-allowed flex justify-center items-center gap-1.5 border border-gray-300"
              >
                <i className="fas fa-lock"></i> Data Sudah Dikunci
              </button>
            ) : (
              <button
                type="button"
                onClick={handleLockData}
                className="flex-1 bg-gray-800 text-white py-3 rounded-xl font-bold shadow-md hover:bg-gray-900 transition text-xs active:scale-95 flex justify-center items-center gap-1.5"
              >
                <i className="fas fa-lock"></i> Kunci Data
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
