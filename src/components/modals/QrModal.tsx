import React, { useRef } from 'react';
import { useApp } from '../../context/AppContext';

export const QrModal: React.FC = () => {
  const { isQrModalOpen, setIsQrModalOpen, qrModalData } = useApp();
  const imgRef = useRef<HTMLImageElement>(null);

  if (!isQrModalOpen || !qrModalData) return null;

  const qrUrl = `https://quickchart.io/qr?text=${encodeURIComponent(qrModalData.id)}&size=300&margin=1&ecLevel=H`;

  const downloadCard = () => {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const cardWidth = 600;
    const cardHeight = 900;
    canvas.width = cardWidth;
    canvas.height = cardHeight;

    // Background
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, cardWidth, cardHeight);

    // Top Header Banner
    ctx.fillStyle = "#2563eb";
    ctx.fillRect(0, 0, cardWidth, 40);

    // QR Image
    const img = imgRef.current;
    const qrSize = 480;
    const qrX = (cardWidth - qrSize) / 2;
    const qrY = 70;

    if (img && img.complete) {
      ctx.drawImage(img, qrX, qrY, qrSize, qrSize);
    }

    ctx.textAlign = "center";

    // ID Lapak
    ctx.fillStyle = "#1e293b";
    ctx.font = "bold 56px sans-serif";
    ctx.fillText(qrModalData.id, cardWidth / 2, qrY + qrSize + 80);

    // Nama Pedagang
    ctx.fillStyle = "#334155";
    ctx.font = "bold 38px sans-serif";
    ctx.fillText(qrModalData.name, cardWidth / 2, qrY + qrSize + 140);

    // Status / Warga
    if (qrModalData.status) {
      ctx.fillStyle = "#2563eb";
      ctx.font = "bold 28px sans-serif";
      ctx.fillText(qrModalData.status, cardWidth / 2, qrY + qrSize + 190);
    }

    // Footer
    ctx.fillStyle = "#94a3b8";
    ctx.font = "italic 22px sans-serif";
    ctx.fillText("Pasar UMKM DKM Al Ikhlas Top Putra", cardWidth / 2, cardHeight - 40);

    const link = document.createElement('a');
    link.download = `KARTU_QR_${qrModalData.id}.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();
  };

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center px-4 z-50">
      <div className="bg-white w-full max-w-xs rounded-2xl shadow-2xl overflow-hidden transform transition-all scale-100">
        <div className="bg-blue-600 p-4 flex justify-between items-center text-white">
          <h3 className="font-bold text-sm">QR Code Lapak</h3>
          <button
            onClick={() => setIsQrModalOpen(false)}
            className="text-blue-100 hover:text-white"
          >
            <i className="fas fa-times"></i>
          </button>
        </div>

        <div className="p-6 flex flex-col items-center justify-center space-y-4 text-center">
          <div className="bg-white p-2 border-2 border-gray-100 rounded-xl shadow-xs">
            <img
              ref={imgRef}
              crossOrigin="anonymous"
              src={qrUrl}
              alt="QR Code"
              className="w-48 h-48 object-contain"
            />
          </div>

          <div>
            <h4 className="text-lg font-bold text-gray-800">{qrModalData.name}</h4>
            <p className="text-sm text-gray-500 font-mono bg-gray-100 px-3 py-1 rounded-md inline-block mt-1">
              {qrModalData.id}
            </p>
          </div>

          <button
            onClick={downloadCard}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white py-3 rounded-xl font-bold shadow-md text-sm flex justify-center items-center gap-2 transition active:scale-95"
          >
            <i className="fas fa-download"></i> Download Gambar
          </button>
        </div>
      </div>
    </div>
  );
};
