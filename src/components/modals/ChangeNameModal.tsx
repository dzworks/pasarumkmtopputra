import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import * as api from '../../services/api';

export const ChangeNameModal: React.FC = () => {
  const {
    isChangeNameModalOpen,
    setIsChangeNameModalOpen,
    selectedChangeNameData,
    refreshMasterData,
    showSuccess,
    setIsLoading
  } = useApp();

  const [newName, setNewName] = useState('');

  if (!isChangeNameModalOpen || !selectedChangeNameData) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return alert("Nama baru tidak boleh kosong!");

    setIsChangeNameModalOpen(false);
    setIsLoading(true);

    try {
      await api.updateTenantName(selectedChangeNameData.id, newName.trim());
      await refreshMasterData();
      setIsLoading(false);
      showSuccess("Nama Penyewa Berhasil Diganti!");
      setNewName('');
    } catch (err) {
      setIsLoading(false);
      alert("Gagal mengganti nama: " + err);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center px-4 z-50">
      <div className="bg-white w-full max-w-xs rounded-2xl shadow-2xl overflow-hidden transform transition-all scale-100">
        <div className="bg-red-600 p-4 flex justify-between items-center text-white">
          <h3 className="font-bold text-sm">Ganti Data Penyewa</h3>
          <button
            onClick={() => setIsChangeNameModalOpen(false)}
            className="text-red-100 hover:text-white"
          >
            <i className="fas fa-times"></i>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <p className="text-xs text-gray-500">
            ID Lapak: <span className="font-bold text-gray-800">{selectedChangeNameData.id} ({selectedChangeNameData.oldName})</span>
          </p>

          <div>
            <label className="block text-xs font-bold text-gray-500 mb-1">Nama Penyewa Baru</label>
            <input
              type="text"
              value={newName}
              onChange={e => setNewName(e.target.value)}
              className="w-full border border-gray-300 rounded-xl p-3 text-sm focus:ring-2 focus:ring-red-500 outline-none font-medium"
              placeholder="Masukkan nama baru..."
              required
            />
          </div>

          <button
            type="submit"
            className="w-full bg-red-600 hover:bg-red-700 text-white py-3 rounded-xl font-bold shadow-md text-sm transition active:scale-95"
          >
            Simpan Data Baru
          </button>
        </form>
      </div>
    </div>
  );
};
