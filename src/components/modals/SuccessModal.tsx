import React from 'react';
import { useApp } from '../../context/AppContext';

export const SuccessModal: React.FC = () => {
  const { successMessage } = useApp();

  if (!successMessage) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 px-4 animate-fade-in">
      <div className="bg-white p-6 rounded-2xl shadow-2xl text-center max-w-sm w-full transform transition-all scale-100">
        <div className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <i className="fas fa-check text-emerald-600 text-3xl"></i>
        </div>
        <h3 className="text-xl font-bold text-gray-800 mb-2">Berhasil!</h3>
        <p className="text-gray-600 text-sm mb-4">{successMessage}</p>
      </div>
    </div>
  );
};

export const LogoutModal: React.FC = () => {
  const { isLogoutModalOpen, setIsLogoutModalOpen, setCurrentUser, switchView } = useApp();

  if (!isLogoutModalOpen) return null;

  const handleConfirm = () => {
    setCurrentUser(null);
    setIsLogoutModalOpen(false);
    switchView('viewLogin');
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 px-4">
      <div className="bg-white p-6 rounded-2xl shadow-2xl text-center max-w-sm w-full">
        <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <i className="fas fa-sign-out-alt text-red-600 text-3xl"></i>
        </div>
        <h3 className="text-xl font-bold text-gray-800 mb-2">Konfirmasi Keluar</h3>
        <p className="text-gray-600 text-sm mb-6">Apakah Anda yakin ingin keluar dari aplikasi?</p>
        <div className="flex gap-3">
          <button
            onClick={() => setIsLogoutModalOpen(false)}
            className="flex-1 bg-gray-200 text-gray-700 py-3 rounded-xl font-bold hover:bg-gray-300 transition active:scale-95"
          >
            Batal
          </button>
          <button
            onClick={handleConfirm}
            className="flex-1 bg-red-600 text-white py-3 rounded-xl font-bold hover:bg-red-700 shadow-lg transition active:scale-95"
          >
            Ya, Keluar
          </button>
        </div>
      </div>
    </div>
  );
};

export const ClosedMarketModal: React.FC = () => {
  const { isClosedModalOpen, closedMessage, setCurrentUser, switchView, setIsClosedModalOpen } = useApp();

  if (!isClosedModalOpen) return null;

  const handleExit = () => {
    setCurrentUser(null);
    setIsClosedModalOpen(false);
    switchView('viewLogin');
  };

  return (
    <div className="fixed inset-0 bg-gray-900 z-50 flex items-center justify-center px-4">
      <div className="bg-white p-8 rounded-2xl shadow-2xl text-center max-w-sm w-full">
        <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-6">
          <i className="fas fa-store-slash text-gray-500 text-4xl"></i>
        </div>
        <h2 className="text-2xl font-bold text-gray-800 mb-2">Pasar Tutup</h2>
        <p className="text-gray-500 text-sm mb-6">
          {closedMessage || 'Hari ini tidak ada jadwal operasional. Hubungi admin jika ini kesalahan.'}
        </p>
        <button
          onClick={handleExit}
          className="w-full bg-gray-800 text-white py-3 rounded-xl font-bold hover:bg-gray-900 shadow-lg"
        >
          Keluar Aplikasi
        </button>
      </div>
    </div>
  );
};
