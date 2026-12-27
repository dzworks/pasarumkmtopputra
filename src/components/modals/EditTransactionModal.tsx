import React, { useState, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import * as api from '../../services/api';

export const EditTransactionModal: React.FC<{ onSaveSuccess?: () => void }> = ({ onSaveSuccess }) => {
  const {
    isEditModalOpen,
    setIsEditModalOpen,
    selectedTransactionToEdit,
    showSuccess,
    setIsLoading
  } = useApp();

  const [dateStr, setDateStr] = useState('');
  const [ket, setKet] = useState('');
  const [nominal, setNominal] = useState('');

  useEffect(() => {
    if (selectedTransactionToEdit) {
      setKet(selectedTransactionToEdit.ket || '');
      setNominal(String(selectedTransactionToEdit.nom || ''));
      setDateStr(new Date().toISOString().split('T')[0]);
    }
  }, [selectedTransactionToEdit]);

  if (!isEditModalOpen || !selectedTransactionToEdit) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ket || !nominal || !dateStr) return alert("Semua kolom harus diisi!");

    const form = {
      id: selectedTransactionToEdit.id,
      sheetName: selectedTransactionToEdit.sheet,
      newKet: ket,
      newNominal: parseInt(nominal.replace(/\D/g, '')) || 0,
      newDate: dateStr
    };

    setIsEditModalOpen(false);
    setIsLoading(true);

    try {
      await api.updateTransactionData(form);
      setIsLoading(false);
      showSuccess("Transaksi Berhasil Diperbarui!");
      if (onSaveSuccess) onSaveSuccess();
    } catch (err) {
      setIsLoading(false);
      alert("Gagal update transaksi: " + err);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center px-4 z-50">
      <div className="bg-white w-full max-w-xs rounded-2xl shadow-2xl overflow-hidden transform transition-all scale-100">
        <div className="bg-gray-800 p-4 flex justify-between items-center text-white">
          <h3 className="font-bold text-sm">Edit Transaksi</h3>
          <button
            onClick={() => setIsEditModalOpen(false)}
            className="text-gray-400 hover:text-white"
          >
            <i className="fas fa-times"></i>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4 text-sm">
          <div>
            <label className="block text-xs font-bold text-gray-500 mb-1">Tanggal Transaksi</label>
            <input
              type="date"
              value={dateStr}
              onChange={e => setDateStr(e.target.value)}
              className="w-full border border-gray-300 rounded-xl p-2.5 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-500 mb-1">Keterangan / Nama Penyewa</label>
            <input
              type="text"
              value={ket}
              onChange={e => setKet(e.target.value)}
              className="w-full border border-gray-300 rounded-xl p-2.5 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-500 mb-1">Nominal (Rp)</label>
            <input
              type="text"
              inputMode="numeric"
              value={nominal}
              onChange={e => setNominal(e.target.value)}
              className="w-full border border-gray-300 rounded-xl p-2.5 text-sm font-bold text-gray-800 focus:ring-2 focus:ring-blue-500 outline-none"
            />
            <p className="text-[10px] text-red-500 mt-1 italic">*Hati-hati mengubah nominal.</p>
          </div>

          <button
            type="submit"
            className="w-full bg-blue-600 hover:bg-blue-700 text-white py-2.5 rounded-xl font-bold shadow-md text-sm transition active:scale-95"
          >
            Simpan Perubahan
          </button>
        </form>
      </div>
    </div>
  );
};

export const DeleteTransactionModal: React.FC<{ onDeleteSuccess?: () => void }> = ({ onDeleteSuccess }) => {
  const {
    isDeleteModalOpen,
    setIsDeleteModalOpen,
    selectedTransactionToDelete,
    showSuccess,
    setIsLoading
  } = useApp();

  if (!isDeleteModalOpen || !selectedTransactionToDelete) return null;

  const handleDelete = async () => {
    const form = {
      id: selectedTransactionToDelete.id,
      sheetName: selectedTransactionToDelete.sheet
    };

    setIsDeleteModalOpen(false);
    setIsLoading(true);

    try {
      await api.deleteTransactionData(form);
      setIsLoading(false);
      showSuccess("Transaksi Berhasil Dihapus!");
      if (onDeleteSuccess) onDeleteSuccess();
    } catch (err) {
      setIsLoading(false);
      alert("Gagal menghapus transaksi: " + err);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center px-4 z-50">
      <div className="bg-white w-full max-w-xs rounded-2xl shadow-2xl overflow-hidden p-6 text-center">
        <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <i className="fas fa-trash-alt text-red-600 text-3xl"></i>
        </div>
        <h3 className="text-xl font-bold text-gray-800 mb-2">Hapus Transaksi?</h3>
        <p className="text-gray-600 mb-6 text-sm">Tindakan ini tidak dapat dibatalkan.</p>

        <div className="flex gap-3">
          <button
            onClick={() => setIsDeleteModalOpen(false)}
            className="flex-1 bg-gray-200 text-gray-700 py-3 rounded-xl font-bold hover:bg-gray-300 transition"
          >
            Batal
          </button>
          <button
            onClick={handleDelete}
            className="flex-1 bg-red-600 text-white py-3 rounded-xl font-bold hover:bg-red-700 shadow-lg transition active:scale-95"
          >
            Ya, Hapus
          </button>
        </div>
      </div>
    </div>
  );
};
