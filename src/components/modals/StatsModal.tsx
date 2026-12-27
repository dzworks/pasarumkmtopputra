import React from 'react';
import { useApp } from '../../context/AppContext';
import { Chart as ChartJS, ArcElement, Tooltip, Legend } from 'chart.js';
import { Doughnut, Pie } from 'react-chartjs-2';

ChartJS.register(ArcElement, Tooltip, Legend);

export const StatsModal: React.FC = () => {
  const { isStatsModalOpen, setIsStatsModalOpen, masterData } = useApp();

  if (!isStatsModalOpen) return null;

  const lapakList = masterData ? Object.values(masterData.lapak) : [];

  // Compute Stats
  const wargaCounts: Record<string, number> = {};
  const jenisCounts: Record<string, number> = {};
  let totalSuratAda = 0;
  let totalSuratBelum = 0;

  let totalWarga = 0;
  let totalJenis = 0;

  lapakList.forEach(item => {
    const w = item.warga || 'Tidak Diketahui';
    wargaCounts[w] = (wargaCounts[w] || 0) + 1;
    totalWarga++;

    const j = item.kategori || 'Lainnya';
    jenisCounts[j] = (jenisCounts[j] || 0) + 1;
    totalJenis++;

    if (item.hasSurat) totalSuratAda++;
    else totalSuratBelum++;
  });

  const wargaLabels = Object.keys(wargaCounts).map(k => {
    const count = wargaCounts[k];
    const pct = totalWarga > 0 ? ((count / totalWarga) * 100).toFixed(1) : '0';
    return `${k}: ${count} (${pct}%)`;
  });
  const wargaData = Object.values(wargaCounts);

  const jenisLabels = Object.keys(jenisCounts).map(k => {
    const count = jenisCounts[k];
    const pct = totalJenis > 0 ? ((count / totalJenis) * 100).toFixed(1) : '0';
    return `${k}: ${count} (${pct}%)`;
  });
  const jenisData = Object.values(jenisCounts);

  const totalSurat = totalSuratAda + totalSuratBelum;
  const pctAda = totalSurat > 0 ? ((totalSuratAda / totalSurat) * 100).toFixed(1) : '0';
  const pctBelum = totalSurat > 0 ? ((totalSuratBelum / totalSurat) * 100).toFixed(1) : '0';

  const chartWargaData = {
    labels: wargaLabels,
    datasets: [
      {
        data: wargaData,
        backgroundColor: ['#3b82f6', '#ef4444', '#f59e0b', '#10b981', '#6b7280', '#8b5cf6'],
        borderWidth: 1
      }
    ]
  };

  const chartJenisData = {
    labels: jenisLabels,
    datasets: [
      {
        data: jenisData,
        backgroundColor: jenisData.map((_, i) => `hsl(${(i * 360) / Math.max(jenisData.length, 1)}, 70%, 50%)`),
        borderWidth: 1
      }
    ]
  };

  const chartSuratData = {
    labels: [
      `Sudah Ada: ${totalSuratAda} (${pctAda}%)`,
      `Belum Ada: ${totalSuratBelum} (${pctBelum}%)`
    ],
    datasets: [
      {
        data: [totalSuratAda, totalSuratBelum],
        backgroundColor: ['#10b981', '#ef4444'],
        borderWidth: 1
      }
    ]
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'bottom' as const,
        labels: { boxWidth: 12, font: { size: 10 } }
      }
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center px-4 z-50 overflow-y-auto">
      <div className="bg-white w-full max-w-sm rounded-2xl shadow-2xl my-8 relative flex flex-col max-h-[90vh]">
        <div className="bg-blue-600 p-4 flex justify-between items-center text-white rounded-t-2xl sticky top-0 z-10">
          <h3 className="font-bold text-sm flex items-center gap-2">
            <i className="fas fa-chart-pie"></i>
            Statistik Pedagang
          </h3>
          <button
            onClick={() => setIsStatsModalOpen(false)}
            className="text-blue-200 hover:text-white"
          >
            <i className="fas fa-times"></i>
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-6">
          <div>
            <h4 className="text-center text-xs font-bold text-gray-500 uppercase mb-3">
              Status Kependudukan
            </h4>
            <div className="relative h-48 w-full">
              <Doughnut data={chartWargaData} options={options} />
            </div>
          </div>

          <hr className="border-gray-100" />

          <div>
            <h4 className="text-center text-xs font-bold text-gray-500 uppercase mb-3">
              Kategori Dagangan
            </h4>
            <div className="relative h-60 w-full">
              <Pie data={chartJenisData} options={options} />
            </div>
          </div>

          <hr className="border-gray-100" />

          <div>
            <h4 className="text-center text-xs font-bold text-gray-500 uppercase mb-3">
              Status Surat Perjanjian
            </h4>
            <div className="relative h-48 w-full">
              <Pie data={chartSuratData} options={options} />
            </div>
          </div>
        </div>

        <div className="p-4 bg-gray-50 border-t border-gray-100 rounded-b-2xl">
          <button
            onClick={() => setIsStatsModalOpen(false)}
            className="w-full bg-gray-200 hover:bg-gray-300 text-gray-700 py-2.5 rounded-xl font-bold text-sm transition"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
};
