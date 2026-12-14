import React, { useState } from 'react';
import { CheckCircle2, QrCode, Phone, Printer, X, User, ShieldCheck, FileText, AlertTriangle, MessageSquare, ExternalLink } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';

// Helper untuk format URL foto agar selalu bisa ditampilkan
function formatPhotoUrl(url) {
  if (!url || typeof url !== 'string') return null;
  const trimmed = url.trim();
  if (!trimmed || trimmed.startsWith('Error')) return null;
  if (trimmed.startsWith('data:image')) return trimmed;
  
  // Jika berupa link Google Drive thumbnail
  const match = trimmed.match(/id=([a-zA-Z0-9_-]+)/) || trimmed.match(/\/d\/([a-zA-Z0-9_-]+)/);
  if (match && match[1]) {
    return `https://drive.google.com/thumbnail?id=${match[1]}&sz=w600`;
  }
  
  return trimmed;
}

export default function BorrowSuccessModal({ loanData, onClose }) {
  const [activeTab, setActiveTab] = useState('receipt'); // 'receipt' or 'whatsapp'

  if (!loanData) return null;

  // Pemetaan properti agar kompatibel dari berbagai sumber data (Form Peminjam maupun Tabel Admin)
  const id = loanData.id || loanData.id_peminjaman || loanData.id_tiket || 'PJ-000';
  const borrowerName = loanData.borrowerName || loanData.nama_lengkap || 'Peminjam';
  const kejuruan = loanData.kejuruan || loanData.major || '-';
  const whatsapp = loanData.whatsapp || loanData.no_whatsapp || loanData.email_aktif || loanData.email || '-';
  const equipmentName = loanData.equipmentName || loanData.peralatan_dipinjam || loanData.nama_barang || '-';
  const equipmentId = loanData.equipmentId || loanData.nomor_barang || loanData.id_peralatan || 'EQ';
  const qty = Number(loanData.qty || loanData.jumlah || 1);
  const borrowDate = loanData.borrowDate || loanData.tgl_pinjam || loanData.tanggal_peminjaman || '-';
  const returnDate = loanData.returnDate || loanData.tgl_kembali || loanData.tanggal_pengembalian || '-';
  const timestamp = loanData.timestamp || new Date().toLocaleString('id-ID');
  
  // Menangkap catatan dari berbagai macam kemungkinan nama key properti
  const borrowNotes = loanData.borrowNotes || loanData.catatan || loanData.catatan_peminjaman || loanData.notes || '';
  
  const driveFileId = loanData.driveFileId || loanData.link_foto_drive || 'Drive-Uploaded-OK';

  const rawPhoto = loanData.photoUrl || loanData.link_foto_drive || loanData.foto || null;
  const photoUrl = formatPhotoUrl(rawPhoto);

  // Sanitasi nomor WA untuk link wa.me
  const cleanWaNumber = String(whatsapp).replace(/\D/g, '');

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white rounded-3xl max-w-xl w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-slate-200 animate-modal-pop relative">
        
        {/* Header Modal */}
        <div className="bg-gradient-to-r from-emerald-600 to-teal-700 p-6 text-white text-center relative rounded-t-3xl overflow-hidden">
          
          {/* Partikel Confetti Halus (Efek Keberhasilan) */}
          {[
            { tx: '-42px', ty: '-38px', rot: '45deg', bg: 'bg-emerald-300', size: 'w-2 h-2 rounded-full' },
            { tx: '40px', ty: '-35px', rot: '-60deg', bg: 'bg-teal-200', size: 'w-2.5 h-1.5 rounded-sm' },
            { tx: '-50px', ty: '12px', rot: '90deg', bg: 'bg-amber-300', size: 'w-2 h-2 rounded-full' },
            { tx: '52px', ty: '10px', rot: '-45deg', bg: 'bg-cyan-300', size: 'w-2 h-2 rounded-sm' },
            { tx: '-24px', ty: '-52px', rot: '120deg', bg: 'bg-lime-300', size: 'w-1.5 h-3 rounded-full' },
            { tx: '28px', ty: '-50px', rot: '-90deg', bg: 'bg-yellow-300', size: 'w-2 h-2 rounded-full' },
            { tx: '0px', ty: '-55px', rot: '30deg', bg: 'bg-emerald-200', size: 'w-2 h-2 rounded-sm' }
          ].map((c, i) => (
            <span
              key={i}
              className={`absolute top-1/4 left-1/2 pointer-events-none animate-confetti ${c.bg} ${c.size}`}
              style={{
                '--tx': c.tx,
                '--ty': c.ty,
                '--rot': c.rot,
                animationDelay: `${i * 45}ms`
              }}
            />
          ))}

          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-1.5 rounded-full bg-white/20 hover:bg-white/30 text-white transition cursor-pointer active:scale-90"
          >
            <X className="w-5 h-5" />
          </button>

          {/* Animated SVG Checkmark */}
          <div className="relative w-16 h-16 mx-auto mb-3 flex items-center justify-center">
            <div className="absolute inset-0 bg-white/20 rounded-full animate-ping opacity-25 pointer-events-none" />
            <div className="w-16 h-16 bg-white/20 backdrop-blur-xs rounded-full p-2.5 ring-4 ring-white/30 flex items-center justify-center relative z-10 shadow-lg">
              <svg className="w-full h-full" viewBox="0 0 52 52">
                <circle
                  cx="26"
                  cy="26"
                  r="23"
                  fill="none"
                  stroke="white"
                  strokeWidth="3.5"
                  style={{
                    strokeDasharray: 166,
                    strokeDashoffset: 166,
                    animation: 'checkStrokeAnim 0.45s ease-out forwards'
                  }}
                />
                <path
                  fill="none"
                  stroke="white"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M14 27l8 8 16-16"
                  style={{
                    strokeDasharray: 48,
                    strokeDashoffset: 48,
                    animation: 'checkTickAnim 0.3s ease-out 0.35s forwards'
                  }}
                />
              </svg>
            </div>
          </div>

          <h3 className="text-xl sm:text-2xl font-black">
            Surat & Bukti Peminjaman Alat
          </h3>
          <p className="text-emerald-100 text-xs sm:text-sm mt-1 max-w-md mx-auto">
            Data tersimpan di <b>Google Sheets</b>, foto wajah di <b>Google Drive</b>, dan notifikasi konfirmasi dikirim via <b>WhatsApp</b>.
          </p>

          {/* Sub Navigation */}
          <div className="flex justify-center gap-2 mt-4">
            <button
              onClick={() => setActiveTab('receipt')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
                activeTab === 'receipt'
                  ? 'bg-white text-emerald-800 shadow'
                  : 'bg-emerald-800/60 text-white hover:bg-emerald-800/80'
              }`}
            >
              <QrCode className="w-3.5 h-3.5" /> Bukti Peminjaman (QR)
            </button>
            <button
              onClick={() => setActiveTab('whatsapp')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
                activeTab === 'whatsapp'
                  ? 'bg-white text-emerald-800 shadow'
                  : 'bg-emerald-800/60 text-white hover:bg-emerald-800/80'
              }`}
            >
              <MessageSquare className="w-3.5 h-3.5" /> Pratinjau Pesan WhatsApp
            </button>
          </div>
        </div>

        {/* Tab 1: Bukti Peminjaman Digital (Receipt) */}
        {activeTab === 'receipt' && (
          <div className="p-6 space-y-6">
            
            {/* Kartu Struk Peminjaman */}
            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-5 relative overflow-hidden">
              
              <div className="flex flex-col sm:flex-row items-center justify-between gap-4 border-b border-dashed border-slate-300 pb-4">
                <div>
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                    ID Transaksi
                  </span>
                  <p className="font-mono text-lg font-bold text-blue-700">
                    {id}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    Waktu: {timestamp}
                  </p>
                </div>

                {/* QR Code */}
                <div className="p-2 bg-white rounded-xl border border-slate-200 shadow-xs flex flex-col items-center">
                  <QRCodeSVG
                    value={`ID:${id}|NAMA:${borrowerName}|BARANG:${equipmentId}|KEMBALI:${returnDate}`}
                    size={80}
                  />
                  <span className="text-[9px] font-mono text-slate-400 mt-1">Scan Verifikasi</span>
                </div>
              </div>

              {/* Rincian Peminjam & Barang */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 py-4 text-xs">
                <div>
                  <span className="text-slate-400 block font-medium">Nama Peminjam:</span>
                  <span className="font-extrabold text-slate-900">{borrowerName}</span>
                </div>

                <div>
                  <span className="text-slate-400 block font-medium">Kejuruan:</span>
                  <span className="font-bold text-slate-800">{kejuruan}</span>
                </div>

                <div>
                  <span className="text-slate-400 block font-medium">Nomor WhatsApp Peminjam:</span>
                  <span className="font-bold text-emerald-700 flex items-center gap-1">
                    <Phone className="w-3 h-3" /> {whatsapp}
                  </span>
                </div>

                <div>
                  <span className="text-slate-400 block font-medium">Barang Dipinjam:</span>
                  <span className="font-bold text-blue-800 block">
                    [{equipmentId}] {equipmentName} ({qty} unit)
                  </span>
                  {(loanData.condition || loanData.kondisi_barang) && (
                    <span className="inline-block mt-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-100 text-blue-800 border border-blue-200">
                      Kondisi: {loanData.condition || loanData.kondisi_barang}
                    </span>
                  )}
                </div>

                <div>
                  <span className="text-slate-400 block font-medium">Tgl Peminjaman:</span>
                  <span className="font-bold text-slate-800">{borrowDate}</span>
                </div>

                <div>
                  <span className="text-slate-400 block font-medium">Tgl Batas Kembali:</span>
                  <span className="font-bold text-red-600">{returnDate}</span>
                </div>
              </div>

              {/* Rincian Catatan Keperluan Peminjaman (Jika Ada) */}
              {borrowNotes && (
                <div className="mb-3 p-3 bg-blue-50/70 border border-blue-200/80 rounded-xl text-xs">
                  <span className="text-[11px] font-bold text-blue-900 flex items-center gap-1 mb-0.5">
                    <FileText className="w-3.5 h-3.5 text-blue-600" /> Catatan / Keperluan Peminjaman:
                  </span>
                  <p className="text-slate-700 italic">"{borrowNotes}"</p>
                </div>
              )}

              {/* Foto Wajah & Status Drive */}
              <div className="mt-2 pt-3 border-t border-slate-200 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  {photoUrl ? (
                    <img
                      src={photoUrl}
                      alt="Foto Peminjam"
                      className="w-12 h-12 rounded-xl object-cover border border-emerald-400 shadow-xs"
                    />
                  ) : (
                    <div className="w-12 h-12 rounded-xl bg-slate-200 flex items-center justify-center text-slate-400">
                      <User className="w-6 h-6" />
                    </div>
                  )}
                  <div>
                    <span className="text-[11px] font-bold text-emerald-700 flex items-center gap-1">
                      <ShieldCheck className="w-3.5 h-3.5" /> Foto Wajah Terverifikasi
                    </span>
                    <span className="text-[10px] text-slate-500 font-mono">
                      Google Drive: {driveFileId}
                    </span>
                  </div>
                </div>

                <span className="px-2.5 py-1 bg-amber-100 text-amber-800 text-[11px] font-bold rounded-lg border border-amber-200">
                  Status: Dipinjam
                </span>
              </div>

            </div>

            {/* Catatan Penting */}
            <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 text-xs text-amber-900 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <span>
                Simpan atau cetak bukti ini. Tunjukkan barcode/QR Code ini kepada petugas lab saat mengambil dan mengembalikan peralatan.
              </span>
            </div>

            {/* Aksi */}
            <div className="flex items-center gap-3">
              <button
                onClick={handlePrint}
                className="flex-1 py-3 px-4 bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold rounded-xl flex items-center justify-center gap-2 transition"
              >
                <Printer className="w-4 h-4" /> Cetak Tanda Terima
              </button>
              <button
                onClick={onClose}
                className="flex-1 py-3 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl transition"
              >
                Selesai & Tutup
              </button>
            </div>

          </div>
        )}

        {/* Tab 2: Simulasi Notifikasi Masuk ke WhatsApp */}
        {activeTab === 'whatsapp' && (
          <div className="p-6 space-y-4">
            <div className="bg-emerald-50 p-2.5 rounded-xl text-xs text-emerald-800 flex items-center justify-between border border-emerald-200">
              <div className="flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>
                  Notifikasi otomatis dikirim ke nomor <b>+{whatsapp}</b>
                </span>
              </div>
              {cleanWaNumber && (
                <a
                  href={`https://wa.me/${cleanWaNumber}?text=Halo%20${encodeURIComponent(borrowerName)},%20berikut%20bukti%20peminjaman%20alat%20ID:%20${id}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold px-2.5 py-1 rounded-lg transition"
                >
                  <ExternalLink className="w-3 h-3" /> Buka WA
                </a>
              )}
            </div>

            {/* Mock WhatsApp Client Frame */}
            <div className="border border-slate-300 rounded-2xl overflow-hidden shadow-sm bg-[#efeae2]">
              <div className="bg-[#075e54] text-white p-3 flex items-center gap-3 text-xs">
                <div className="w-8 h-8 rounded-full bg-slate-200 text-slate-700 flex items-center justify-center font-bold">
                  BBPVP
                </div>
                <div>
                  <p className="font-bold text-sm leading-tight">BBPVP Bandung Inventaris</p>
                  <p className="text-[10px] text-emerald-200">Akun Resmi Layanan Peralatan</p>
                </div>
              </div>

              {/* Chat Bubble Container */}
              <div className="p-4 space-y-3 text-xs">
                <div className="bg-white p-3.5 rounded-2xl rounded-tl-none shadow-xs max-w-[90%] text-slate-800 leading-relaxed space-y-2 border border-slate-200/60">
                  <p>Halo *{borrowerName}*,</p>
                  <p>
                    Permohonan peminjaman peralatan Anda telah *BERHASIL DICATAT* di sistem inventaris peralatan BBPVP Bandung.
                  </p>

                  <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200 text-[11px] space-y-1 font-mono">
                    <p>📌 *ID Tiket:* {id}</p>
                    <p>🎓 *Kejuruan:* {kejuruan}</p>
                    <p>🛠️ *Barang:* {equipmentName} ({equipmentId})</p>
                    <p>📦 *Jumlah:* {qty} unit</p>
                    <p>📅 *Tgl Pinjam:* {borrowDate}</p>
                    <p className="text-red-600 font-bold">⏰ *Batas Kembali:* {returnDate}</p>
                    {borrowNotes && <p>📝 *Catatan:* {borrowNotes}</p>}
                    <p>🖼️ *Foto Wajah:* Terverifikasi</p>
                  </div>

                  <p className="text-[11px] text-slate-500 italic">
                    Harap tunjukkan bukti ini atau scan QR Code saat mengambil/pengembalian barang.
                  </p>
                  <div className="text-[9px] text-slate-400 text-right">
                    {timestamp.split(',')[1] || 'Baru saja'} ✓✓
                  </div>
                </div>
              </div>
            </div>

            <div className="pt-2">
              <button
                onClick={onClose}
                className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl transition shadow-md shadow-emerald-600/20"
              >
                Tutup & Kembali
              </button>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}