import React, { useState } from 'react';
import { Database, Folder, Mail, CheckCircle2, Copy, FileSpreadsheet, ExternalLink, ShieldCheck, AlertCircle, Sparkles, Check, Code, Key, Shield, Users, Clock } from 'lucide-react';
import codeGsContent from '../../../google-apps-script/Code.gs?raw';
import { DEFAULT_ADMIN_AUTH_KEY } from '../../services/spreadsheetApi';

// ==========================================
// SIMPAN URL APPS SCRIPT ANDA DI SINI
// ==========================================
export const SPREADSHEET_URL = "https://script.google.com/macros/s/AKfycby4m9M48Nv0mvjVpwl0S-4LWyRiB8LZ1f-giu_WnHMfE2D_LyFNEi-v46FpuGuKAXe81g/exec";

export default function SpreadsheetSyncInfo() {
  const [copied, setCopied] = useState(false);
  const [keyCopied, setKeyCopied] = useState(false);

  const googleAppsScriptCode = codeGsContent;

  const copyCode = () => {
    navigator.clipboard.writeText(googleAppsScriptCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 3000);
  };

  return (
    <div className="space-y-6">
      
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-blue-700 to-indigo-800 rounded-3xl p-6 sm:p-8 text-white shadow-lg">
        <div className="flex items-center gap-3 mb-2">
          <div className="p-2 bg-white/20 rounded-xl backdrop-blur-xs">
            <Database className="w-6 h-6 text-white" />
          </div>
          <h3 className="text-lg sm:text-xl font-black">
            Arsitektur Integrasi Google Workspace
          </h3>
        </div>
        <p className="text-blue-100 text-xs sm:text-sm max-w-2xl leading-relaxed">
          Sistem ini terintegrasi penuh dengan <b>Google Sheets</b> (database utama), <b>Google Drive</b> (penyimpanan foto verifikasi wajah), dan <b>Gmail</b> (pengiriman notifikasi bukti peminjaman otomatis ke email aktif peminjam).
        </p>
      </div>

      {/* 3 Integration Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        
        {/* Card 1: Google Sheets */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold">
            <FileSpreadsheet className="w-5 h-5" />
          </div>
          <div>
            <h4 className="font-bold text-slate-900 text-sm">1. Google Sheets (Database)</h4>
            <p className="text-xs text-slate-500 mt-0.5">
              Menampung 6 Sheet/Tab Resmi:
            </p>
          </div>
          <ul className="text-xs space-y-1.5 text-slate-600 bg-slate-50 p-3 rounded-xl border border-slate-200/60 font-mono text-[11px]">
            <li>• Tab <b>PERALATAN</b> (Inventaris & Stok)</li>
            <li>• Tab <b>PEMINJAMAN</b> (Data User & Log)</li>
            <li>• Tab <b>PEMELIHARAAN</b> (Riwayat Servis & Qty)</li>
            <li>• Tab <b>ADMIN_PETUGAS</b> (Akun & Log Petugas)</li>
            <li>• Tab <b>DATA_USER</b> (Database Peserta & Kejuruan)</li>
            <li>• Tab <b>DATA_INSTRUKTUR</b> (Database Instruktur Pengajar)</li>
          </ul>
        </div>

        {/* Card 2: Google Drive */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3">
          <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center font-bold">
            <Folder className="w-5 h-5" />
          </div>
          <div>
            <h4 className="font-bold text-slate-900 text-sm">2. Google Drive (Foto Wajah)</h4>
            <p className="text-xs text-slate-500 mt-0.5">
              Penyimpanan cloud file foto:
            </p>
          </div>
          <ul className="text-xs space-y-1.5 text-slate-600 bg-slate-50 p-3 rounded-xl border border-slate-200/60 text-[11px]">
            <li>• Folder khusus: <code>/Foto_Peminjam_Alat</code></li>
            <li>• Foto selfie disimpan otomatis format JPEG</li>
            <li>• Link Drive dicatat di baris Spreadsheet</li>
          </ul>
        </div>

        {/* Card 3: Gmail Notification */}
        <div className="bg-white p-5 rounded-2xl border border-blue-200 bg-blue-50/40 shadow-xs space-y-3">
          <div className="w-10 h-10 rounded-xl bg-red-100 text-red-600 flex items-center justify-center font-bold">
            <Mail className="w-5 h-5" />
          </div>
          <div>
            <h4 className="font-bold text-slate-900 text-sm">3. Gmail (Notifikasi Otomatis)</h4>
            <p className="text-xs text-slate-500 mt-0.5">
              Pengiriman bukti email otomatis:
            </p>
          </div>
          <ul className="text-xs space-y-1.5 text-slate-600 bg-white p-3 rounded-xl border border-slate-200/60 text-[11px]">
            <li>• Dikirim sesaat setelah peminjam submit formulir</li>
            <li>• Berisi kode tiket, nama alat, tgl batas kembali</li>
            <li>• Menggunakan MailApp / GmailApp Google Workspace</li>
          </ul>
        </div>

      </div>

      {/* CARD KHUSUS KEAMANAN PETUGAS ADMIN (5 ORANG) */}
      <div className="bg-gradient-to-br from-amber-500/10 via-amber-50 to-orange-50/50 rounded-3xl border border-amber-200/90 p-5 sm:p-6 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="p-2.5 bg-amber-500 text-white rounded-2xl shadow-md shadow-amber-500/20 shrink-0">
              <Key className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h4 className="font-bold text-slate-900 text-sm sm:text-base">
                  Kunci Otorisasi Petugas Admin Resmi
                </h4>
                <span className="text-[10px] font-bold bg-amber-200 text-amber-900 px-2 py-0.5 rounded-full">
                  Maks. 5 Orang
                </span>
              </div>
              <p className="text-xs text-slate-600 mt-1 max-w-xl">
                Gunakan kunci rahasia ini untuk mendaftarkan 4–5 rekan admin resmi Anda. Orang luar yang tidak memiliki kunci ini tidak akan bisa membuat akun admin.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 bg-white px-3.5 py-2 rounded-2xl border border-amber-200 shadow-2xs self-start sm:self-auto">
            <span className="text-xs font-mono font-bold text-amber-900 tracking-wider">
              {DEFAULT_ADMIN_AUTH_KEY}
            </span>
            <button
              onClick={() => {
                navigator.clipboard.writeText(DEFAULT_ADMIN_AUTH_KEY);
                setKeyCopied(true);
                setTimeout(() => setKeyCopied(false), 2500);
              }}
              title="Salin Kunci Otorisasi"
              className="p-1.5 rounded-xl hover:bg-amber-100 text-amber-700 transition"
            >
              {keyCopied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-4 pt-4 border-t border-amber-200/60 text-[11px] text-slate-600">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>Tersimpan di Sheet <b>ADMIN_PETUGAS</b></span>
          </div>
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-blue-600 shrink-0" />
            <span>Auto-Logout Keamanan (20 Menit Idle)</span>
          </div>
          <div className="flex items-center gap-2">
            <Shield className="w-4 h-4 text-amber-600 shrink-0" />
            <span>Proteksi Anti Brute-Force (Lock 60s)</span>
          </div>
        </div>
      </div>

      {/* PANDUAN AKTIVASI EMAIL NOTIFIKASI GMAIL & UPDATE BACKEND */}
      <div className="bg-white rounded-3xl border border-blue-200 shadow-md p-6 sm:p-8 space-y-6">
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-5">
          <div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-amber-100 text-amber-800 rounded-full text-xs font-bold mb-2">
              <Sparkles className="w-3.5 h-3.5 text-amber-600" /> Pembaruan Backend Apps Script
            </span>
            <h3 className="text-lg sm:text-xl font-black text-slate-900">
              Cara Memperbarui Kode Apps Script di Google Sheets
            </h3>
            <p className="text-xs sm:text-sm text-slate-600 mt-1">
              Agar fitur pencatatan jumlah pemeliharaan, sinkronisasi sheet pemeliharaan, dan pengurangan stok otomatis tersimpan di spreadsheet, salin dan perbarui kode di Google Apps Script Anda.
            </p>
          </div>

          <button
            onClick={copyCode}
            className={`px-4 py-2.5 rounded-xl text-xs font-bold transition flex items-center gap-2 shrink-0 ${
              copied
                ? 'bg-emerald-600 text-white'
                : 'bg-blue-600 hover:bg-blue-700 text-white shadow-sm'
            }`}
          >
            {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
            {copied ? 'Kode Berhasil Disalin!' : 'Salin Kode Google Apps Script (Code.gs)'}
          </button>
        </div>

        {/* 4 Langkah Mudah */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-2">
            <span className="w-6 h-6 rounded-full bg-blue-600 text-white font-black text-xs flex items-center justify-center">1</span>
            <h5 className="font-bold text-slate-900 text-xs">Buka Google Sheets</h5>
            <p className="text-[11px] text-slate-600 leading-relaxed">
              Buka spreadsheet database Anda, klik menu <b>Ekstensi</b> (Extensions) &rarr; <b>Apps Script</b>.
            </p>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-2">
            <span className="w-6 h-6 rounded-full bg-blue-600 text-white font-black text-xs flex items-center justify-center">2</span>
            <h5 className="font-bold text-slate-900 text-xs">Tempelkan Kode Baru</h5>
            <p className="text-[11px] text-slate-600 leading-relaxed">
              Hapus semua teks di <code>Code.gs</code>, klik tombol <b>Salin Kode</b> di atas, lalu <b>Paste</b> dan tekan <b>Simpan</b> (Ctrl+S).
            </p>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-2">
            <span className="w-6 h-6 rounded-full bg-blue-600 text-white font-black text-xs flex items-center justify-center">3</span>
            <h5 className="font-bold text-slate-900 text-xs">Deploy Versi Baru</h5>
            <p className="text-[11px] text-slate-600 leading-relaxed">
              Klik <b>Terapkan (Deploy)</b> &rarr; <b>Kelola Penerapan</b> &rarr; Ikon Pensil &rarr; Versi: <b>Baru (New)</b> &rarr; <b>Terapkan</b>.
            </p>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-2">
            <span className="w-6 h-6 rounded-full bg-blue-600 text-white font-black text-xs flex items-center justify-center">4</span>
            <h5 className="font-bold text-slate-900 text-xs">Beri Izin Akses (Authorize)</h5>
            <p className="text-[11px] text-slate-600 leading-relaxed">
              Jika Google meminta izin (Permissions), pilih akun Google Anda lalu klik <b>Allow / Izinkan</b> agar sistem diizinkan.
            </p>
          </div>
        </div>

        {/* Code Preview Frame */}
        <div className="border border-slate-200 rounded-2xl overflow-hidden">
          <div className="bg-slate-800 text-slate-200 px-4 py-2.5 flex items-center justify-between text-xs font-mono">
            <div className="flex items-center gap-2">
              <Code className="w-4 h-4 text-blue-400" />
              <span>google-apps-script/Code.gs (Versi Lengkap + Dukungan Pemeliharaan Multi-Unit & Sinkronisasi Sheet)</span>
            </div>
            <button
              onClick={copyCode}
              className="text-xs text-blue-300 hover:text-white flex items-center gap-1 font-sans font-semibold cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5" /> {copied ? 'Tersalin!' : 'Salin Semua'}
            </button>
          </div>
          <pre className="p-4 bg-slate-900 text-emerald-400 font-mono text-[11px] leading-relaxed max-h-60 overflow-y-auto select-all">
            {googleAppsScriptCode}
          </pre>
        </div>

      </div>

      {/* Skema Kolom Google Sheets */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
        <h4 className="font-bold text-slate-900 text-sm flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          Struktur Kolom Otomatis di Google Sheets:
        </h4>

        <div className="space-y-3 text-xs">
          <div>
            <span className="font-bold text-slate-800 block mb-1">
              Tab 1: <code>PERALATAN</code>
            </span>
            <div className="bg-slate-50 p-3 rounded-xl border font-mono text-[11px] text-slate-700 overflow-x-auto">
              nomor_barang | nama_barang | kategori | kuantitas_total | kuantitas_tersedia | status | lokasi | deskripsi
            </div>
          </div>

          <div>
            <span className="font-bold text-slate-800 block mb-1">
              Tab 2: <code>PEMINJAMAN</code>
            </span>
            <div className="bg-slate-50 p-3 rounded-xl border font-mono text-[11px] text-slate-700 overflow-x-auto">
              id_peminjaman | timestamp | nama_lengkap | email | kejuruan | nomor_barang | nama_barang | jumlah | tgl_pinjam | tgl_kembali | status | link_foto_drive | file_id_drive
            </div>
          </div>

          <div>
            <span className="font-bold text-slate-800 block mb-1">
              Tab 3: <code>PEMELIHARAAN</code>
            </span>
            <div className="bg-slate-50 p-3 rounded-xl border font-mono text-[11px] text-slate-700 overflow-x-auto">
              id_pemeliharaan | nomor_barang | nama_barang | jumlah_rusak | tgl_servis | jenis_perawatan | catatan_kerusakan | teknisi | biaya | status
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}