import React from 'react';
import { useApp, LoadingMode } from '../../context/AppContext';

interface StepItem {
  label: string;
  threshold: number;
}

interface ModeConfig {
  title: string;
  badge: string;
  footerText: string;
  topBarGradient: string;
  progressGradient: string;
  ringBorderColor: string;
  ringSpinColor: string;
  iconBgClass: string;
  badgeClass: string;
  activeStepBg: string;
  activeStepBorder: string;
  activeStepText: string;
  activeDotColor: string;
  getIcon: (progress: number) => string;
  steps: StepItem[];
}

const MODE_CONFIGS: Record<LoadingMode, ModeConfig> = {
  LOGIN: {
    title: 'Memverifikasi Akun',
    badge: 'Autentikasi Petugas',
    footerText: 'Memeriksa Data Akses Sheet Petugas',
    topBarGradient: 'from-blue-600 via-sky-500 to-indigo-500',
    progressGradient: 'from-blue-600 via-sky-500 to-indigo-500',
    ringBorderColor: 'border-blue-100',
    ringSpinColor: 'border-t-blue-600 border-r-sky-500',
    iconBgClass: 'bg-gradient-to-br from-blue-600 to-sky-600 shadow-blue-500/30',
    badgeClass: 'bg-blue-50 text-blue-700 border-blue-200/80',
    activeStepBg: 'bg-blue-50/90',
    activeStepBorder: 'border-blue-200/90',
    activeStepText: 'text-blue-900 font-bold',
    activeDotColor: 'bg-blue-600',
    getIcon: (p) => (p < 70 ? 'fa-user-check' : 'fa-shield-halved'),
    steps: [
      { label: 'Menghubungi layanan login GAS', threshold: 20 },
      { label: 'Memeriksa nama petugas & password', threshold: 58 },
      { label: 'Menyiapkan sesi & hak akses', threshold: 88 },
    ],
  },
  INITIAL: {
    title: 'Menyiapkan PasarKaget',
    badge: 'Inisialisasi Sistem',
    footerText: 'Terhubung Aman ke Google Spreadsheet',
    topBarGradient: 'from-blue-600 via-indigo-500 to-cyan-400',
    progressGradient: 'from-blue-600 via-indigo-500 to-cyan-400',
    ringBorderColor: 'border-blue-100',
    ringSpinColor: 'border-t-blue-600 border-r-indigo-500',
    iconBgClass: 'bg-gradient-to-br from-blue-600 to-indigo-600 shadow-blue-500/30',
    badgeClass: 'bg-blue-50 text-blue-700 border-blue-200/80',
    activeStepBg: 'bg-blue-50/90',
    activeStepBorder: 'border-blue-200/90',
    activeStepText: 'text-blue-900 font-bold',
    activeDotColor: 'bg-blue-600',
    getIcon: (p) => {
      if (p < 35) return 'fa-calendar-check';
      if (p < 65) return 'fa-chart-pie';
      if (p < 85) return 'fa-store';
      if (p < 100) return 'fa-layer-group';
      return 'fa-check';
    },
    steps: [
      { label: 'Verifikasi jadwal & akses pasar', threshold: 25 },
      { label: 'Sinkronisasi statistik & saldo hari ini', threshold: 50 },
      { label: 'Memuat lapak & 5 hari pasar terakhir', threshold: 75 },
      { label: 'Menyiapkan kategori transaksi', threshold: 90 },
    ],
  },
  REKAP: {
    title: 'Rekonsiliasi Tutup Buku',
    badge: 'Audit Rekapitulasi',
    footerText: 'Mencocokkan Retribusi & RekapHarian',
    topBarGradient: 'from-purple-600 via-fuchsia-500 to-indigo-500',
    progressGradient: 'from-purple-600 via-fuchsia-500 to-indigo-500',
    ringBorderColor: 'border-purple-100',
    ringSpinColor: 'border-t-purple-600 border-r-indigo-500',
    iconBgClass: 'bg-gradient-to-br from-purple-600 to-indigo-700 shadow-purple-500/30',
    badgeClass: 'bg-purple-50 text-purple-700 border-purple-200/80',
    activeStepBg: 'bg-purple-50/90',
    activeStepBorder: 'border-purple-200/90',
    activeStepText: 'text-purple-900 font-bold',
    activeDotColor: 'bg-purple-600',
    getIcon: (p) => {
      if (p < 45) return 'fa-receipt';
      if (p < 80) return 'fa-scale-balanced';
      return 'fa-file-invoice-dollar';
    },
    steps: [
      { label: 'Memindai tanggal terakhir sheet Retribusi', threshold: 20 },
      { label: 'Mencocokkan riwayat sheet RekapHarian', threshold: 58 },
      { label: 'Menghitung Laba Bersih & status kunci', threshold: 88 },
    ],
  },
  LOCK_REKAP: {
    title: 'Mengunci Buku Harian',
    badge: 'Kunci & Arsip Data',
    footerText: 'Menyimpan Permanen ke RekapHarian',
    topBarGradient: 'from-emerald-600 via-teal-500 to-cyan-500',
    progressGradient: 'from-emerald-600 via-teal-500 to-cyan-500',
    ringBorderColor: 'border-emerald-100',
    ringSpinColor: 'border-t-emerald-600 border-r-teal-500',
    iconBgClass: 'bg-gradient-to-br from-emerald-600 to-teal-700 shadow-emerald-500/30',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200/80',
    activeStepBg: 'bg-emerald-50/90',
    activeStepBorder: 'border-emerald-200/90',
    activeStepText: 'text-emerald-900 font-bold',
    activeDotColor: 'bg-emerald-600',
    getIcon: (p) => {
      if (p < 45) return 'fa-clipboard-check';
      if (p < 80) return 'fa-cloud-arrow-up';
      return 'fa-lock';
    },
    steps: [
      { label: 'Memvalidasi kelengkapan antrean transaksi', threshold: 20 },
      { label: 'Menyimpan 6 kolom ke sheet RekapHarian', threshold: 58 },
      { label: 'Mencatat setoran harian & mengunci arsip', threshold: 88 },
    ],
  },
  ADMIN_LOG: {
    title: 'Memuat Log Audit Admin',
    badge: 'Otoritas Admin',
    footerText: 'Menarik Riwayat Transaksi Spreadsheet',
    topBarGradient: 'from-slate-800 via-amber-500 to-slate-700',
    progressGradient: 'from-slate-800 via-slate-700 to-amber-500',
    ringBorderColor: 'border-slate-200',
    ringSpinColor: 'border-t-slate-800 border-r-amber-500',
    iconBgClass: 'bg-gradient-to-br from-slate-800 to-slate-900 shadow-slate-500/30',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-300/80',
    activeStepBg: 'bg-slate-100/90',
    activeStepBorder: 'border-slate-300/90',
    activeStepText: 'text-slate-900 font-bold',
    activeDotColor: 'bg-amber-500',
    getIcon: (p) => {
      if (p < 45) return 'fa-user-shield';
      if (p < 80) return 'fa-database';
      return 'fa-clock-rotate-left';
    },
    steps: [
      { label: 'Memverifikasi otorisasi & filter tanggal', threshold: 20 },
      { label: 'Menarik log Retribusi, TransMasuk & TransKeluar', threshold: 58 },
      { label: 'Menyusun kronologi transaksi harian', threshold: 88 },
    ],
  },
  ABSENSI: {
    title: 'Memuat Rekap Kehadiran',
    badge: 'Riwayat Penuh',
    footerText: 'Mengambil Seluruh Data Retribusi Pasar',
    topBarGradient: 'from-amber-500 via-orange-500 to-yellow-500',
    progressGradient: 'from-amber-500 via-orange-500 to-yellow-500',
    ringBorderColor: 'border-amber-100',
    ringSpinColor: 'border-t-amber-500 border-r-orange-500',
    iconBgClass: 'bg-gradient-to-br from-amber-500 to-orange-600 shadow-amber-500/30',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200/80',
    activeStepBg: 'bg-amber-50/90',
    activeStepBorder: 'border-amber-200/90',
    activeStepText: 'text-amber-900 font-bold',
    activeDotColor: 'bg-amber-500',
    getIcon: (p) => {
      if (p < 45) return 'fa-database';
      if (p < 80) return 'fa-calendar-days';
      return 'fa-clipboard-user';
    },
    steps: [
      { label: 'Menarik seluruh riwayat Retribusi & lapak', threshold: 20 },
      { label: 'Menghitung persentase kehadiran sejak gabung', threshold: 58 },
      { label: 'Mendeteksi daftar belum bayar & teguran', threshold: 88 },
    ],
  },
  GENERAL: {
    title: 'Memproses Data',
    badge: 'Sinkronisasi Cloud',
    footerText: 'Terhubung Aman ke Google Spreadsheet',
    topBarGradient: 'from-blue-600 via-indigo-500 to-cyan-400',
    progressGradient: 'from-blue-600 via-indigo-500 to-cyan-400',
    ringBorderColor: 'border-blue-100',
    ringSpinColor: 'border-t-blue-600 border-r-indigo-500',
    iconBgClass: 'bg-gradient-to-br from-blue-600 to-indigo-600 shadow-blue-500/30',
    badgeClass: 'bg-blue-50 text-blue-700 border-blue-200/80',
    activeStepBg: 'bg-blue-50/90',
    activeStepBorder: 'border-blue-200/90',
    activeStepText: 'text-blue-900 font-bold',
    activeDotColor: 'bg-blue-600',
    getIcon: () => 'fa-sync-alt',
    steps: [
      { label: 'Menghubungkan ke server Google Sheets', threshold: 20 },
      { label: 'Memproses & memvalidasi transaksi', threshold: 58 },
      { label: 'Memperbarui tampilan aplikasi', threshold: 88 },
    ],
  },
};

export const LoadingModal: React.FC = () => {
  const { isLoading, loadingMode, loadingStatusText, loadingProgress } = useApp();

  if (!isLoading) return null;

  const config = MODE_CONFIGS[loadingMode] || MODE_CONFIGS.GENERAL;
  const safeProgress = Math.min(100, Math.max(8, loadingProgress || 15));
  const currentIcon = config.getIcon(safeProgress);

  // Determine which step index is currently active
  let activeStepIndex = 0;
  for (let i = 0; i < config.steps.length; i++) {
    if (safeProgress >= config.steps[i].threshold) {
      activeStepIndex = i;
    }
  }

  return (
    <div className="fixed inset-0 bg-slate-950/65 backdrop-blur-md flex items-center justify-center z-50 px-5">
      <div className="relative bg-white/95 backdrop-blur-xl pt-7 pb-6 px-6 rounded-3xl shadow-[0_25px_60px_-15px_rgba(0,0,0,0.45)] w-full max-w-xs text-center border border-white/80 overflow-hidden transition-all duration-300">
        {/* Top contextual gradient bar */}
        <div
          className={`absolute top-0 inset-x-0 h-1.5 bg-gradient-to-r ${config.topBarGradient}`}
        />

        {/* Context Badge */}
        <div className="mb-3 flex justify-center">
          <span
            className={`inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider px-3 py-1 rounded-full border ${config.badgeClass}`}
          >
            <span className={`w-1.5 h-1.5 rounded-full animate-ping ${config.activeDotColor}`} />
            {config.badge}
          </span>
        </div>

        {/* Animated Orbital Ring + Center Contextual Icon */}
        <div className="relative w-16 h-16 mx-auto mb-3.5 flex items-center justify-center">
          <div
            className={`absolute inset-0 rounded-full border-[3px] ${config.ringBorderColor}`}
          />
          <div
            className={`absolute inset-0 rounded-full border-[3px] border-transparent ${config.ringSpinColor} animate-spin`}
          />
          <div
            className={`w-12 h-12 rounded-2xl ${config.iconBgClass} text-white flex items-center justify-center shadow-lg transition-transform duration-300`}
          >
            <i className={`fas ${currentIcon} text-lg`} />
          </div>
        </div>

        {/* Title & Live Status Subtitle */}
        <h3 className="font-extrabold text-base text-slate-800 tracking-tight">
          {config.title}
        </h3>
        <p className="text-[11px] font-medium text-slate-500 mt-1 min-h-[16px] px-1 truncate">
          {loadingStatusText}
        </p>

        {/* Progress Bar + Percentage Header */}
        <div className="mt-4 mb-4">
          <div className="flex justify-between items-center text-[10px] font-extrabold mb-1.5 px-0.5">
            <span className="text-slate-400 uppercase tracking-wider">Progres</span>
            <span className="text-slate-700 font-black">{safeProgress}%</span>
          </div>
          <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden p-0.5 border border-slate-200/80 shadow-inner">
            <div
              className={`bg-gradient-to-r ${config.progressGradient} h-full rounded-full transition-all duration-300 ease-out`}
              style={{ width: `${safeProgress}%` }}
            />
          </div>
        </div>

        {/* Live Step-by-Step Checklist */}
        <div className="bg-slate-50/90 rounded-2xl p-2.5 border border-slate-100 text-left space-y-1.5">
          {config.steps.map((step, idx) => {
            const isCompleted = idx < activeStepIndex || safeProgress >= 100;
            const isCurrent = idx === activeStepIndex && safeProgress < 100;

            return (
              <div
                key={idx}
                className={`flex items-center gap-2.5 px-2.5 py-1.5 rounded-xl text-[11px] transition-all duration-200 ${
                  isCurrent
                    ? `${config.activeStepBg} border ${config.activeStepBorder} ${config.activeStepText} shadow-2xs`
                    : isCompleted
                    ? 'text-slate-600 font-semibold'
                    : 'text-slate-400 font-medium opacity-75'
                }`}
              >
                {isCompleted ? (
                  <span className="w-4 h-4 rounded-full bg-emerald-500 text-white flex items-center justify-center flex-shrink-0 shadow-2xs">
                    <i className="fas fa-check text-[9px]" />
                  </span>
                ) : isCurrent ? (
                  <span className="w-4 h-4 rounded-full bg-white border-2 border-current flex items-center justify-center flex-shrink-0">
                    <span className={`w-1.5 h-1.5 rounded-full animate-pulse ${config.activeDotColor}`} />
                  </span>
                ) : (
                  <span className="w-4 h-4 rounded-full border border-slate-300 bg-white flex-shrink-0" />
                )}
                <span className="truncate leading-tight">{step.label}</span>
              </div>
            );
          })}
        </div>

        {/* Security / Sync Footer */}
        <div className="mt-3.5 pt-2.5 border-t border-slate-100 flex items-center justify-center gap-1.5 text-[10px] text-slate-400 font-semibold">
          <i className="fas fa-shield-halved text-emerald-500 text-[10px]" />
          <span>{config.footerText}</span>
        </div>
      </div>
    </div>
  );
};
