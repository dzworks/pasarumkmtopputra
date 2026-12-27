import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import * as api from '../services/api';

export const LoginView: React.FC = () => {
  const {
    petugasList,
    setCurrentUser,
    loadInitialAppData,
    suppressAutoSyncOnResume,
    setIsLoading
  } = useApp();
  const [loginUser, setLoginUser] = useState('');
  const [loginPass, setLoginPass] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    const cleanUser = loginUser.trim();
    const cleanPass = loginPass.trim();
    if (!cleanUser || !cleanPass) {
      setErrorMessage('Nama Petugas dan Password wajib diisi.');
      return;
    }

    setErrorMessage(null);
    setIsSubmitting(true);
    setIsLoading(true, 'LOGIN');

    try {
      const res = await api.processLogin(cleanUser, cleanPass);

      if (res.status === 'SUCCESS' && res.nama) {
        const userObj = {
          nama: res.nama,
          username: res.username || res.nama.toLowerCase().replace(/\s+/g, '_'),
          role: res.role || (res.isAdmin ? 'Admin' : 'Petugas'),
          isAdmin: Boolean(res.isAdmin)
        };
        // Kunci auto-resume sebelum setCurrentUser agar tidak memicu 4 request GAS ganda
        suppressAutoSyncOnResume();
        setCurrentUser(userObj);
        const initRes = await loadInitialAppData(userObj.username);
        if (!initRes.success && initRes.error) {
          setErrorMessage(initRes.error);
        }
      } else {
        setIsLoading(false, undefined, true);
        setErrorMessage(res.message || 'Nama Petugas atau Password salah.');
      }
    } catch (err) {
      setIsLoading(false, undefined, true);
      const msg = err instanceof Error ? err.message : String(err);
      setErrorMessage('Gagal login: ' + msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="p-8 flex flex-col justify-between min-h-screen max-w-md mx-auto bg-white">
      <div className="my-auto pt-8">
        <div className="text-center mb-8">
          <div className="bg-blue-600 w-20 h-20 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-xl shadow-blue-200">
            <i className="fas fa-store text-white text-3xl"></i>
          </div>
          <h1 className="text-3xl font-black text-blue-600 tracking-tight">
            PasarKaget
          </h1>
          <p className="text-gray-700 font-bold text-xs mt-1">
            Keuangan Pasar UMKM DKM Al Ikhlas Top Putra
          </p>
          <p className="text-gray-400 text-xs mt-2 font-medium">
            Silakan Masuk Petugas
          </p>
        </div>

        <form onSubmit={handleLogin} className="space-y-5">
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1.5">
              Nama Petugas
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-gray-400">
                <i className="fas fa-user text-sm"></i>
              </span>
              <input
                type="text"
                list="listPetugas"
                value={loginUser}
                onChange={e => {
                  setLoginUser(e.target.value);
                  if (errorMessage) setErrorMessage(null);
                }}
                className="w-full pl-10 p-3.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none text-sm font-medium text-gray-800"
                placeholder="Ketik atau Pilih Nama..."
                required
                autoComplete="off"
                disabled={isSubmitting}
              />
              <datalist id="listPetugas">
                {petugasList.map(nama => (
                  <option key={nama} value={nama} />
                ))}
              </datalist>
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1.5">
              Password
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-gray-400">
                <i className="fas fa-lock text-sm"></i>
              </span>
              <input
                type="password"
                value={loginPass}
                onChange={e => {
                  setLoginPass(e.target.value);
                  if (errorMessage) setErrorMessage(null);
                }}
                className="w-full pl-10 p-3.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none text-sm font-medium text-gray-800"
                placeholder="Password"
                required
                disabled={isSubmitting}
              />
            </div>
          </div>

          {errorMessage && (
            <div
              role="alert"
              className="bg-rose-50 border border-rose-200 rounded-xl p-3.5 flex items-start gap-2.5 text-left"
            >
              <i className="fas fa-circle-exclamation text-rose-600 text-sm mt-0.5 shrink-0"></i>
              <p className="text-xs font-semibold text-rose-800 leading-relaxed">
                {errorMessage}
              </p>
            </div>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full bg-blue-600 text-white p-4 rounded-xl font-bold hover:bg-blue-700 disabled:bg-blue-400 disabled:cursor-not-allowed shadow-xl shadow-blue-200 transition transform active:scale-98 text-sm mt-2"
          >
            {isSubmitting ? 'MEMVERIFIKASI...' : 'LOGIN MASUK'}
          </button>
        </form>
      </div>

      <div className="pb-6 pt-10 text-center border-t border-gray-100 mt-auto">
        <p className="text-xs text-gray-500 font-semibold">
          Developed with AI by Dzulfikri A, S.Pd
        </p>
        <p className="text-[10px] text-gray-400 mt-1 font-medium">
          © Copyright 2025
        </p>
      </div>
    </div>
  );
};
