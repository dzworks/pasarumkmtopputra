import React, { useState } from 'react';
import { useApp } from '../context/AppContext';

export const BottomNavigation: React.FC = () => {
  const {
    currentUser,
    activeView,
    switchView,
    setIsStatsModalOpen,
    setIsSettingsModalOpen
  } = useApp();

  const [isMenuOpen, setIsMenuOpen] = useState(false);

  // Hide bottom bar on login view or scan camera view
  if (!currentUser || activeView === 'viewLogin' || activeView === 'viewScan') {
    return null;
  }

  const handleOpenMenuLainnya = () => {
    setIsMenuOpen(true);
  };

  const handleCloseMenu = () => {
    setIsMenuOpen(false);
  };

  const navigateAndClose = (targetView: Parameters<typeof switchView>[0]) => {
    setIsMenuOpen(false);
    switchView(targetView);
  };

  return (
    <>
      {/* Solid Frozen Bottom Panel */}
      <div className="fixed bottom-0 left-0 right-0 w-full max-w-md mx-auto z-40 bg-white border-t border-gray-200/90 shadow-2xl p-2 px-3 flex justify-between items-center transition-all">
        {/* 1. Paling Kiri: Menu Lainnya */}
        <button
          onClick={handleOpenMenuLainnya}
          className="flex flex-col items-center justify-center py-1 px-1.5 transition active:scale-95 group"
        >
          <div className="w-9 h-9 rounded-full bg-gray-100 text-gray-700 flex items-center justify-center mb-0.5 group-hover:bg-gray-200 transition">
            <i className="fas fa-bars text-sm"></i>
          </div>
          <span className="text-[10px] font-bold text-gray-600 tracking-tight">Lainnya</span>
        </button>

        {/* 2. Kiri-Tengah: Tutup Buku */}
        <button
          onClick={() => switchView('viewRekap')}
          className="flex flex-col items-center justify-center py-1 px-1.5 transition active:scale-95 group"
        >
          <div className={`w-9 h-9 rounded-full flex items-center justify-center mb-0.5 transition ${
            activeView === 'viewRekap' ? 'bg-purple-600 text-white' : 'bg-purple-100 text-purple-600 group-hover:bg-purple-200'
          }`}>
            <i className="fas fa-file-invoice text-sm"></i>
          </div>
          <span className={`text-[10px] tracking-tight ${activeView === 'viewRekap' ? 'font-black text-purple-700' : 'font-bold text-gray-600'}`}>
            Tutup Buku
          </span>
        </button>

        {/* 3. Tengah (Prominent FAB Circle): Scan Lapak */}
        <button
          onClick={() => switchView('viewScan')}
          className="relative -translate-y-4 flex flex-col items-center justify-center group focus:outline-none"
        >
          <div className="w-14 h-14 bg-blue-600 hover:bg-blue-700 text-white rounded-full flex items-center justify-center shadow-xl shadow-blue-300 border-4 border-white transition transform group-active:scale-95">
            <i className="fas fa-qrcode text-2xl"></i>
          </div>
          <span className="text-[10px] font-black text-blue-700 mt-0.5 bg-white px-2 py-0.5 rounded-full shadow-xs">
            SCAN
          </span>
        </button>

        {/* 4. Kanan-Tengah: Retribusi Manual / Parkir */}
        <button
          onClick={() => switchView('viewInputUmum')}
          className="flex flex-col items-center justify-center py-1 px-1.5 transition active:scale-95 group"
        >
          <div className={`w-9 h-9 rounded-full flex items-center justify-center mb-0.5 transition ${
            activeView === 'viewInputUmum' ? 'bg-emerald-600 text-white' : 'bg-emerald-100 text-emerald-600 group-hover:bg-emerald-200'
          }`}>
            <i className="fas fa-hand-holding-dollar text-sm"></i>
          </div>
          <span className={`text-[10px] tracking-tight ${activeView === 'viewInputUmum' ? 'font-black text-emerald-700' : 'font-bold text-gray-600'}`}>
            Retribusi
          </span>
        </button>

        {/* 5. Paling Kanan: Operasional */}
        <button
          onClick={() => switchView('viewInputOp')}
          className="flex flex-col items-center justify-center py-1 px-1.5 transition active:scale-95 group"
        >
          <div className={`w-9 h-9 rounded-full flex items-center justify-center mb-0.5 transition ${
            activeView === 'viewInputOp' ? 'bg-rose-600 text-white' : 'bg-rose-100 text-rose-600 group-hover:bg-rose-200'
          }`}>
            <i className="fas fa-shopping-cart text-sm"></i>
          </div>
          <span className={`text-[10px] tracking-tight ${activeView === 'viewInputOp' ? 'font-black text-rose-700' : 'font-bold text-gray-600'}`}>
            Operasional
          </span>
        </button>
      </div>

      {/* Bottom Sheet Modal for Menu Lainnya */}
      {isMenuOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex flex-col justify-end animate-fade-in max-w-md mx-auto">
          {/* Backdrop Click */}
          <div className="flex-1" onClick={handleCloseMenu}></div>

          {/* Drawer Content */}
          <div className="bg-white rounded-t-3xl p-6 shadow-2xl border-t border-gray-100 animate-slide-up space-y-4">
            <div className="w-12 h-1.5 bg-gray-300 rounded-full mx-auto mb-1"></div>

            <div className="flex justify-between items-center pb-2 border-b border-gray-100">
              <h3 className="font-extrabold text-base text-gray-800 flex items-center gap-2">
                <i className="fas fa-th-large text-blue-600"></i>
                Menu Lainnya
              </h3>
              <button
                onClick={handleCloseMenu}
                className="w-8 h-8 rounded-full bg-gray-100 text-gray-500 hover:bg-gray-200 flex items-center justify-center transition"
              >
                <i className="fas fa-times text-sm"></i>
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-1">
              {/* Rekap Absensi */}
              <button
                onClick={() => navigateAndClose('viewAbsensi')}
                className="bg-amber-50 hover:bg-amber-100/80 p-3.5 rounded-2xl border border-amber-200/80 flex flex-col items-center justify-center text-amber-900 transition active:scale-95"
              >
                <div className="w-10 h-10 rounded-xl bg-amber-500 text-white flex items-center justify-center mb-2 shadow-xs">
                  <i className="fas fa-clipboard-list text-lg"></i>
                </div>
                <span className="font-bold text-xs text-center">Rekap Absensi</span>
              </button>

              {/* Manajemen Lapak */}
              <button
                onClick={() => navigateAndClose('viewManajemenLapak')}
                className="bg-indigo-50 hover:bg-indigo-100/80 p-3.5 rounded-2xl border border-indigo-200/80 flex flex-col items-center justify-center text-indigo-900 transition active:scale-95"
              >
                <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center mb-2 shadow-xs">
                  <i className="fas fa-store text-lg"></i>
                </div>
                <span className="font-bold text-xs text-center">Manajemen Lapak</span>
              </button>

              {/* Statistik Pedagang (Dipindahkan dari header) */}
              <button
                onClick={() => {
                  handleCloseMenu();
                  setIsStatsModalOpen(true);
                }}
                className="bg-blue-50 hover:bg-blue-100/80 p-3.5 rounded-2xl border border-blue-200/80 flex flex-col items-center justify-center text-blue-900 transition active:scale-95"
              >
                <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center mb-2 shadow-xs">
                  <i className="fas fa-chart-pie text-lg"></i>
                </div>
                <span className="font-bold text-xs text-center">Statistik Pedagang</span>
              </button>

              {/* Daftar Tunggu */}
              <button
                onClick={() => navigateAndClose('viewDaftarTunggu')}
                className="bg-yellow-50 hover:bg-yellow-100/80 p-3.5 rounded-2xl border border-yellow-200/80 flex flex-col items-center justify-center text-yellow-900 transition active:scale-95"
              >
                <div className="w-10 h-10 rounded-xl bg-yellow-500 text-white flex items-center justify-center mb-2 shadow-xs">
                  <i className="fas fa-user-clock text-lg"></i>
                </div>
                <span className="font-bold text-xs text-center">Daftar Tunggu</span>
              </button>

              {/* Pedagang Non Aktif */}
              <button
                onClick={() => navigateAndClose('viewNonAktif')}
                className="bg-gray-50 hover:bg-gray-100 p-3.5 rounded-2xl border border-gray-200 flex flex-col items-center justify-center text-gray-800 transition active:scale-95"
              >
                <div className="w-10 h-10 rounded-xl bg-gray-600 text-white flex items-center justify-center mb-2 shadow-xs">
                  <i className="fas fa-user-slash text-lg"></i>
                </div>
                <span className="font-bold text-xs text-center">Pedagang Non Aktif</span>
              </button>

              {/* Log Transaksi Admin (Hanya untuk Admin) */}
              {currentUser?.isAdmin && (
                <button
                  onClick={() => navigateAndClose('viewAdminPanel')}
                  className="bg-purple-50 hover:bg-purple-100/80 p-3.5 rounded-2xl border border-purple-200/80 flex flex-col items-center justify-center text-purple-900 transition active:scale-95"
                >
                  <div className="w-10 h-10 rounded-xl bg-gray-800 text-white flex items-center justify-center mb-2 shadow-xs">
                    <i className="fas fa-cog text-lg"></i>
                  </div>
                  <span className="font-bold text-xs text-center">Log Transaksi Admin</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
