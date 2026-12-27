import React, { useEffect } from 'react';
import { useApp } from '../context/AppContext';

const formatRupiah = (num: number) =>
  new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(num);

export const DashboardView: React.FC = () => {
  const {
    currentUser,
    dashboardData,
    refreshDashboardData,
    doLogout
  } = useApp();

  useEffect(() => {
    refreshDashboardData().catch(err => console.error(err));
  }, []);

  const saldo = dashboardData?.saldo || 0;
  const masuk = dashboardData?.masuk || 0;
  const keluar = dashboardData?.keluar || 0;
  const history = dashboardData?.history || [];

  return (
    <div className="pb-28 bg-gray-50 min-h-screen max-w-md mx-auto relative">
      {/* Top Banner Header */}
      <div className="bg-blue-700 text-white p-6 rounded-b-[2.5rem] shadow-lg relative z-10">
        <div className="flex justify-between items-center mb-6">
          <div>
            <span className="inline-block bg-blue-600/80 text-blue-100 text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full border border-blue-400/40 mb-1">
              PasarKaget
            </span>
            <p className="text-blue-200 text-xs font-medium">Halo, Petugas</p>
            <h2 className="font-bold text-lg">{currentUser?.nama || 'Petugas'}</h2>
          </div>
          <div className="flex gap-2">
            <button
              onClick={doLogout}
              className="bg-blue-800/80 p-2.5 rounded-full hover:bg-blue-600 shadow-sm transition active:scale-95"
              title="Keluar"
            >
              <i className="fas fa-sign-out-alt text-white text-sm"></i>
            </button>
          </div>
        </div>

        {/* Saldo Card */}
        <div className="bg-white text-gray-800 p-5 rounded-2xl shadow-xl border border-gray-100">
          <p className="text-[10px] text-gray-400 uppercase font-extrabold tracking-wider">
            Uang Tunai (Net)
          </p>
          <h1 className="text-3xl font-black text-emerald-600 mt-1 tracking-tight">
            {formatRupiah(saldo)}
          </h1>
          <div className="mt-4 flex justify-between text-xs text-gray-500 border-t border-gray-100 pt-3">
            <span className="text-emerald-600 font-bold flex items-center gap-1">
              <i className="fas fa-arrow-down"></i> Masuk: {formatRupiah(masuk)}
            </span>
            <span className="text-red-500 font-bold flex items-center gap-1">
              <i className="fas fa-arrow-up"></i> Keluar: {formatRupiah(keluar)}
            </span>
          </div>
        </div>
      </div>

      {/* Recent Transactions List */}
      <div className="px-5 mt-6 pb-16">
        <div className="flex justify-between items-center mb-3 border-b pb-2 border-gray-200">
          <h3 className="font-bold text-gray-700 text-sm">
            Transaksi Terakhir Hari Ini
          </h3>
          <span className="text-[10px] text-gray-400 font-medium">
            {dashboardData?.tgl || ''}
          </span>
        </div>

        <div className="space-y-3">
          {history.length > 0 ? (
            history.map((item, idx) => {
              const isIn = item.type === 'IN';
              return (
                <div
                  key={idx}
                  className="bg-white p-3.5 rounded-2xl shadow-xs border border-gray-100 flex justify-between items-center hover:bg-gray-50/50 transition"
                >
                  <div className="flex items-center overflow-hidden">
                    <div
                      className={`${
                        isIn ? 'bg-emerald-100 text-emerald-600' : 'bg-rose-100 text-rose-600'
                      } w-9 h-9 rounded-xl flex items-center justify-center mr-3 flex-shrink-0`}
                    >
                      <i className={`fas ${isIn ? 'fa-arrow-down' : 'fa-arrow-up'} text-xs`}></i>
                    </div>
                    <div className="min-w-0">
                      <p className="font-semibold text-xs text-gray-800 truncate pr-2">
                        {item.ket}
                      </p>
                      <p className="text-[10px] text-gray-400 font-medium">{item.time}</p>
                    </div>
                  </div>
                  <span
                    className={`font-extrabold text-xs flex-shrink-0 ${
                      isIn ? 'text-emerald-600' : 'text-rose-600'
                    }`}
                  >
                    {isIn ? '+' : '-'}{formatRupiah(item.nom)}
                  </span>
                </div>
              );
            })
          ) : (
            <p className="text-xs text-gray-400 text-center italic py-8 bg-white rounded-2xl border border-gray-100 shadow-2xs">
              Belum ada transaksi hari ini
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
