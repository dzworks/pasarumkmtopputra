import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { Html5Qrcode } from 'html5-qrcode';
import { LapakInfo } from '../types';

const normalizeSearchKey = (value: string): string =>
  value.toLowerCase().replace(/[^a-z0-9]/g, '');

const isSubsequence = (needle: string, haystack: string): boolean => {
  let i = 0;
  for (let j = 0; j < haystack.length && i < needle.length; j++) {
    if (needle[i] === haystack[j]) i++;
  }
  return i === needle.length;
};

const levenshteinDistance = (a: string, b: string): number => {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;

  const prev = new Array<number>(b.length + 1);
  const curr = new Array<number>(b.length + 1);
  for (let j = 0; j <= b.length; j++) prev[j] = j;

  for (let i = 1; i <= a.length; i++) {
    curr[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
    }
    for (let j = 0; j <= b.length; j++) prev[j] = curr[j];
  }
  return prev[b.length];
};

const scoreLapakMatch = (item: LapakInfo, rawQuery: string): number => {
  const qRaw = rawQuery.trim().toLowerCase();
  if (!qRaw) return 0;

  const qNorm = normalizeSearchKey(qRaw);
  const idRaw = (item.id || '').toLowerCase();
  const idNorm = normalizeSearchKey(idRaw);
  const nameRaw = (item.nama || '').toLowerCase();
  const nameNorm = normalizeSearchKey(nameRaw);

  if (idRaw === qRaw) return 0;
  if (qNorm && idNorm === qNorm) return 1;
  if (idRaw.startsWith(qRaw)) return 2;
  if (qNorm && idNorm.startsWith(qNorm)) return 3;
  if (qNorm && idNorm.includes(qNorm)) return 4;
  if (nameRaw === qRaw) return 4.5;
  if (nameRaw.startsWith(qRaw)) return 5;
  if (nameRaw.includes(qRaw)) return 6;
  if (qNorm && nameNorm.includes(qNorm)) return 6.5;

  if (qNorm.length >= 2) {
    if (isSubsequence(qNorm, idNorm)) return 7;
    if (isSubsequence(qNorm, nameNorm)) return 7.5;

    const maxDist = qNorm.length <= 4 ? 1 : 2;
    const idDist = levenshteinDistance(qNorm, idNorm);
    if (idDist <= maxDist) return 8 + idDist * 0.1;

    // Bandingkan dengan potongan ID atau kata pada nama pedagang agar tahan salah ketik
    if (qNorm.length < idNorm.length) {
      let bestWindow = maxDist + 1;
      for (let start = 0; start <= idNorm.length - qNorm.length; start++) {
        const sub = idNorm.slice(start, start + qNorm.length);
        const d = levenshteinDistance(qNorm, sub);
        if (d < bestWindow) bestWindow = d;
      }
      if (bestWindow <= maxDist) return 8.3 + bestWindow * 0.1;
    }

    const words = nameRaw.split(/\s+/).map(normalizeSearchKey).filter(Boolean);
    for (const w of words) {
      const target = w.length > qNorm.length ? w.slice(0, qNorm.length) : w;
      const d = levenshteinDistance(qNorm, target);
      if (d <= maxDist) return 9 + d * 0.1;
    }
  }

  return -1;
};

export const ScanView: React.FC = () => {
  const {
    masterData,
    isMasterSyncing,
    masterSyncError,
    refreshMasterData,
    setSelectedLapakId,
    switchView
  } = useApp();
  const [manualQuery, setManualQuery] = useState('');
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [scanError, setScanError] = useState<string | null>(null);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [isSwitchingCamera, setIsSwitchingCamera] = useState(false);

  const scannerRef = useRef<Html5Qrcode | null>(null);
  const isMountedRef = useRef<boolean>(true);
  const searchContainerRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const listRef = useRef<HTMLUListElement | null>(null);

  const allLapaks = useMemo<LapakInfo[]>(() => {
    if (!masterData?.lapak) return [];
    return Object.values(masterData.lapak);
  }, [masterData]);

  const paidMap = masterData?.paid || {};

  const suggestions = useMemo(() => {
    const trimmed = manualQuery.trim();
    const scored = allLapaks
      .map(item => ({
        item,
        score: scoreLapakMatch(item, trimmed),
        isPaid: Boolean(paidMap[item.id])
      }))
      .filter(entry => (trimmed ? entry.score >= 0 : true));

    scored.sort((a, b) => {
      if (trimmed && a.score !== b.score) return a.score - b.score;
      if (a.isPaid !== b.isPaid) return a.isPaid ? 1 : -1;
      return a.item.id.localeCompare(b.item.id, 'id', { numeric: true });
    });

    return scored.slice(0, 25);
  }, [allLapaks, paidMap, manualQuery]);

  // Deteksi kecocokan tepat jika pengguna sudah mengetik atau memilih ID lapak tertentu
  const exactMatchedLapak = useMemo<LapakInfo | null>(() => {
    const trimmed = manualQuery.trim();
    if (!trimmed) return null;
    const lower = trimmed.toLowerCase();
    const norm = normalizeSearchKey(trimmed);

    return (
      allLapaks.find(item => item.id.toLowerCase() === lower) ||
      allLapaks.find(item => norm.length > 0 && normalizeSearchKey(item.id) === norm) ||
      null
    );
  }, [allLapaks, manualQuery]);

  const isExactPaid = Boolean(exactMatchedLapak && paidMap[exactMatchedLapak.id]);

  // Tutup daftar saran saat mengetuk area luar input & daftar saran
  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent | TouchEvent) => {
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(event.target as Node)
      ) {
        setIsDropdownOpen(false);
        setActiveIndex(-1);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('touchstart', handleOutsideClick);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('touchstart', handleOutsideClick);
    };
  }, []);

  // Gulir item aktif ke tampilan saat navigasi tombol panah
  useEffect(() => {
    if (activeIndex >= 0 && listRef.current) {
      const el = listRef.current.children[activeIndex] as HTMLElement | undefined;
      el?.scrollIntoView({ block: 'nearest' });
    }
  }, [activeIndex]);

  const safeStopScanner = async (scanner: Html5Qrcode | null) => {
    if (!scanner) return;
    try {
      if (scanner.isScanning) {
        await scanner.stop();
      }
    } catch {
      // Ignore if scanner was already stopped or never started
    }
    try {
      scanner.clear();
    } catch {
      // Ignore clear errors
    }
  };

  const startCamera = async (mode: 'environment' | 'user') => {
    setScanError(null);
    const prevScanner = scannerRef.current;
    scannerRef.current = null;
    await safeStopScanner(prevScanner);

    if (!isMountedRef.current) return;

    try {
      const html5QrcodeScanner = new Html5Qrcode('reader');
      scannerRef.current = html5QrcodeScanner;
      await html5QrcodeScanner.start(
        { facingMode: mode },
        {
          fps: 20,
          qrbox: (viewfinderWidth, viewfinderHeight) => {
            const minEdge = Math.min(viewfinderWidth, viewfinderHeight);
            const size = Math.floor(minEdge * 0.68);
            return { width: Math.max(200, size), height: Math.max(200, size) };
          },
        },
        onScanSuccess,
        onScanFailure
      );

      if (!isMountedRef.current) {
        await safeStopScanner(html5QrcodeScanner);
      }
    } catch {
      if (isMountedRef.current) {
        setScanError('Kamera tidak tersedia atau izin ditolak. Silakan gunakan Input Manual di bawah.');
      }
    } finally {
      if (isMountedRef.current) {
        setIsSwitchingCamera(false);
      }
    }
  };

  useEffect(() => {
    isMountedRef.current = true;
    startCamera(facingMode);
    // Sinkronisasi latar otomatis untuk memastikan daftar lapak & status bayar hari ini mutakhir
    refreshMasterData();

    return () => {
      isMountedRef.current = false;
      const currentScanner = scannerRef.current;
      scannerRef.current = null;
      safeStopScanner(currentScanner);
    };
  }, []);

  const handleToggleCamera = async () => {
    if (isSwitchingCamera) return;
    setIsSwitchingCamera(true);
    const nextMode = facingMode === 'environment' ? 'user' : 'environment';
    setFacingMode(nextMode);
    await startCamera(nextMode);
  };

  const navigateToLapak = async (lapakId: string) => {
    const currentScanner = scannerRef.current;
    scannerRef.current = null;
    await safeStopScanner(currentScanner);
    if (isMountedRef.current) {
      setSelectedLapakId(lapakId);
      switchView('viewInputLapak');
    }
  };

  const onScanSuccess = async (decodedText: string) => {
    const clean = decodedText.trim().toUpperCase();
    await navigateToLapak(clean);
  };

  const onScanFailure = (_error: unknown) => {
    // Silent fail for camera frame polling
  };

  const handleSelectSuggestion = (item: LapakInfo) => {
    setManualQuery(item.id);
    setValidationError(null);
    setIsDropdownOpen(false);
    setActiveIndex(-1);
  };

  const handleClearQuery = () => {
    setManualQuery('');
    setValidationError(null);
    setActiveIndex(-1);
    inputRef.current?.focus();
    setIsDropdownOpen(true);
  };

  const handleManualSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError(null);

    if (!masterData || allLapaks.length === 0) {
      setValidationError(
        isMasterSyncing
          ? 'Daftar lapak masih dimuat dari Spreadsheet, tunggu sebentar.'
          : 'Gagal memuat data lapak. Periksa koneksi lalu tekan Coba Lagi.'
      );
      setIsDropdownOpen(true);
      return;
    }

    const trimmed = manualQuery.trim();
    if (!trimmed) {
      setValidationError('Ketik nomor lapak atau nama pedagang terlebih dahulu.');
      inputRef.current?.focus();
      setIsDropdownOpen(true);
      return;
    }

    let target: LapakInfo | null = null;

    if (isDropdownOpen && activeIndex >= 0 && suggestions[activeIndex]) {
      target = suggestions[activeIndex].item;
    } else if (exactMatchedLapak) {
      target = exactMatchedLapak;
    } else if (suggestions.length === 1) {
      target = suggestions[0].item;
    } else {
      const exactName = allLapaks.find(
        item => (item.nama || '').trim().toLowerCase() === trimmed.toLowerCase()
      );
      if (exactName) target = exactName;
    }

    if (!target) {
      setValidationError('Nomor lapak atau nama tidak ditemukan di database.');
      if (suggestions.length > 0) setIsDropdownOpen(true);
      return;
    }

    if (paidMap[target.id]) {
      setManualQuery(target.id);
      setIsDropdownOpen(false);
      setActiveIndex(-1);
      return;
    }

    await navigateToLapak(target.id);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!isDropdownOpen) {
        setIsDropdownOpen(true);
        setActiveIndex(suggestions.length > 0 ? 0 : -1);
        return;
      }
      if (suggestions.length > 0) {
        setActiveIndex(prev => (prev + 1) % suggestions.length);
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (!isDropdownOpen || suggestions.length === 0) return;
      setActiveIndex(prev => (prev <= 0 ? suggestions.length - 1 : prev - 1));
    } else if (e.key === 'Escape') {
      setIsDropdownOpen(false);
      setActiveIndex(-1);
      inputRef.current?.blur();
    }
  };

  const handleBack = async () => {
    const currentScanner = scannerRef.current;
    scannerRef.current = null;
    await safeStopScanner(currentScanner);
    switchView('viewDashboard');
  };

  return (
    <div className="fixed inset-0 bg-[#0b0f19] flex flex-col max-w-md mx-auto text-white overflow-hidden select-none z-50">
      {/* Full-Screen Camera Feed Background */}
      <div className="absolute inset-0 z-0 bg-black">
        <div id="reader" className="w-full h-full object-cover" />
        {/* Subtle dark vignette at top and bottom for contrast */}
        <div className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-black/60 to-transparent" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-64 bg-gradient-to-t from-[#0b1120] via-[#0b1120]/60 to-transparent" />
      </div>

      {/* Top Left Back Button */}
      <div className="relative z-20 pt-5 px-5 flex items-center justify-between">
        <button
          type="button"
          onClick={handleBack}
          aria-label="Kembali"
          className="w-11 h-11 rounded-full bg-slate-900/70 backdrop-blur-md text-white flex items-center justify-center shadow-lg border border-white/10 active:scale-95 transition hover:bg-slate-800/80"
        >
          <i className="fas fa-arrow-left text-base"></i>
        </button>
      </div>

      {/* Center Viewfinder Brackets & Laser Line */}
      <div className="relative z-10 flex-1 flex flex-col items-center justify-center px-8 pb-6 pointer-events-none">
        <div className="relative w-64 h-64 sm:w-72 sm:h-72 flex items-center justify-center">
          {/* Top-Left Corner Bracket */}
          <div className="absolute top-0 left-0 w-12 h-12 border-t-[4px] border-l-[4px] border-white rounded-tl-3xl shadow-[0_0_10px_rgba(0,0,0,0.35)]" />
          {/* Top-Right Corner Bracket */}
          <div className="absolute top-0 right-0 w-12 h-12 border-t-[4px] border-r-[4px] border-white rounded-tr-3xl shadow-[0_0_10px_rgba(0,0,0,0.35)]" />
          {/* Bottom-Left Corner Bracket */}
          <div className="absolute bottom-0 left-0 w-12 h-12 border-b-[4px] border-l-[4px] border-white rounded-bl-3xl shadow-[0_0_10px_rgba(0,0,0,0.35)]" />
          {/* Bottom-Right Corner Bracket */}
          <div className="absolute bottom-0 right-0 w-12 h-12 border-b-[4px] border-r-[4px] border-white rounded-br-3xl shadow-[0_0_10px_rgba(0,0,0,0.35)]" />

          {/* Glowing Cyan Scan Line */}
          {!scanError && (
            <div className="absolute inset-x-3 h-[2.5px] bg-cyan-400 shadow-[0_0_12px_#22d3ee,0_0_4px_#67e8f9] rounded-full animate-scan-laser" />
          )}

          {/* Fallback message if camera is unavailable */}
          {scanError && (
            <div className="px-5 py-4 bg-slate-900/85 backdrop-blur-md rounded-2xl border border-white/10 text-center max-w-[230px] pointer-events-auto">
              <i className="fas fa-video-slash text-amber-400 text-xl mb-2"></i>
              <p className="text-[11px] text-slate-200 leading-relaxed font-medium">
                {scanError}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Bottom Sheet Panel */}
      <div className="relative z-20 bg-[#0d1424]/95 backdrop-blur-xl rounded-t-[28px] pt-3 pb-6 px-5 border-t border-slate-800/80 shadow-[0_-10px_30px_rgba(0,0,0,0.6)]">
        {/* Top Handle Pill */}
        <div className="w-11 h-1.5 bg-slate-600/60 rounded-full mx-auto mb-5" />

        {/* Row 1: QR Info & Camera Flip Button */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-[#112240] border border-blue-500/30 flex items-center justify-center text-blue-400 shadow-inner">
              <i className="fas fa-qrcode text-xl"></i>
            </div>
            <div>
              <p className="text-xs text-slate-300 font-medium leading-tight">
                Arahkan pada
              </p>
              <h3 className="text-base font-extrabold text-white tracking-tight mt-0.5">
                Kode QR Lapak
              </h3>
            </div>
          </div>

          <button
            type="button"
            onClick={handleToggleCamera}
            disabled={isSwitchingCamera}
            className="flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl bg-[#172033] hover:bg-[#1e293b] active:scale-95 border border-slate-700/80 text-slate-100 text-xs font-bold tracking-wider uppercase transition disabled:opacity-50"
          >
            <i className={`fas fa-sync-alt text-sm ${isSwitchingCamera ? 'animate-spin' : ''}`}></i>
            <span>KAMERA</span>
          </button>
        </div>

        {/* Row 2: Manual Lapak Smart Search (Suggestions only appear on focus) */}
        <div ref={searchContainerRef} className="relative mt-4 pt-3.5 border-t border-slate-800/80">
          {/* Drop-Up Suggestion List: Hidden by default, shown only when input is focused */}
          {isDropdownOpen && (
            <div
              role="listbox"
              aria-label="Saran nomor lapak"
              className="absolute left-0 right-0 bottom-full mb-2 bg-[#11192c]/95 backdrop-blur-xl border border-slate-700/80 rounded-2xl shadow-[0_-12px_32px_rgba(0,0,0,0.65)] overflow-hidden transition-all duration-150"
            >
              <div className="px-3.5 py-2 border-b border-slate-800/90 flex items-center justify-between text-[11px] text-slate-400">
                <span>
                  {allLapaks.length === 0 && isMasterSyncing
                    ? 'Memuat data lapak...'
                    : manualQuery.trim()
                    ? 'Saran lapak mirip'
                    : 'Pilih nomor lapak'}
                </span>
                <span className="tabular-nums text-slate-500 flex items-center gap-1.5">
                  {isMasterSyncing ? (
                    <>
                      <i className="fas fa-sync-alt fa-spin text-[10px] text-blue-400" aria-hidden="true"></i>
                      <span className="text-blue-300">Menyinkronkan...</span>
                    </>
                  ) : (
                    <span>{suggestions.length} ditemukan</span>
                  )}
                </span>
              </div>

              {allLapaks.length === 0 && isMasterSyncing ? (
                <div className="px-4 py-5 text-center text-xs text-slate-300 flex items-center justify-center gap-2">
                  <i className="fas fa-circle-notch fa-spin text-blue-400" aria-hidden="true"></i>
                  <span>Memuat daftar lapak dari Spreadsheet...</span>
                </div>
              ) : allLapaks.length === 0 && masterSyncError ? (
                <div className="px-4 py-4 text-center space-y-2.5">
                  <p className="text-xs text-rose-300 leading-relaxed">
                    <i className="fas fa-wifi text-rose-400 mr-1.5" aria-hidden="true"></i>
                    Gagal memuat data lapak. Periksa koneksi lalu coba lagi.
                  </p>
                  <button
                    type="button"
                    onMouseDown={e => e.preventDefault()}
                    onClick={() => refreshMasterData()}
                    className="min-h-[44px] px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 active:scale-95 text-white text-xs font-bold transition"
                  >
                    Coba Lagi
                  </button>
                </div>
              ) : suggestions.length > 0 ? (
                <ul
                  ref={listRef}
                  className="max-h-[192px] overflow-y-auto divide-y divide-slate-800/70 overscroll-contain"
                >
                  {suggestions.map(({ item, isPaid }, idx) => {
                    const isActive = idx === activeIndex;
                    return (
                      <li key={item.id}>
                        <button
                          type="button"
                          role="option"
                          aria-selected={isActive}
                          onMouseDown={e => e.preventDefault()}
                          onClick={() => handleSelectSuggestion(item)}
                          className={`w-full min-h-[48px] px-3.5 py-2.5 flex items-center justify-between gap-2 text-left transition-colors ${
                            isActive
                              ? 'bg-blue-600/25 text-white'
                              : 'hover:bg-slate-800/80 active:bg-slate-800 text-slate-100'
                          }`}
                        >
                          <div className="min-w-0 flex items-center gap-1.5 text-sm">
                            <span className="font-bold tabular-nums tracking-tight text-white shrink-0">
                              {item.id}
                            </span>
                            <span className="text-slate-500" aria-hidden="true">·</span>
                            <span className="truncate text-slate-200 font-medium">
                              {item.nama || 'Kosong'}
                            </span>
                          </div>
                          <span
                            className={`shrink-0 flex items-center gap-1 text-[11px] font-semibold whitespace-nowrap ${
                              isPaid ? 'text-amber-300' : 'text-emerald-400'
                            }`}
                          >
                            <i
                              className={`fas ${
                                isPaid ? 'fa-check-circle' : 'fa-circle-notch'
                              } text-[10px]`}
                              aria-hidden="true"
                            ></i>
                            <span>{isPaid ? 'Sudah Bayar' : 'Belum Bayar'}</span>
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <div className="px-4 py-4 text-center text-xs text-slate-400">
                  <i className="fas fa-search-minus text-slate-500 mr-1.5" aria-hidden="true"></i>
                  Lapak tidak ditemukan di database
                </div>
              )}
            </div>
          )}

          <p className="text-[11px] text-slate-400 font-medium mb-2">
            Atau ketik nomor lapak / nama pedagang:
          </p>

          <form onSubmit={handleManualSubmit} className="flex gap-2">
            <div className="relative flex-1">
              <span className="pointer-events-none absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400">
                <i className="fas fa-search text-xs" aria-hidden="true"></i>
              </span>
              <input
                ref={inputRef}
                type="text"
                value={manualQuery}
                onFocus={() => {
                  setIsDropdownOpen(true);
                  setActiveIndex(-1);
                }}
                onChange={e => {
                  setManualQuery(e.target.value);
                  setValidationError(null);
                  setActiveIndex(-1);
                  if (!isDropdownOpen) setIsDropdownOpen(true);
                }}
                onKeyDown={handleKeyDown}
                autoComplete="off"
                autoCorrect="off"
                spellCheck={false}
                aria-autocomplete="list"
                aria-expanded={isDropdownOpen}
                className={`w-full min-h-[44px] bg-[#161f33] text-white placeholder-slate-400 border rounded-xl pl-8 ${
                  manualQuery ? 'pr-9' : 'pr-3.5'
                } py-2.5 text-sm font-semibold outline-none transition ${
                  validationError
                    ? 'border-rose-500/80 focus:border-rose-400'
                    : isExactPaid
                    ? 'border-amber-500/70 focus:border-amber-400'
                    : 'border-slate-700/80 focus:border-blue-500'
                }`}
                placeholder="Ketik nomor / nama..."
              />
              {manualQuery && (
                <button
                  type="button"
                  onClick={handleClearQuery}
                  aria-label="Hapus pencarian"
                  className="absolute inset-y-0 right-0 w-9 flex items-center justify-center text-slate-400 hover:text-white active:scale-95 transition"
                >
                  <i className="fas fa-times text-xs"></i>
                </button>
              )}
            </div>

            <button
              type="submit"
              disabled={isExactPaid}
              className={`min-h-[44px] px-5 py-2.5 rounded-xl text-xs font-extrabold uppercase tracking-wide transition whitespace-nowrap shrink-0 ${
                isExactPaid
                  ? 'bg-slate-800 text-slate-500 border border-slate-700 cursor-not-allowed'
                  : 'bg-blue-600 hover:bg-blue-500 active:scale-95 text-white shadow-lg shadow-blue-600/30'
              }`}
            >
              Proses
            </button>
          </form>

          {/* Inline Validation Error */}
          {validationError && (
            <p
              role="alert"
              className="mt-2 text-[11px] font-medium text-rose-400 flex items-center gap-1.5"
            >
              <i className="fas fa-exclamation-triangle text-[10px] shrink-0" aria-hidden="true"></i>
              <span>{validationError}</span>
            </p>
          )}

          {/* Inline Status Info When Selected Lapak Exists */}
          {!validationError && exactMatchedLapak && (
            <div className="mt-2 flex items-center justify-between gap-2 text-[11px]">
              {isExactPaid ? (
                <>
                  <span className="text-amber-300 font-medium truncate">
                    <i className="fas fa-check-circle mr-1" aria-hidden="true"></i>
                    <strong className="tabular-nums">{exactMatchedLapak.id}</strong> ({exactMatchedLapak.nama}) sudah bayar hari ini
                  </span>
                  <button
                    type="button"
                    onClick={() => navigateToLapak(exactMatchedLapak.id)}
                    className="text-blue-400 hover:text-blue-300 underline underline-offset-2 font-semibold whitespace-nowrap shrink-0"
                  >
                    Lihat detail
                  </button>
                </>
              ) : (
                <span className="text-emerald-400 font-medium truncate">
                  <i className="fas fa-circle-notch mr-1 text-[10px]" aria-hidden="true"></i>
                  <strong className="tabular-nums">{exactMatchedLapak.id}</strong> · {exactMatchedLapak.nama} — Belum Bayar
                </span>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
