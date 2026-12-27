import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import * as api from '../services/api';

export const AbsensiView: React.FC = () => {
  const {
    attendanceReport,
    attendanceError,
    refreshAttendanceReport,
    switchView,
    openQrModal,
    openReplaceMerchantModal,
    setSelectedLapakId,
    setReturnToAbsensiFlag,
    setIsLoading
  } = useApp();

  const [searchTerm, setSearchTerm] = useState('');
  const [openAccordion, setOpenAccordion] = useState<'warning' | 'critical' | 'unpaid' | null>('unpaid');

  const handleRefreshFullReport = () => {
    setIsLoading(true, 'ABSENSI');
    refreshAttendanceReport()
      .then(() => setIsLoading(false))
      .catch(() => setIsLoading(false));
  };

  useEffect(() => {
    handleRefreshFullReport();
  }, []);

  const handleContactPedagang = async (type: 'WA' | 'TELP', id: string, name: string, days: number) => {
    setIsLoading(true);
    try {
      const noHP = await api.getPedagangContact(id);
      setIsLoading(false);

      if (!noHP || noHP === '-') {
        return alert("Nomor HP pedagang tidak tersedia di database.");
      }

      let formattedHP = noHP.replace(/\D/g, '');
      if (formattedHP.startsWith('0')) {
        formattedHP = '62' + formattedHP.substring(1);
      }

      const todayFormatted = new Date().toLocaleDateString('id-ID', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      });

      let message = "";
      if (days >= 3) {
        message = `Assalamu'alaikum Bpk/Ibu ${name}, seperti yang sudah kami peringatkan pekan lalu, Bpk/Ibu terdata per hari ini ${todayFormatted} sudah tidak hadir 3 kali berturut-turut. Dengan ini kami anggap Bpk/Ibu ${name} mengundurkan diri dan lapak akan dialihkan ke pedagang di daftar tunggu.

Terima kasih atas partisipasinya selama ini.

TTD
Pengelola Pasar UMKM DKM Al Ikhlas Top Putra`;
      } else if (days > 0) {
        message = `Assalamu'alaikum Bpk/Ibu ${name}, di data kami Bpk/Ibu sudah tidak hadir 2 kali berturut-turut. Dimohon agar bisa hadir di pekan berikutnya. Sesuai aturan surat perjanjian, Bpk/Ibu akan kami anggap mengundurkan diri apabila tidak hadir 3 kali berturut-turut.

TTD
Pengelola Pasar UMKM DKM Al Ikhlas Top Putra`;
      } else {
        message = `Assalamu'alaikum Bpk/Ibu ${name}, ini dari Pengelola Pasar UMKM DKM Al Ikhlas Top Putra.`;
      }

      if (type === 'WA') {
        window.open(`https://wa.me/${formattedHP}?text=${encodeURIComponent(message)}`, '_blank');
      } else {
        window.open(`tel:${formattedHP}`);
      }
    } catch (err) {
      setIsLoading(false);
      alert("Gagal mengambil kontak: " + err);
    }
  };

  const handleInputFromAbsensi = (firstId: string) => {
    setSelectedLapakId(firstId);
    setReturnToAbsensiFlag(true);
    switchView('viewInputLapak');
  };

  const rows = attendanceReport?.rows || [];
  const dates = attendanceReport?.dates || [];
  const unpaid = attendanceReport?.unpaid || [];
  const warnings = attendanceReport?.warnings || [];
  const criticals = attendanceReport?.criticals || [];

  const filteredRows = rows.filter(r =>
    r.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    r.ids.join(' ').toLowerCase().includes(searchTerm.toLowerCase()) ||
    r.jenis.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const filteredUnpaid = unpaid.filter(u =>
    u.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    u.id.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-gray-100 flex flex-col max-w-md mx-auto relative pb-16">
      {/* Header */}
      <div className="bg-amber-600 px-3 py-2 text-white flex items-center justify-between shadow-md sticky top-0 z-30">
        <div className="flex items-center gap-2 min-w-0">
          <button
            onClick={() => switchView('viewDashboard')}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl hover:bg-amber-700/60 transition"
            aria-label="Kembali ke Dashboard"
          >
            <i className="fas fa-arrow-left text-lg"></i>
          </button>
          <h2 className="font-bold text-base truncate">Rekap Absensi Pedagang</h2>
        </div>
        <button
          type="button"
          onClick={handleRefreshFullReport}
          className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl hover:bg-amber-700/60 active:scale-95 transition shrink-0"
          title="Muat Ulang Seluruh Data Retribusi"
          aria-label="Muat Ulang Rekap Absensi"
        >
          <i className="fas fa-sync-alt text-sm"></i>
        </button>
      </div>

      <div className="p-4 space-y-4">
        {attendanceError && (
          <div className="bg-rose-50 border border-rose-200 rounded-2xl p-3.5 flex items-center justify-between gap-3">
            <p className="text-xs font-medium text-rose-800 leading-snug">
              {attendanceError}
            </p>
            <button
              type="button"
              onClick={handleRefreshFullReport}
              className="bg-rose-600 hover:bg-rose-700 text-white px-3 py-2 rounded-xl text-xs font-bold shrink-0 whitespace-nowrap"
            >
              Coba Lagi
            </button>
          </div>
        )}
        {/* Search Input */}
        <div className="relative">
          <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-gray-400">
            <i className="fas fa-search text-sm"></i>
          </span>
          <input
            type="text"
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-3 bg-white border border-gray-300 rounded-xl text-xs font-semibold text-gray-800 shadow-xs focus:ring-2 focus:ring-amber-500 outline-none"
            placeholder="Cari pedagang, lapak, jenis..."
          />
        </div>

        {/* Accordions */}
        <div className="space-y-3">
          {/* Unpaid Accordion */}
          <div className="bg-white rounded-2xl shadow-xs border border-amber-200 overflow-hidden">
            <button
              onClick={() => setOpenAccordion(openAccordion === 'unpaid' ? null : 'unpaid')}
              className="w-full bg-amber-50 p-3.5 flex justify-between items-center text-amber-900 font-bold text-xs"
            >
              <span className="flex items-center gap-2">
                <i className="fas fa-exclamation-circle text-amber-600"></i>
                Belum Bayar Hari Ini ({unpaid.length})
              </span>
              <i className={`fas fa-chevron-${openAccordion === 'unpaid' ? 'up' : 'down'} text-xs`}></i>
            </button>
            {openAccordion === 'unpaid' && (
              <ul className="divide-y divide-gray-100 max-h-56 overflow-y-auto">
                {filteredUnpaid.length > 0 ? (
                  filteredUnpaid.map((u, i) => {
                    const firstId = u.id.split(',')[0].trim();
                    return (
                      <li key={i} className="p-3 flex justify-between items-center hover:bg-amber-50/50">
                        <div className="min-w-0 pr-2">
                          <p className="font-bold text-xs text-gray-800 truncate">{u.name}</p>
                          <p className="text-[10px] text-gray-400 font-mono mt-0.5">{u.id}</p>
                        </div>
                        <button
                          onClick={() => handleInputFromAbsensi(firstId)}
                          className="bg-blue-600 hover:bg-blue-700 text-white px-3 py-1.5 rounded-lg text-[10px] font-bold shadow-xs active:scale-95 transition flex-shrink-0"
                        >
                          Input Bayar
                        </button>
                      </li>
                    );
                  })
                ) : (
                  <li className="p-4 text-center italic text-emerald-600 text-xs">
                    Semua pedagang sudah membayar hari ini!
                  </li>
                )}
              </ul>
            )}
          </div>

          {/* Warning Accordion */}
          <div className="bg-white rounded-2xl shadow-xs border border-yellow-200 overflow-hidden">
            <button
              onClick={() => setOpenAccordion(openAccordion === 'warning' ? null : 'warning')}
              className="w-full bg-yellow-50 p-3.5 flex justify-between items-center text-yellow-900 font-bold text-xs"
            >
              <span className="flex items-center gap-2">
                <i className="fas fa-exclamation-triangle text-yellow-600"></i>
                Peringatan Absen 2x ({warnings.length})
              </span>
              <i className={`fas fa-chevron-${openAccordion === 'warning' ? 'up' : 'down'} text-xs`}></i>
            </button>
            {openAccordion === 'warning' && (
              <ul className="divide-y divide-yellow-100 max-h-56 overflow-y-auto">
                {warnings.length > 0 ? (
                  warnings.map((w, i) => {
                    const firstId = w.ids.split(',')[0].trim();
                    return (
                      <li key={i} className="p-3 flex justify-between items-center">
                        <div>
                          <p className="font-bold text-xs text-gray-800">{w.name}</p>
                          <p className="text-[10px] text-gray-500 font-mono mt-0.5">{w.ids}</p>
                        </div>
                        <div className="flex gap-1.5">
                          <button
                            onClick={() => handleContactPedagang('WA', firstId, w.name, w.days)}
                            className="bg-emerald-500 text-white px-2.5 py-1 rounded-lg text-[10px] font-bold flex items-center gap-1 shadow-xs hover:bg-emerald-600"
                          >
                            <i className="fab fa-whatsapp"></i> WA
                          </button>
                          <button
                            onClick={() => handleContactPedagang('TELP', firstId, w.name, w.days)}
                            className="bg-blue-500 text-white px-2.5 py-1 rounded-lg text-[10px] font-bold flex items-center gap-1 shadow-xs hover:bg-blue-600"
                          >
                            <i className="fas fa-phone"></i> Telp
                          </button>
                        </div>
                      </li>
                    );
                  })
                ) : (
                  <li className="p-4 text-center italic text-gray-400 text-xs">
                    Tidak ada peringatan absen 2x
                  </li>
                )}
              </ul>
            )}
          </div>

          {/* Critical Accordion */}
          <div className="bg-white rounded-2xl shadow-xs border border-rose-200 overflow-hidden">
            <button
              onClick={() => setOpenAccordion(openAccordion === 'critical' ? null : 'critical')}
              className="w-full bg-rose-50 p-3.5 flex justify-between items-center text-rose-900 font-bold text-xs"
            >
              <span className="flex items-center gap-2">
                <i className="fas fa-user-times text-rose-600"></i>
                Kritis Absen 3x+ ({criticals.length})
              </span>
              <i className={`fas fa-chevron-${openAccordion === 'critical' ? 'up' : 'down'} text-xs`}></i>
            </button>
            {openAccordion === 'critical' && (
              <ul className="divide-y divide-rose-100 max-h-64 overflow-y-auto">
                {criticals.length > 0 ? (
                  criticals.map((c, i) => {
                    const firstId = c.ids.split(',')[0].trim();
                    return (
                      <li key={i} className="p-3 space-y-2">
                        <div className="flex justify-between items-start">
                          <div>
                            <p className="font-bold text-xs text-gray-800">{c.name}</p>
                            <p className="text-[10px] text-gray-500 font-mono mt-0.5">{c.ids}</p>
                          </div>
                          <div className="flex gap-1.5">
                            <button
                              onClick={() => handleContactPedagang('WA', firstId, c.name, c.days)}
                              className="bg-emerald-500 text-white px-2.5 py-1 rounded-lg text-[10px] font-bold flex items-center gap-1 shadow-xs hover:bg-emerald-600"
                            >
                              <i className="fab fa-whatsapp"></i> WA
                            </button>
                            <button
                              onClick={() => handleContactPedagang('TELP', firstId, c.name, c.days)}
                              className="bg-blue-500 text-white px-2.5 py-1 rounded-lg text-[10px] font-bold flex items-center gap-1 shadow-xs hover:bg-blue-600"
                            >
                              <i className="fas fa-phone"></i> Telp
                            </button>
                          </div>
                        </div>
                        <button
                          onClick={() => openReplaceMerchantModal(firstId)}
                          className="w-full bg-white border border-rose-200 text-rose-600 py-1.5 rounded-lg text-xs font-bold shadow-xs hover:bg-rose-50 flex justify-center items-center gap-1.5"
                        >
                          <i className="fas fa-exchange-alt"></i> Ganti Penyewa / Kelola Lapak
                        </button>
                      </li>
                    );
                  })
                ) : (
                  <li className="p-4 text-center italic text-gray-400 text-xs">
                    Tidak ada kasus kritis absen 3x+
                  </li>
                )}
              </ul>
            )}
          </div>
        </div>

        {/* Main Attendance Table */}
        <div className="bg-white rounded-2xl shadow-md border border-gray-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-[11px] text-left">
              <thead className="bg-gray-100 text-gray-600 font-bold border-b border-gray-200">
                <tr>
                  <th className="sticky left-0 bg-gray-100 z-10 p-3 shadow-xs">Mitra Dagang</th>
                  <th className="p-3 text-center">%</th>
                  <th className="p-3 text-center">Total</th>
                  {dates.map((d, idx) => (
                    <th key={idx} className="p-3 text-center min-w-[50px]">
                      <div className="leading-tight">
                        <small className="block font-normal text-[9px] text-gray-400">
                          Mg {d.minggu} {d.bulan}
                        </small>
                        {d.date}
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredRows.map((r, i) => {
                  const firstId = r.ids[0] || 'A001';
                  const percentageDisplay = r.percentage !== undefined ? Math.round(r.percentage) + '%' : '-';

                  return (
                    <tr key={i} className="hover:bg-gray-50/80 transition">
                      <td className="sticky left-0 bg-white z-10 p-3 border-r border-gray-100 shadow-xs">
                        <div className="flex justify-between items-start gap-2">
                          <div>
                            <div className="font-bold text-gray-800 text-xs flex items-center gap-1">
                              {r.name}
                              {r.hasSurat ? (
                                <i className="fas fa-file-contract text-emerald-500 text-[10px]" title="Ada Surat"></i>
                              ) : (
                                <i className="fas fa-file-excel text-rose-300 text-[10px]" title="Tanpa Surat"></i>
                              )}
                            </div>
                            <div className="text-[10px] text-gray-400 font-normal leading-tight mt-0.5">
                              {r.ids.join(', ')} <span className="text-gray-300">|</span> <span className="italic text-gray-500">{r.jenis}</span>
                            </div>
                          </div>
                          <div className="flex gap-1">
                            <button
                              onClick={() => handleContactPedagang('WA', firstId, r.name, 0)}
                              className="text-emerald-500 hover:text-emerald-600 bg-emerald-50 p-1.5 rounded-md"
                              title="Chat WA"
                            >
                              <i className="fab fa-whatsapp text-xs"></i>
                            </button>
                            <button
                              onClick={() => handleContactPedagang('TELP', firstId, r.name, 0)}
                              className="text-blue-500 hover:text-blue-600 bg-blue-50 p-1.5 rounded-md"
                              title="Telepon"
                            >
                              <i className="fas fa-phone text-xs"></i>
                            </button>
                            <button
                              onClick={() => openQrModal(firstId, r.name)}
                              className="text-gray-600 hover:text-gray-800 bg-gray-100 p-1.5 rounded-md"
                              title="QR Code Card"
                            >
                              <i className="fas fa-qrcode text-xs"></i>
                            </button>
                          </div>
                        </div>
                      </td>
                      <td className="p-3 text-center font-bold text-gray-600 bg-gray-50 tabular-nums">
                        {percentageDisplay}
                      </td>
                      <td className="p-3 text-center font-bold text-blue-600 bg-blue-50 tabular-nums">
                        {r.total}
                      </td>
                      {r.status.map((s, idx) => (
                        <td key={idx} className="p-3 text-center">
                          {s === 1 ? (
                            <i className="fas fa-check-circle text-emerald-500"></i>
                          ) : s === -1 ? (
                            <i className="fas fa-minus-circle text-gray-300"></i>
                          ) : (
                            <i className="fas fa-times text-rose-500"></i>
                          )}
                        </td>
                      ))}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
