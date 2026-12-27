import React, { useState, useEffect, useCallback } from 'react';
import { useApp } from '../context/AppContext';
import { DashboardData } from '../types';
import * as api from '../services/api';

const formatRupiah = (num: number) =>
  new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(num);

const buildWaReportText = (dt: DashboardData, isLocked: boolean, petugasName: string): string => {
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
    dt.details.keluarItems.forEach((item) => {
      text += `- ${item.kategori} (${item.item}): ${formatRupiah(item.nominal)}\n`;
    });
  } else {
    text += `- (Nihil)\n`;
  }
  text += `\n*Total Keluar: ${formatRupiah(dt.keluar || 0)}*\n\n`;

  text += `*LABA BERSIH: ${formatRupiah(dt.saldo || 0)}*\n\n`;
  text += `Petugas: ${petugasName}`;
  return text;
};

async function copyTextWithFallback(text: string): Promise<boolean> {
  if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fallback below for sandboxed iframe / WebView clipboard restrictions
    }
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.top = '-9999px';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    textarea.setSelectionRange(0, text.length);
    const copied = document.execCommand('copy');
    document.body.removeChild(textarea);
    return copied;
  } catch {
    return false;
  }
}

export const RekapView: React.FC = () => {
  const {
    currentUser,
    pendingQueue,
    failedQueue,
    showSuccess,
    switchView,
    setIsLoading
  } = useApp();

  const [rekapData, setRekapData] = useState<DashboardData | null>(null);
  const [isFetching, setIsFetching] = useState(true);
  const [rekapError, setRekapError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const [isWaPreviewOpen, setIsWaPreviewOpen] = useState(false);
  const [waPreviewText, setWaPreviewText] = useState('');
  const [copyStatus, setCopyStatus] = useState<'idle' | 'copied' | 'failed'>('idle');

  const [isLockConfirmOpen, setIsLockConfirmOpen] = useState(false);
  const [isLocking, setIsLocking] = useState(false);

  const setIsLoadingRef = React.useRef(setIsLoading);
  setIsLoadingRef.current = setIsLoading;

  const loadRekap = useCallback(async (isMountedCheck?: () => boolean) => {
    setIsFetching(true);
    setRekapError(null);
    setActionError(null);
    setIsLoadingRef.current(true, 'REKAP');

    try {
      const data = await api.fetchRekapData();
      if (isMountedCheck && !isMountedCheck()) return;
      if (data) {
        setRekapData(data);
        setIsLoadingRef.current(false);
      } else {
        setRekapError('Data rekapitulasi belum berhasil dimuat dari server. Periksa koneksi internet lalu tekan Muat Ulang.');
        setIsLoadingRef.current(false, undefined, true);
      }
    } catch (err) {
      if (isMountedCheck && !isMountedCheck()) return;
      console.warn('Gagal memuat rekap:', err);
      setRekapError('Gagal memuat data rekapitulasi. Periksa koneksi internet lalu coba lagi.');
      setIsLoadingRef.current(false, undefined, true);
    } finally {
      if (!isMountedCheck || isMountedCheck()) {
        setIsFetching(false);
      }
    }
  }, []);

  useEffect(() => {
    let isMounted = true;
    loadRekap(() => isMounted);
    return () => {
      isMounted = false;
      setIsLoadingRef.current(false, undefined, true);
    };
  }, [loadRekap]);

  const dt = rekapData;
  // Jika tanggal terakhir di RekapHarian SAMA dengan tanggal terakhir di Retribusi -> isLocked = true
  // Jika TIDAK SAMA -> isLocked = false (tombol Kunci Data aktif)
  const isLocked = Boolean(dt?.isLocked ?? dt?.isHistorical);
  const masukLain = dt?.details?.masukLain || {};
  const keluarItems = dt?.details?.keluarItems || [];

  const handleOpenWaPreview = () => {
    setActionError(null);
    if (!dt) {
      setActionError('Data rekapitulasi belum selesai dimuat.');
      return;
    }
    const text = buildWaReportText(dt, isLocked, currentUser?.nama || dt.petugasKunci || 'Petugas');
    setWaPreviewText(text);
    setCopyStatus('idle');
    setIsWaPreviewOpen(true);
  };

  const handleConfirmCopyWa = async () => {
    const ok = await copyTextWithFallback(waPreviewText);
    setCopyStatus(ok ? 'copied' : 'failed');
  };

  const handleRequestLock = () => {
    setActionError(null);
    if (!dt) {
      setActionError('Data rekapitulasi belum dimuat. Silakan tekan Muat Ulang.');
      return;
    }
    if (isLocked) {
      setActionError('Data tanggal terakhir ini sudah dikunci di RekapHarian.');
      return;
    }
    if (pendingQueue.length > 0) {
      setActionError(
        `Masih ada ${pendingQueue.length} transaksi dalam antrian pengiriman. Tunggu hingga status sinkronisasi kembali Terhubung sebelum mengunci data.`
      );
      return;
    }
    if (failedQueue.length > 0) {
      setActionError(
        `Ada ${failedQueue.length} transaksi gagal sinkron. Ketuk tombol Gagal di halaman utama untuk Kirim Ulang atau Hapus terlebih dahulu sebelum Tutup Buku.`
      );
      return;
    }
    setIsLockConfirmOpen(true);
  };

  const handleConfirmLockData = async () => {
    if (!dt || isLocking) return;
    setIsLockConfirmOpen(false);
    setActionError(null);
    setIsLocking(true);
    setIsLoading(true, 'LOCK_REKAP');

    try {
      const res = await api.prosesTutupBuku(
        dt,
        currentUser?.nama || 'Petugas',
        currentUser?.username || 'petugas'
      );
      setRekapData({
        ...dt,
        isLocked: true,
        isHistorical: true,
        isToday: false,
        waktuKunci: res.waktuKunci,
        petugasKunci: res.petugasKunci
      });
      setIsLoading(false);
      showSuccess(res.message || 'Tutup Buku Berhasil!', () => {
        switchView('viewDashboard');
      });
    } catch (err) {
      setIsLoading(false, undefined, true);
      const message = err instanceof Error ? err.message : String(err);
      setActionError(`Gagal Tutup Buku: ${message}`);
    } finally {
      setIsLocking(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 flex flex-col max-w-md mx-auto relative pb-24">
      {/* Header */}
      <div className="bg-purple-700 p-4 text-white flex items-center justify-between shadow-md">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => switchView('viewDashboard')}
            className="p-1 active:scale-95"
            aria-label="Kembali"
          >
            <i className="fas fa-arrow-left text-lg"></i>
          </button>
          <h2 className="font-bold text-base">Tutup Buku & Rekapitulasi</h2>
        </div>
        <button
          type="button"
          onClick={() => loadRekap()}
          disabled={isFetching || isLocking}
          className="px-2.5 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-xs font-bold flex items-center gap-1.5 disabled:opacity-50 active:scale-95 transition"
          aria-label="Muat ulang data rekap"
        >
          <i className={`fas fa-sync-alt ${isFetching ? 'fa-spin' : ''}`}></i>
          <span>Muat Ulang</span>
        </button>
      </div>

      <div className="p-4 flex-1 space-y-3">
        {rekapError && (
          <div className="bg-rose-50 border border-rose-200 text-rose-800 p-3.5 rounded-xl text-xs flex items-start gap-2.5 shadow-sm">
            <i className="fas fa-exclamation-triangle text-rose-600 text-base mt-0.5 flex-shrink-0"></i>
            <div className="flex-1">
              <p className="font-bold">Gagal Memuat Data</p>
              <p className="mt-0.5 leading-relaxed">{rekapError}</p>
              <button
                type="button"
                onClick={() => loadRekap()}
                className="mt-2 bg-rose-600 text-white px-3 py-1.5 rounded-lg font-bold text-[11px] active:scale-95"
              >
                Coba Lagi
              </button>
            </div>
          </div>
        )}

        {actionError && (
          <div className="bg-rose-50 border border-rose-300 text-rose-900 p-3.5 rounded-xl text-xs flex items-start gap-2.5 shadow-sm">
            <i className="fas fa-times-circle text-rose-600 text-base mt-0.5 flex-shrink-0"></i>
            <div className="flex-1">
              <p className="font-bold">Proses Tidak Dapat Dilanjutkan</p>
              <p className="mt-0.5 leading-relaxed">{actionError}</p>
            </div>
            <button
              type="button"
              onClick={() => setActionError(null)}
              className="text-rose-500 hover:text-rose-700 p-0.5"
              aria-label="Tutup pesan"
            >
              <i className="fas fa-times"></i>
            </button>
          </div>
        )}

        <div className="bg-white rounded-2xl shadow-xl overflow-hidden border border-gray-200">
          {/* Header Card */}
          <div className="p-4 bg-gray-50 border-b border-gray-100 text-center">
            <p className="text-gray-400 text-xs font-semibold uppercase tracking-wider">
              {isLocked ? 'Arsip Tutup Buku Tanggal Terakhir' : 'Rekapitulasi Tanggal Terakhir (Belum Dikunci)'}
            </p>
            <p className="font-black text-2xl text-gray-800 mt-1 tabular-nums">
              {dt?.tgl || (isFetching ? 'Memuat...' : 'Belum Ada Data')}
            </p>
          </div>

          <div className="p-5 space-y-5 text-sm">
            {/* Status Banner */}
            {dt && (
              isLocked ? (
                <div className="bg-amber-50 border border-amber-300 text-amber-900 p-3.5 rounded-xl text-xs flex items-start gap-2.5">
                  <i className="fas fa-archive text-amber-600 text-base mt-0.5 flex-shrink-0"></i>
                  <div>
                    <p className="font-bold">Arsip Tanggal Terakhir ({dt.tgl})</p>
                    <p className="text-[11px] text-amber-800 mt-0.5 leading-relaxed">
                      Tanggal terakhir di sheet <b>RekapHarian</b> sudah sama dengan tanggal transaksi terakhir di <b>Retribusi</b>. Data ini telah ditutup buku.
                    </p>
                    {(dt.waktuKunci || dt.petugasKunci) && (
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
                      <span className="font-bold">Siap Kunci Data ({dt.tgl})</span>
                      <span className="text-[10px] bg-emerald-200 text-emerald-900 px-2 py-0.5 font-extrabold rounded">
                        Belum Dikunci
                      </span>
                    </div>
                    <p className="text-[11px] text-emerald-800 mt-0.5 leading-relaxed">
                      Rekapitulasi transaksi tanggal terakhir ({dt.tgl}) belum tercatat di <b>RekapHarian</b>. Silakan tekan tombol <b>Kunci Data</b> untuk menutup buku.
                    </p>
                  </div>
                </div>
              )
            )}

            {/* Pemasukan Section */}
            <div>
              <h4 className="text-[10px] font-extrabold text-gray-400 uppercase tracking-wider mb-2.5">
                Pemasukan
              </h4>
              <div className="space-y-2 text-xs">
                <div className="flex justify-between text-gray-700 bg-gray-50 p-2 rounded-xl font-medium">
                  <span>Stand Membayar</span>
                  <span className="font-bold text-gray-900 tabular-nums">{dt?.details?.jumlahLapak || 0} Unit</span>
                </div>
                <div className="flex justify-between text-gray-600 px-2">
                  <span>Retribusi Lapak</span>
                  <span className="font-bold tabular-nums">{formatRupiah(dt?.details?.retribusiPokok || 0)}</span>
                </div>
                {Boolean(dt?.details?.listrik) && (
                  <div className="flex justify-between text-gray-600 px-2">
                    <span>Biaya Listrik</span>
                    <span className="font-bold tabular-nums">{formatRupiah(dt?.details?.listrik || 0)}</span>
                  </div>
                )}

                {Object.entries(masukLain).map(([cat, val]) => (
                  <div key={cat} className="flex justify-between text-gray-600 px-2">
                    <span>{cat}</span>
                    <span className="font-bold tabular-nums">{formatRupiah(val)}</span>
                  </div>
                ))}
              </div>

              <div className="flex justify-between mt-3 pt-2 border-t border-dashed border-gray-200 font-extrabold text-emerald-600 text-sm">
                <span>Total Pemasukan</span>
                <span className="tabular-nums">{formatRupiah(dt?.masuk || 0)}</span>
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
                    <div key={i} className="flex justify-between gap-2 text-gray-600 px-2">
                      <span>{item.kategori} ({item.item})</span>
                      <span className="font-bold tabular-nums whitespace-nowrap">{formatRupiah(item.nominal)}</span>
                    </div>
                  ))
                ) : (
                  <p className="text-gray-400 text-xs italic px-2">Belum ada pengeluaran</p>
                )}
              </div>

              <div className="flex justify-between mt-3 pt-2 border-t border-dashed border-gray-200 font-extrabold text-rose-500 text-sm">
                <span>Total Pengeluaran</span>
                <span className="tabular-nums">{formatRupiah(dt?.keluar || 0)}</span>
              </div>
            </div>

            {/* Laba Bersih Asli */}
            <div className="bg-amber-50 p-4 rounded-xl border border-amber-200 shadow-xs">
              <div className="flex justify-between items-center gap-2">
                <div>
                  <span className="font-extrabold text-gray-700 text-xs uppercase tracking-wide block">
                    Laba Bersih
                  </span>
                  <span className="text-[10px] text-gray-500 font-medium">
                    Pemasukan - Pengeluaran
                  </span>
                </div>
                <span className="font-black text-2xl text-emerald-700 tabular-nums">
                  {formatRupiah(dt?.saldo || 0)}
                </span>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="p-4 bg-gray-50 border-t border-gray-100 flex gap-2.5">
            <button
              type="button"
              onClick={handleOpenWaPreview}
              disabled={!dt || isFetching}
              className="flex-1 bg-emerald-600 text-white py-3 rounded-xl font-bold shadow-md hover:bg-emerald-700 transition flex justify-center items-center text-xs active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <i className="fab fa-whatsapp mr-1.5 text-sm"></i> Salin Laporan WA
            </button>

            {isLocked ? (
              <button
                type="button"
                disabled
                className="flex-1 bg-gray-200 text-gray-400 py-3 rounded-xl font-bold text-xs cursor-not-allowed flex justify-center items-center gap-1.5 border border-gray-300"
              >
                <i className="fas fa-lock"></i> Data Sudah Dikunci
              </button>
            ) : (
              <button
                type="button"
                onClick={handleRequestLock}
                disabled={!dt || isFetching || isLocking}
                className="flex-1 bg-gray-800 text-white py-3 rounded-xl font-bold shadow-md hover:bg-gray-900 transition text-xs active:scale-95 flex justify-center items-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <i className={`fas ${isLocking ? 'fa-spinner fa-spin' : 'fa-lock'}`}></i>
                {isLocking ? 'Mengunci...' : 'Kunci Data'}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Modal Preview Laporan WhatsApp */}
      {isWaPreviewOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-3"
          role="dialog"
          aria-modal="true"
          aria-labelledby="wa-preview-title"
        >
          <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl overflow-hidden border border-gray-200 flex flex-col max-h-[85vh]">
            <div className="bg-emerald-600 text-white px-4 py-3.5 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <i className="fab fa-whatsapp text-lg"></i>
                <h3 id="wa-preview-title" className="font-bold text-sm">
                  Preview Laporan WhatsApp
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsWaPreviewOpen(false)}
                className="p-1 text-white/90 hover:text-white active:scale-95"
                aria-label="Tutup preview"
              >
                <i className="fas fa-times text-base"></i>
              </button>
            </div>

            <div className="p-4 overflow-y-auto flex-1 bg-emerald-50/40">
              <p className="text-[11px] text-gray-600 mb-2">
                Periksa kembali isi laporan di bawah ini sebelum disalin ke WhatsApp.
              </p>
              <div className="bg-white border border-emerald-200 rounded-xl p-3.5 shadow-xs">
                <pre className="whitespace-pre-wrap break-words font-sans text-xs text-gray-800 leading-relaxed select-all">
                  {waPreviewText}
                </pre>
              </div>

              {copyStatus === 'copied' && (
                <div className="mt-3 bg-emerald-100 border border-emerald-300 text-emerald-900 rounded-xl px-3 py-2 text-xs font-semibold flex items-center gap-2">
                  <i className="fas fa-check-circle text-emerald-600"></i>
                  <span>Laporan berhasil disalin! Silakan tempel (paste) di WhatsApp.</span>
                </div>
              )}
              {copyStatus === 'failed' && (
                <div className="mt-3 bg-amber-100 border border-amber-300 text-amber-900 rounded-xl px-3 py-2 text-xs font-semibold flex items-center gap-2">
                  <i className="fas fa-info-circle text-amber-600"></i>
                  <span>Browser membatasi salin otomatis. Tekan lama teks di atas lalu pilih Salin.</span>
                </div>
              )}
            </div>

            <div className="p-4 bg-white border-t border-gray-100 flex gap-2.5">
              <button
                type="button"
                onClick={() => setIsWaPreviewOpen(false)}
                className="px-4 py-3 rounded-xl font-bold text-xs text-gray-700 bg-gray-100 hover:bg-gray-200 active:scale-95 transition"
              >
                Tutup
              </button>
              <button
                type="button"
                onClick={handleConfirmCopyWa}
                className={`flex-1 py-3 rounded-xl font-bold text-xs text-white shadow-md flex items-center justify-center gap-2 active:scale-95 transition ${
                  copyStatus === 'copied'
                    ? 'bg-emerald-700 hover:bg-emerald-800'
                    : 'bg-emerald-600 hover:bg-emerald-700'
                }`}
              >
                <i className={`fas ${copyStatus === 'copied' ? 'fa-check' : 'fa-copy'}`}></i>
                {copyStatus === 'copied' ? 'Tersalin!' : 'Salin Teks WA'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Konfirmasi Kunci Data / Tutup Buku */}
      {isLockConfirmOpen && dt && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="lock-confirm-title"
        >
          <div className="bg-white w-full max-w-sm rounded-2xl shadow-2xl overflow-hidden border border-gray-200">
            <div className="bg-gray-800 text-white px-4 py-3.5 flex items-center gap-2.5">
              <i className="fas fa-lock text-amber-400"></i>
              <h3 id="lock-confirm-title" className="font-bold text-sm">
                Konfirmasi Tutup Buku
              </h3>
            </div>

            <div className="p-4 space-y-3 text-xs text-gray-700">
              <p className="leading-relaxed">
                Anda akan menyimpan rekapitulasi tanggal <b className="text-gray-900">{dt.tgl}</b> secara permanen ke sheet <b>RekapHarian</b>.
              </p>

              <div className="bg-gray-50 border border-gray-200 rounded-xl p-3 space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-gray-500">Total Pemasukan</span>
                  <span className="font-bold text-emerald-600 tabular-nums">{formatRupiah(dt.masuk || 0)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Total Pengeluaran</span>
                  <span className="font-bold text-rose-500 tabular-nums">{formatRupiah(dt.keluar || 0)}</span>
                </div>
                <div className="flex justify-between pt-1.5 border-t border-dashed border-gray-300">
                  <span className="font-bold text-gray-800">Laba Bersih</span>
                  <span className="font-black text-emerald-700 tabular-nums">{formatRupiah(dt.saldo || 0)}</span>
                </div>
              </div>

              <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-2">
                Pastikan seluruh transaksi pasar hari ini sudah masuk sebelum mengunci data.
              </p>
            </div>

            <div className="p-4 bg-gray-50 border-t border-gray-100 flex gap-2.5">
              <button
                type="button"
                onClick={() => setIsLockConfirmOpen(false)}
                className="flex-1 py-2.5 rounded-xl font-bold text-xs text-gray-700 bg-white border border-gray-300 hover:bg-gray-100 active:scale-95 transition"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmLockData}
                className="flex-1 py-2.5 rounded-xl font-bold text-xs text-white bg-gray-800 hover:bg-gray-900 shadow-md active:scale-95 transition flex items-center justify-center gap-1.5"
              >
                <i className="fas fa-lock"></i>
                Ya, Kunci Data
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
