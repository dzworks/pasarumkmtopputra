import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import * as api from '../../services/api';

export const SettingsModal: React.FC = () => {
  const { isSettingsModalOpen, setIsSettingsModalOpen, showSuccess, loadInitialAppData } = useApp();
  const [url, setUrl] = useState<string>(() => api.getGasApiUrl());

  if (!isSettingsModalOpen) return null;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    api.setGasApiUrl(url);
    setIsSettingsModalOpen(false);
    showSuccess("Konfigurasi API Berhasil Disimpan!");
    await loadInitialAppData();
  };

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center px-4 z-50">
      <div className="bg-white w-full max-w-sm rounded-2xl shadow-2xl overflow-hidden">
        <div className="bg-gray-800 p-4 flex justify-between items-center text-white">
          <h3 className="font-bold text-sm flex items-center gap-2">
            <i className="fas fa-cog"></i> Pengaturan Backend API
          </h3>
          <button
            onClick={() => setIsSettingsModalOpen(false)}
            className="text-gray-400 hover:text-white"
          >
            <i className="fas fa-times"></i>
          </button>
        </div>

        <form onSubmit={handleSave} className="p-5 space-y-4">
          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1">
              Google Apps Script Web App URL
            </label>
            <input
              type="url"
              value={url}
              onChange={e => setUrl(e.target.value)}
              placeholder="https://script.google.com/macros/s/.../exec"
              className="w-full border border-gray-300 rounded-xl p-3 text-xs focus:ring-2 focus:ring-blue-500 outline-none font-mono"
            />
            <p className="text-[11px] text-gray-500 mt-2 leading-relaxed">
              Jika dikosongkan, aplikasi akan menggunakan mode database lokal offline.
            </p>
          </div>

          <div className="flex gap-2 pt-2">
            <button
              type="button"
              onClick={() => setIsSettingsModalOpen(false)}
              className="flex-1 bg-gray-200 text-gray-700 py-2.5 rounded-xl font-bold text-xs"
            >
              Batal
            </button>
            <button
              type="submit"
              className="flex-1 bg-blue-600 hover:bg-blue-700 text-white py-2.5 rounded-xl font-bold text-xs shadow-md transition active:scale-95"
            >
              Simpan
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
