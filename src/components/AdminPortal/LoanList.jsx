import React, { useState } from 'react';
import { UserCheck, Search, CheckCircle, Clock, AlertTriangle, Phone, User, X, Eye, AlertOctagon, CheckCircle2, Printer, MessageSquare, ExternalLink, FileText } from 'lucide-react';
import BorrowSuccessModal from '../UserPortal/BorrowSuccessModal';

// Helper untuk format URL foto agar selalu bisa ditampilkan baik berupa base64 maupun link Google Drive
function formatPhotoUrl(url) {
  if (!url || typeof url !== 'string') return null;
  const trimmed = url.trim();
  if (!trimmed || trimmed.startsWith('Error')) return null;
  if (trimmed.startsWith('data:image')) return trimmed;
  
  // Jika link Google Drive uc export view atau preview
  const match = trimmed.match(/id=([a-zA-Z0-9_-]+)/) || trimmed.match(/\/d\/([a-zA-Z0-9_-]+)/);
  if (match && match[1]) {
    return `https://drive.google.com/thumbnail?id=${match[1]}&sz=w600`;
  }
  
  return trimmed;
}

// Helper untuk mengecek apakah peminjaman sudah melewati tanggal pengembalian (terlambat)
function checkIsOverdue(returnDateStr, status) {
  if (status === 'Dikembalikan') return false;
  if (!returnDateStr || returnDateStr === '-') return false;

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const returnDate = new Date(returnDateStr);
  returnDate.setHours(0, 0, 0, 0);

  return returnDate < today;
}

// Helper untuk menghitung berapa hari keterlambatan
function getDaysOverdue(returnDateStr) {
  if (!returnDateStr || returnDateStr === '-') return 0;
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const returnDate = new Date(returnDateStr);
  returnDate.setHours(0, 0, 0, 0);

  const diffTime = today - returnDate;
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  return diffDays > 0 ? diffDays : 0;
}

// === TEMPLATE PESAN WHATSAPP FORMAL OTOMATIS ===
const getBorrowWhatsAppText = (loan, loanId, borrowerName, equipmentName, qty, borrowDate, returnDate) => {
  return `Yth. ${borrowerName},

Terima kasih telah melakukan peminjaman peralatan di TIK BBPVP Bandung. Berikut adalah rincian peminjaman Anda:

- *ID Tiket*: 
${loanId}
- *Peralatan*: 
${equipmentName} (${qty} Unit)
- *Tanggal Pinjam*: 
${borrowDate}
- *Batas Pengembalian*: 
${returnDate}

Mohon jaga peralatan dengan baik dan kembalikan tepat waktu sebelum atau pada tanggal pengembalian. 

Salam,
*Admin Inventaris TIK BBPVP Bandung*`;
};

const getOverdueWhatsAppText = (loan, loanId, borrowerName, equipmentName, qty, returnDate, daysOverdue) => {
  return `⚠️ *PERINGATAN KETERLAMBATAN PENGEMBALIAN ALAT*

Yth. ${borrowerName},

Kami informasikan bahwa masa peminjaman peralatan Anda telah melewati batas waktu yang ditentukan (${daysOverdue} hari keterlambatan):

- *ID Tiket*: 
${loanId}
- *Peralatan*: 
${equipmentName} (${qty} Unit)
- *Seharusnya Kembali*: 
${returnDate}

Mohon untuk segera mengembalikan peralatan tersebut ke ruang inventaris TIK BBPVP Bandung hari ini. Terima kasih atas perhatian dan kerja samanya.

Salam,
*Admin Inventaris TIK BBPVP Bandung*`;
};

export default function LoanList({ loans = [], onReturnEquipment }) {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('Semua');
  const [selectedPhoto, setSelectedPhoto] = useState(null);

  // State untuk Cetak / Lihat Bukti Peminjaman (Modal)
  const [selectedLoanForReceipt, setSelectedLoanForReceipt] = useState(null);

  // State Modal Pengembalian & Form Catatan Kondisi
  const [selectedReturnLoan, setSelectedReturnLoan] = useState(null);
  const [returnForm, setReturnForm] = useState({
    condition: 'Baik / Bagus',
    notes: ''
  });

  // Membalik urutan array loans agar data yang baru diinput masuk ke baris paling atas
  const reversedLoans = [...(loans || [])].reverse();

  // Hitung berapa total transaksi yang menunggak / terlambat
  const overdueCount = reversedLoans.filter((loan) => {
    if (!loan) return false;
    const returnDate = loan.tanggal_pengembalian || loan.returnDate || '';
    const statusVal = loan.status || 'Dipinjam';
    return checkIsOverdue(returnDate, statusVal) || statusVal === 'Terlambat';
  }).length;

  // Filter dan mapping data agar aman membaca berbagai variasi nama kolom dari Spreadsheet
  const filteredLoans = reversedLoans.filter((loan) => {
    if (!loan) return false;

    const borrower = (loan.nama_lengkap || loan.borrowerName || '').toLowerCase();
    const loanId = (loan.id_tiket || loan.id || '').toLowerCase();
    const equipment = (loan.peralatan_dipinjam || loan.equipmentName || '').toLowerCase();
    const kejuruan = (loan.kejuruan || loan.major || '').toLowerCase();
    const whatsapp = String(loan.whatsapp || loan.no_whatsapp || loan.email_aktif || loan.email || '').toLowerCase();
    const search = (searchTerm || '').toLowerCase();

    const matchesSearch =
      borrower.includes(search) ||
      loanId.includes(search) ||
      equipment.includes(search) ||
      kejuruan.includes(search) ||
      whatsapp.includes(search);

    const rawStatus = loan.status || 'Dipinjam';
    const returnDate = loan.tanggal_pengembalian || loan.returnDate || '';
    const isAutoTerlambat = checkIsOverdue(returnDate, rawStatus);

    const effectiveStatus = isAutoTerlambat ? 'Terlambat' : rawStatus;

    const matchesStatus = filterStatus === 'Semua' || effectiveStatus === filterStatus;

    return matchesSearch && matchesStatus;
  });

  // Fungsi Membuka Modal Pengembalian
  const handleOpenReturnModal = (loan, loanId, equipmentId, qty) => {
    setSelectedReturnLoan({
      ...loan,
      loanId,
      equipmentId,
      qty
    });
    setReturnForm({
      condition: loan.condition || loan.kondisi_barang || 'Baik / Bagus',
      notes: loan.returnNotes || loan.catatan_pengembalian || ''
    });
  };

  // Fungsi Memproses Konfirmasi Pengembalian
  const handleConfirmReturn = (e) => {
    e.preventDefault();
    if (!selectedReturnLoan) return;

    if (onReturnEquipment) {
      // Memanggil fungsi callback pengembalian dengan menyertakan condition & returnNotes dengan benar
      onReturnEquipment(
        selectedReturnLoan.loanId,
        selectedReturnLoan.equipmentId,
        selectedReturnLoan.qty || 1,
        {
          condition: returnForm.condition,
          kondisi_barang: returnForm.condition, // Menyertakan duplikat key agar terbaca oleh berbagai variasi database/spreadsheet
          returnNotes: returnForm.notes,
          catatan_pengembalian: returnForm.notes,
          returnedAt: new Date().toISOString().split('T')[0]
        }
      );
    }

    setSelectedReturnLoan(null);
  };

  const getStatusBadge = (effectiveStatus, daysOverdue = 0) => {
    switch (effectiveStatus) {
      case 'Dikembalikan':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
            <CheckCircle className="w-3.5 h-3.5" /> Dikembalikan
          </span>
        );
      case 'Terlambat':
        return (
          <div className="flex flex-col items-start gap-0.5">
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-red-100 text-red-800 border border-red-300 animate-pulse">
              <AlertTriangle className="w-3.5 h-3.5 text-red-600" /> Terlambat
            </span>
            {daysOverdue > 0 && (
              <span className="text-[10px] font-extrabold text-red-600 ml-1">
                +{daysOverdue} Hari Lewat Batas
              </span>
            )}
          </div>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-800 border border-amber-200">
            <Clock className="w-3.5 h-3.5" /> Dipinjam
          </span>
        );
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Banner Ringkasan Terlambat (Warning Alert) */}
      {overdueCount > 0 && (
        <div className="bg-red-50 border-l-4 border-red-500 p-4 rounded-xl shadow-xs flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-red-100 rounded-lg text-red-600">
              <AlertOctagon className="w-5 h-5 animate-bounce" />
            </div>
            <div>
              <h4 className="font-bold text-sm text-red-900">
                Peringatan Keterlambatan Pengembalian!
              </h4>
              <p className="text-xs text-red-700">
                Terdapat <strong className="font-extrabold underline">{overdueCount} peminjaman</strong> yang telah melewati batas tanggal pengembalian dan belum dikembalikan.
              </p>
            </div>
          </div>
          <button
            onClick={() => setFilterStatus('Terlambat')}
            className="px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white font-bold text-xs rounded-lg transition shadow-2xs whitespace-nowrap"
          >
            Lihat Yang Terlambat
          </button>
        </div>
      )}

      {/* Top Search & Filter */}
      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="relative flex-1">
          <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
            <Search className="w-4 h-4" />
          </div>
          <input
            type="text"
            placeholder="Cari nama peminjam, ID tiket, WhatsApp, atau peralatan..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-500 shadow-xs"
          />
        </div>

        <div className="flex items-center gap-2">
          {['Semua', 'Dipinjam', 'Terlambat', 'Dikembalikan'].map((st) => (
            <button
              key={st}
              onClick={() => setFilterStatus(st)}
              className={`px-3 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1 ${
                filterStatus === st
                  ? st === 'Terlambat' 
                    ? 'bg-red-600 text-white shadow-xs' 
                    : 'bg-blue-600 text-white shadow-xs'
                  : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
              }`}
            >
              {st}
              {st === 'Terlambat' && overdueCount > 0 && (
                <span className="bg-red-200 text-red-900 text-[10px] px-1.5 py-0.2 rounded-full font-black">
                  {overdueCount}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Loans Table */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider text-[10px] sm:text-xs font-bold border-b border-slate-200">
              <tr>
                <th className="py-3.5 px-4">Foto Wajah</th>
                <th className="py-3.5 px-4">ID & Peminjam</th>
                <th className="py-3.5 px-4">Kejuruan & WhatsApp</th>
                <th className="py-3.5 px-4">Peralatan Dipinjam</th>
                <th className="py-3.5 px-4">Tgl Pinjam & Kembali</th>
                <th className="py-3.5 px-4">Catatan Peminjam</th>
                <th className="py-3.5 px-4">Kondisi Alat</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {filteredLoans.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-slate-400">
                    <UserCheck className="w-10 h-10 mx-auto mb-2 opacity-40" />
                    Belum ada data peminjaman yang cocok.
                  </td>
                </tr>
              ) : (
                filteredLoans.map((loan, idx) => {
                  const loanId = loan.id || loan.id_peminjaman || loan.id_tiket || `TICKET-${idx}`;
                  const borrowerName = loan.nama_lengkap || loan.borrowerName || 'Tanpa Nama';
                  const kejuruan = loan.kejuruan || loan.major || '-';
                  const whatsapp = loan.whatsapp || loan.no_whatsapp || loan.email_aktif || loan.email || '-';
                  let cleanWaNumber = String(whatsapp).replace(/\D/g, '');
                  if (cleanWaNumber.startsWith('0')) {
                    cleanWaNumber = '62' + cleanWaNumber.slice(1);
                  }

                  const equipmentName = loan.nama_barang || loan.peralatan_dipinjam || loan.equipmentName || '-';
                  const equipmentId = loan.nomor_barang || loan.equipmentId || loan.id_peralatan || 'EQ';
                  const qty = Number(loan.jumlah || loan.qty || 1);
                  const borrowDate = loan.tgl_pinjam || loan.tanggal_peminjaman || loan.borrowDate || '-';
                  const returnDate = loan.tgl_kembali || loan.tanggal_pengembalian || loan.returnDate || '-';
                  const rawStatus = loan.status || 'Dipinjam';
                  
                  // Deteksi keterlambatan
                  const isTerlambat = checkIsOverdue(returnDate, rawStatus);
                  const daysOverdue = getDaysOverdue(returnDate);
                  const effectiveStatus = isTerlambat ? 'Terlambat' : rawStatus;

                  const rawPhoto = loan.photoUrl || loan.link_foto_drive || loan.foto || null;
                  const photoUrl = formatPhotoUrl(rawPhoto);

                  // Menangkap catatan peminjaman dari berbagai kemungkinan penamaan key di spreadsheet
                  const borrowNotesVal = loan.catatan || loan.borrowNotes || loan.catatan_peminjaman || '';

                  // Menangkap kondisi alat saat dikembalikan secara akurat
                  const conditionVal = loan.condition || loan.kondisi_barang || 'Baik / Bagus';
                  const notesVal = loan.returnNotes || loan.catatan_pengembalian || '';

                  // Tentukan isi teks otomatis WhatsApp berdasarkan status (Terlambat vs Normal)
                  const waMessage = effectiveStatus === 'Terlambat'
                    ? getOverdueWhatsAppText(loan, loanId, borrowerName, equipmentName, qty, returnDate, daysOverdue)
                    : getBorrowWhatsAppText(loan, loanId, borrowerName, equipmentName, qty, borrowDate, returnDate);

                  const encodedWaUrl = cleanWaNumber 
                    ? `https://api.whatsapp.com/send?phone=${cleanWaNumber}&text=${encodeURIComponent(waMessage)}`
                    : '#';

                  return (
                    <tr 
                      key={loanId + idx} 
                      className={`transition ${
                        effectiveStatus === 'Terlambat' 
                          ? 'bg-red-50/50 hover:bg-red-100/50 border-l-4 border-l-red-500' 
                          : 'hover:bg-slate-50/80'
                      }`}
                    >
                      
                      {/* Foto Wajah Peminjam */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        {photoUrl ? (
                          <div
                            onClick={() => setSelectedPhoto({ ...loan, borrowerName, loanId, photoUrl, kejuruan, equipmentName, whatsapp, borrowNotesVal })}
                            className="relative group cursor-pointer w-12 h-12 rounded-xl overflow-hidden border border-slate-200 shadow-2xs hover:ring-2 hover:ring-blue-500 transition"
                            title="Klik untuk melihat foto"
                          >
                            <img
                              src={photoUrl}
                              alt={borrowerName}
                              className="w-full h-full object-cover group-hover:scale-110 transition duration-200"
                            />
                            <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 flex items-center justify-center text-white transition">
                              <Eye className="w-4 h-4" />
                            </div>
                          </div>
                        ) : (
                          <div className="w-12 h-12 rounded-xl bg-slate-100 flex items-center justify-center text-slate-400">
                            <User className="w-5 h-5" />
                          </div>
                        )}
                      </td>

                      {/* ID & Nama Peminjam */}
                      <td className="py-3.5 px-4">
                        <span className="font-mono text-xs font-bold text-blue-700 block">
                          {loanId}
                        </span>
                        <span className="font-black text-slate-900 text-xs sm:text-sm tracking-wide flex items-center gap-1.5">
                          {borrowerName}
                          {effectiveStatus === 'Terlambat' && (
                            <AlertTriangle className="w-4 h-4 text-red-500 shrink-0" title="Terlambat mengembalikan" />
                          )}
                        </span>
                        <span className="text-[10px] text-slate-400 block">
                          {loan.timestamp || '-'}
                        </span>
                      </td>

                      {/* Kejuruan & Nomor WhatsApp */}
                      <td className="py-3.5 px-4">
                        <span className="inline-block bg-slate-100 text-slate-800 text-[11px] font-bold px-2 py-0.5 rounded-md mb-1">
                          {kejuruan}
                        </span>
                        <div className="flex items-center gap-1 text-[11px] text-emerald-700 font-semibold">
                          <Phone className="w-3 h-3 text-emerald-600" />
                          <span>{whatsapp}</span>
                          {cleanWaNumber && (
                            <a
                              href={encodedWaUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="ml-1 p-0.5 bg-emerald-100 text-emerald-800 rounded hover:bg-emerald-200 transition"
                              title={effectiveStatus === 'Terlambat' ? "Kirim Peringatan WhatsApp Keterlambatan" : "Chat WhatsApp Peminjam"}
                            >
                              <MessageSquare className="w-3 h-3" />
                            </a>
                          )}
                        </div>
                      </td>

                      {/* Peralatan Dipinjam */}
                      <td className="py-3.5 px-4">
                        <span className="font-bold text-slate-900 block">
                          {equipmentName}
                        </span>
                        <div className="text-[11px] text-slate-500 flex items-center gap-1.5 mt-0.5">
                          <span className="font-mono text-blue-600 bg-blue-50 px-1 rounded font-semibold">
                            {equipmentId}
                          </span>
                          <span>•</span>
                          <span className="font-semibold text-slate-700">
                            {qty} Unit
                          </span>
                        </div>
                      </td>

                      {/* Tanggal Pinjam & Kembali */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="text-xs">
                          <span className="text-slate-400">Pinjam: </span>
                          <span className="font-semibold text-slate-800">{borrowDate}</span>
                        </div>
                        <div className="text-xs mt-0.5">
                          <span className="text-slate-400">Kembali: </span>
                          <span className={`font-bold ${effectiveStatus === 'Terlambat' ? 'text-red-600 underline' : 'text-slate-800'}`}>
                            {returnDate}
                          </span>
                        </div>
                      </td>

                      {/* Catatan Peminjam */}
                      <td className="py-3.5 px-4 max-w-xs">
                        {borrowNotesVal ? (
                          <div className="flex items-start gap-1.5 text-xs text-slate-700 bg-blue-50/60 p-2 rounded-xl border border-blue-100">
                            <FileText className="w-3.5 h-3.5 text-blue-500 shrink-0 mt-0.5" />
                            <p className="italic">"{borrowNotesVal}"</p>
                          </div>
                        ) : (
                          <span className="text-slate-400 italic text-[11px]">-</span>
                        )}
                      </td>

                      {/* Kondisi Alat (Saat Pengembalian / Status) */}
                      <td className="py-3.5 px-4 max-w-xs">
                        {effectiveStatus === 'Dikembalikan' ? (
                          <div className="space-y-1">
                            <span className={`inline-block text-[10px] font-bold px-2 py-0.5 rounded-md ${
                              conditionVal === 'Rusak Berat'
                                ? 'bg-rose-100 text-rose-800 border border-rose-200'
                                : conditionVal === 'Rusak Ringan'
                                ? 'bg-amber-100 text-amber-800 border border-amber-200'
                                : 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                            }`}>
                              {conditionVal}
                            </span>
                            {notesVal && (
                              <p className="text-[11px] text-slate-600 italic line-clamp-2">
                                "{notesVal}"
                              </p>
                            )}
                          </div>
                        ) : (
                          <div>
                            <span className="text-slate-400 italic text-xs block">Sedang Dipakai</span>
                          </div>
                        )}
                      </td>

                      {/* Status */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        {getStatusBadge(effectiveStatus, daysOverdue)}
                      </td>

                      {/* AKSI: Tombol Bukti (Printer) & Konfirmasi Kembali */}
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          
                          {/* Tombol Cetak/Lihat Bukti Peminjaman */}
                          <button
                            type="button"
                            onClick={() => setSelectedLoanForReceipt({
                              ...loan,
                              id: loanId,
                              borrowerName,
                              kejuruan,
                              whatsapp,
                              equipmentName,
                              qty,
                              borrowDate,
                              returnDate,
                              photoUrl,
                              borrowNotes: borrowNotesVal,
                              status: rawStatus
                            })}
                            className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-bold transition border border-slate-300 flex items-center gap-1"
                            title="Cetak / Lihat Surat Bukti Peminjaman"
                          >
                            <Printer className="w-3.5 h-3.5 text-slate-600" /> Bukti
                          </button>

                          {effectiveStatus !== 'Dikembalikan' ? (
                            <button
                              onClick={() => handleOpenReturnModal(loan, loanId, equipmentId, qty)}
                              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-white rounded-lg text-xs font-bold shadow-xs transition transform active:scale-95 ${
                                effectiveStatus === 'Terlambat' 
                                  ? 'bg-red-600 hover:bg-red-700 ring-2 ring-red-300' 
                                  : 'bg-emerald-600 hover:bg-emerald-700'
                              }`}
                            >
                              <CheckCircle className="w-3.5 h-3.5" /> Konfirmasi Kembali
                            </button>
                          ) : (
                            <div className="inline-flex items-center gap-1.5">
                              <span className="text-xs font-semibold text-slate-400 italic">
                                Selesai
                              </span>
                              <button
                                type="button"
                                onClick={() => handleOpenReturnModal(loan, loanId, equipmentId, qty)}
                                className="px-2 py-1 text-[11px] font-bold text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg border border-blue-200 transition"
                                title="Ubah atau sesuaikan kondisi pengembalian alat"
                              >
                                Ubah Kondisi
                              </button>
                            </div>
                          )}

                        </div>
                      </td>

                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Popup Bukti Peminjaman Cetak Ulang saat Admin Klik 'Bukti' */}
      {selectedLoanForReceipt && (
        <BorrowSuccessModal
          loanData={selectedLoanForReceipt}
          onClose={() => setSelectedLoanForReceipt(null)}
        />
      )}

      {/* Modal Catat Kondisi Barang Saat Pengembalian */}
      {selectedReturnLoan && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-md w-full shadow-2xl border border-slate-200 p-6 relative">
            
            <button
              onClick={() => setSelectedReturnLoan(null)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-700 p-1"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2 mb-4">
              <div className="p-2 bg-emerald-50 text-emerald-600 rounded-xl">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-slate-900 text-base">Konfirmasi Pengembalian Barang</h3>
                <p className="text-xs text-slate-500">Periksa fisik peralatan yang dikembalikan oleh peminjam</p>
              </div>
            </div>

            <form onSubmit={handleConfirmReturn} className="space-y-4 text-xs sm:text-sm">
              
              {/* Info Ringkas Peminjam */}
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-200/80 text-xs space-y-1">
                <div>Peminjam: <b className="text-slate-900">{selectedReturnLoan.nama_lengkap || selectedReturnLoan.borrowerName}</b></div>
                <div>WhatsApp: <b className="text-emerald-700">{selectedReturnLoan.whatsapp || selectedReturnLoan.no_whatsapp || selectedReturnLoan.email}</b></div>
                <div>Barang: <b className="text-blue-700">{selectedReturnLoan.peralatan_dipinjam || selectedReturnLoan.equipmentName}</b> ({selectedReturnLoan.qty || 1} Unit)</div>
                {(selectedReturnLoan.catatan || selectedReturnLoan.borrowNotes) && (
                  <div className="mt-2 pt-2 border-t border-slate-200">
                    <span className="font-semibold text-slate-600">Catatan Peminjam:</span>
                    <p className="italic text-slate-700">"{selectedReturnLoan.catatan || selectedReturnLoan.borrowNotes}"</p>
                  </div>
                )}
              </div>

              {/* Pilihan Kondisi Fisik Barang */}
              <div>
                <label className="block font-bold text-slate-700 mb-1.5">
                  Kondisi Peralatan Saat Dikembalikan <span className="text-red-500">*</span>
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { label: 'Baik / Bagus', color: 'emerald' },
                    { label: 'Rusak Ringan', color: 'amber' },
                    { label: 'Rusak Berat', color: 'rose' }
                  ].map((cond) => (
                    <button
                      key={cond.label}
                      type="button"
                      onClick={() => setReturnForm({ ...returnForm, condition: cond.label })}
                      className={`p-2 rounded-xl border text-xs font-bold transition text-center ${
                        returnForm.condition === cond.label
                          ? cond.color === 'emerald'
                            ? 'bg-emerald-50 border-emerald-500 text-emerald-900 ring-2 ring-emerald-200'
                            : cond.color === 'amber'
                            ? 'bg-amber-50 border-amber-500 text-amber-900 ring-2 ring-amber-200'
                            : 'bg-rose-50 border-rose-500 text-rose-900 ring-2 ring-rose-200'
                          : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      {cond.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Catatan / Keluhan Penggunaan */}
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Catatan Kelayakan / Keluhan Alat
                </label>
                <textarea
                  rows={3}
                  placeholder="Contoh: Kondisi bersih & lengkap, atau Tombol power agak keras setelah dipakai..."
                  value={returnForm.notes}
                  onChange={(e) => setReturnForm({ ...returnForm, notes: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-blue-100"
                />
              </div>

              {/* Tombol Simpan */}
              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedReturnLoan(null)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-xl font-bold text-xs"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-2xs transition"
                >
                  Simpan & Kembalikan Stok
                </button>
              </div>

            </form>

          </div>
        </div>
      )}

      {/* Modal Zoom Foto Wajah */}
      {selectedPhoto && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-sm w-full shadow-2xl border border-slate-200 p-6 relative">
            <button
              onClick={() => setSelectedPhoto(null)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-700 p-1"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="text-center">
              <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">
                Verifikasi Foto Wajah Peminjam
              </span>
              <h4 className="font-black text-slate-900 text-base mt-1">
                {selectedPhoto.borrowerName}
              </h4>
              <p className="text-xs text-blue-700 font-mono mb-4">
                Tiket: {selectedPhoto.loanId}
              </p>

              <div className="w-56 h-56 mx-auto rounded-2xl overflow-hidden border-2 border-slate-200 shadow-md mb-4 bg-slate-100">
                <img
                  src={selectedPhoto.photoUrl}
                  alt={selectedPhoto.borrowerName}
                  className="w-full h-full object-cover"
                />
              </div>

              <div className="text-left text-xs bg-slate-50 p-3 rounded-xl border border-slate-200/80 space-y-1 text-slate-600">
                <p><b>Kejuruan:</b> {selectedPhoto.kejuruan}</p>
                <p><b>WhatsApp:</b> <span className="text-emerald-700 font-semibold">{selectedPhoto.whatsapp}</span></p>
                <p><b>Peralatan:</b> {selectedPhoto.equipmentName}</p>
                {selectedPhoto.borrowNotesVal && (
                  <p><b>Catatan Peminjam:</b> <span className="italic">"{selectedPhoto.borrowNotesVal}"</span></p>
                )}
                <p><b>Status:</b> <span className="text-emerald-700 font-mono font-bold">Terhubung</span></p>
              </div>

              <button
                onClick={() => setSelectedPhoto(null)}
                className="w-full mt-4 py-2.5 bg-slate-800 hover:bg-slate-900 text-white font-bold text-xs rounded-xl transition"
              >
                Tutup Pratinjau
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}