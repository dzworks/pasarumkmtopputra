import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { AdminTransaction } from '../types';
import * as api from '../services/api';
import { EditTransactionModal, DeleteTransactionModal } from '../components/modals/EditTransactionModal';

const formatRupiah = (num: number) =>
  new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(num);

export const AdminPanelView: React.FC = () => {
  const { switchView, openEditModal, openDeleteModal, setIsLoading } = useApp();
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [transactions, setTransactions] = useState<AdminTransaction[]>([]);

  const loadHistory = async () => {
    if (!selectedDate) return;
    setIsLoading(true);
    try {
      const list = await api.fetchAdminHistory(selectedDate);
      setTransactions(list);
      setIsLoading(false);
    } catch (err) {
      setIsLoading(false);
      alert("Gagal memuat log transaksi admin: " + err);
    }
  };

  useEffect(() => {
    loadHistory();
  }, [selectedDate]);

  let totalMasuk = 0;
  let totalKeluar = 0;
  transactions.forEach(t => {
    if (t.type === 'IN') totalMasuk += t.nom;
    if (t.type === 'OUT') totalKeluar += t.nom;
  });

  return (
    <div className="min-h-screen bg-gray-100 flex flex-col max-w-md mx-auto relative pb-10">
      {/* Header */}
      <div className="bg-gray-800 p-4 text-white flex items-center justify-between shadow-md sticky top-0 z-30">
        <div className="flex items-center gap-3">
          <button onClick={() => switchView('viewDashboard')} className="p-1">
            <i className="fas fa-arrow-left text-lg"></i>
          </button>
          <h2 className="font-bold text-base">Log Transaksi (Admin)</h2>
        </div>
      </div>

      <div className="p-4 space-y-4">
        {/* Date Selector */}
        <div className="bg-white p-3.5 rounded-2xl shadow-xs border border-gray-200 flex items-center justify-between">
          <input
            type="date"
            value={selectedDate}
            onChange={e => setSelectedDate(e.target.value)}
            className="border border-gray-300 rounded-xl px-3 py-1.5 text-xs font-bold text-gray-800 outline-none"
          />
          <button
            onClick={loadHistory}
            className="bg-gray-800 text-white px-3.5 py-1.5 rounded-xl text-xs font-bold shadow-xs hover:bg-gray-700 active:scale-95 transition"
          >
            <i className="fas fa-sync-alt mr-1"></i> Refresh
          </button>
        </div>

        {/* Totals Banner */}
        <div className="grid grid-cols-2 gap-3">
          <div className="bg-emerald-50 p-3.5 rounded-2xl border border-emerald-200 shadow-xs">
            <p className="text-[10px] text-emerald-600 font-extrabold uppercase">Total Masuk</p>
            <p className="font-extrabold text-emerald-800 text-sm mt-0.5">
              {formatRupiah(totalMasuk)}
            </p>
          </div>
          <div className="bg-rose-50 p-3.5 rounded-2xl border border-rose-200 shadow-xs">
            <p className="text-[10px] text-rose-600 font-extrabold uppercase">Total Keluar</p>
            <p className="font-extrabold text-rose-800 text-sm mt-0.5">
              {formatRupiah(totalKeluar)}
            </p>
          </div>
        </div>

        {/* Transaction History List */}
        <div className="space-y-2.5">
          {transactions.length > 0 ? (
            transactions.map((item, idx) => {
              const isIn = item.type === 'IN';
              return (
                <div
                  key={idx}
                  className="bg-white p-3.5 rounded-2xl shadow-xs border border-gray-100 flex justify-between items-center"
                >
                  <div className="flex items-center overflow-hidden">
                    <div
                      className={`w-8 h-8 rounded-xl flex items-center justify-center mr-3 flex-shrink-0 ${
                        isIn ? 'bg-emerald-100 text-emerald-600' : 'bg-rose-100 text-rose-600'
                      }`}
                    >
                      <i className={`fas ${isIn ? 'fa-arrow-down' : 'fa-arrow-up'} text-xs`}></i>
                    </div>
                    <div className="min-w-0 pr-2">
                      <p className="font-bold text-xs text-gray-800 truncate">{item.ket}</p>
                      <p className="text-[10px] text-gray-400 font-medium">
                        {item.time} • {item.petugas}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 flex-shrink-0">
                    <span className={`font-extrabold text-xs ${isIn ? 'text-emerald-600' : 'text-rose-600'}`}>
                      {isIn ? '+' : '-'}{formatRupiah(item.nom)}
                    </span>
                    <button
                      onClick={() => openEditModal(item)}
                      className="bg-amber-100 text-amber-700 w-7 h-7 rounded-lg flex items-center justify-center hover:bg-amber-200 transition"
                      title="Edit Transaksi"
                    >
                      <i className="fas fa-pencil-alt text-[10px]"></i>
                    </button>
                    <button
                      onClick={() => openDeleteModal(item)}
                      className="bg-rose-100 text-rose-700 w-7 h-7 rounded-lg flex items-center justify-center hover:bg-rose-200 transition"
                      title="Hapus Transaksi"
                    >
                      <i className="fas fa-trash text-[10px]"></i>
                    </button>
                  </div>
                </div>
              );
            })
          ) : (
            <p className="text-center text-gray-400 text-xs italic py-10">
              Tidak ada transaksi pada tanggal ini.
            </p>
          )}
        </div>
      </div>

      <EditTransactionModal onSaveSuccess={loadHistory} />
      <DeleteTransactionModal onDeleteSuccess={loadHistory} />
    </div>
  );
};
