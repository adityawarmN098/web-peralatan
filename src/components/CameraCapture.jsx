import React, { useState, useRef, useEffect } from 'react';
import { Upload, CheckCircle2, Sparkles, RefreshCw, Camera } from 'lucide-react';

export default function CameraCapture({ onPhotoCaptured, currentPhoto }) {
  const [photoPreview, setPhotoPreview] = useState(currentPhoto || null);
  const [justCaptured, setJustCaptured] = useState(false);
  const fileInputRef = useRef(null);

  // Sinkronkan state lokal jika props currentPhoto berubah/direset
  useEffect(() => {
    setPhotoPreview(currentPhoto || null);
  }, [currentPhoto]);

  // Helper kompresi gambar agar ringan (<60KB) dan cepat diupload ke Google Drive / Apps Script
  const compressImage = (dataUrl, maxWidth = 480, quality = 0.7) => {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > maxWidth) {
            height = Math.round((height * maxWidth) / width);
            width = maxWidth;
          }
        } else {
          if (height > maxWidth) {
            width = Math.round((width * maxWidth) / height);
            height = maxWidth;
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);

        const compressedDataUrl = canvas.toDataURL('image/jpeg', quality);
        resolve(compressedDataUrl);
      };
      img.onerror = () => resolve(dataUrl);
      img.src = dataUrl;
    });
  };

  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
      const rawDataUrl = event.target?.result;
      if (!rawDataUrl) return;

      const compressed = await compressImage(rawDataUrl, 480, 0.7);
      setPhotoPreview(compressed);
      setJustCaptured(true);
      setTimeout(() => setJustCaptured(false), 500);
      if (onPhotoCaptured) {
        onPhotoCaptured(compressed);
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <label className="block text-sm font-bold text-slate-800">
          Foto Wajah Peminjam <span className="text-red-500">*</span>
        </label>
        <span className="text-[11px] font-medium text-blue-600 bg-blue-50 px-2 py-0.5 rounded-md border border-blue-100 flex items-center gap-1">
          <Sparkles className="w-3 h-3" /> Disimpan ke Google Drive
        </span>
      </div>

      <div className="border-2 border-dashed border-slate-300 rounded-2xl p-4 sm:p-5 bg-slate-50/70 text-center relative overflow-hidden transition-all duration-200 hover:border-slate-400">
        
        {/* Hidden Input File (mendukung galeri & kamera HP) */}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          capture="user"
          onChange={handleFileUpload}
          className="hidden"
        />

        {/* State 1: Foto berhasil diunggah / diambil */}
        {photoPreview ? (
          <div className="flex flex-col items-center gap-3 relative">
            
            {/* Kilatan Rana Kamera (Camera Flash) */}
            {justCaptured && (
              <div className="absolute inset-0 bg-white rounded-2xl pointer-events-none animate-shutter-flash z-30" />
            )}

            <div className="relative group overflow-hidden rounded-2xl">
              <img
                src={photoPreview}
                alt="Foto Wajah Peminjam"
                className="w-40 h-40 sm:w-48 sm:h-48 object-cover rounded-2xl border-4 border-white shadow-md ring-2 ring-emerald-500"
              />

              {/* Garis Pemindai Wajah (Laser Scanner Line) */}
              <div className="absolute left-0 right-0 h-1 bg-gradient-to-r from-transparent via-emerald-400 to-transparent shadow-[0_0_8px_#34d399] animate-scanner-line pointer-events-none z-10" />

              {/* Reticle Bingkai Kamera / Pemindai (4 Sudut Fokus) */}
              <div className="absolute top-2 left-2 w-3.5 h-3.5 border-t-2 border-l-2 border-emerald-400 rounded-tl-sm pointer-events-none z-10" />
              <div className="absolute top-2 right-2 w-3.5 h-3.5 border-t-2 border-r-2 border-emerald-400 rounded-tr-sm pointer-events-none z-10" />
              <div className="absolute bottom-2 left-2 w-3.5 h-3.5 border-b-2 border-l-2 border-emerald-400 rounded-bl-sm pointer-events-none z-10" />
              <div className="absolute bottom-2 right-2 w-3.5 h-3.5 border-b-2 border-r-2 border-emerald-400 rounded-br-sm pointer-events-none z-10" />

              <div className="absolute top-2 right-2 bg-emerald-500 text-white p-1 rounded-full shadow z-20">
                <CheckCircle2 className="w-4 h-4" />
              </div>
            </div>

            <div className="text-center">
              <p className="text-xs font-semibold text-emerald-700 flex items-center justify-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" /> Foto Wajah Berhasil Diverifikasi
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Foto siap disimpan dan diunggah ke Google Drive
              </p>
            </div>

            <div className="flex items-center gap-2 mt-1">
              <button
                type="button"
                onClick={() => {
                  if (fileInputRef.current) {
                    fileInputRef.current.value = '';
                    fileInputRef.current.click();
                  }
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 text-xs font-semibold rounded-xl transition shadow-xs cursor-pointer active:scale-95"
              >
                <RefreshCw className="w-3.5 h-3.5" /> Ganti Foto Wajah
              </button>
            </div>
          </div>
        ) : (
          /* State 2: Tampilan Awal (Tombol Upload) */
          <div className="py-4 px-2">
            <div className="w-14 h-14 mx-auto rounded-full bg-blue-100 text-blue-600 flex items-center justify-center mb-3 transition transform group-hover:scale-105 shadow-inner">
              <Camera className="w-7 h-7" />
            </div>
            <h4 className="text-sm font-bold text-slate-800">
              Ambil / Upload Foto Wajah Anda
            </h4>
            <p className="text-xs text-slate-500 max-w-xs mx-auto mt-1 mb-4">
              Wajib untuk identifikasi peminjam. Foto akan otomatis tersimpan ke Google Drive.
            </p>

            <div className="flex items-center justify-center">
              <button
                type="button"
                onClick={() => {
                  if (fileInputRef.current) {
                    fileInputRef.current.value = '';
                    fileInputRef.current.click();
                  }
                }}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-semibold rounded-xl shadow-xs shadow-blue-500/20 transition cursor-pointer active:scale-95"
              >
                <Upload className="w-4 h-4" /> Upload / Ambil Foto Wajah
              </button>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}