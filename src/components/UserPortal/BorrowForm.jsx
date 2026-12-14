import React, { useState, useRef, useEffect } from 'react';
import {
  Phone, Calendar, User, BookOpen, Layers, AlertCircle, ShieldAlert,
  Sparkles, Send, FileText, Clock, UserCheck, CheckCircle2,
  AlertTriangle, Minus, Plus, Info, ChevronDown, Check, GraduationCap
} from 'lucide-react';
import CameraCapture from '../CameraCapture';
import { KEJURUAN_LIST } from '../../data/mockData';
import { getEquipmentConditionInfo } from '../../utils/equipmentHelper';

export default function BorrowForm({
  equipmentList = [],
  loans = [],
  maintenanceList = [],
  masterUsers = [],
  masterInstructors = [],
  onBorrowSubmit
}) {
  const todayStr = new Date().toISOString().split('T')[0];
  
  // Hitung tanggal pengembalian default (+3 hari)
  const defaultReturn = new Date();
  defaultReturn.setDate(defaultReturn.getDate() + 3);
  const defaultReturnStr = defaultReturn.toISOString().split('T')[0];

  const [formData, setFormData] = useState({
    borrowerName: '',
    whatsapp: '', 
    kejuruan: '',
    equipmentId: '',
    equipmentName: '',
    qty: 1,
    borrowDate: todayStr,
    returnDate: defaultReturnStr,
    borrowNotes: '', 
    photoUrl: null
  });

  // State Tambahan untuk Mode Peminjaman (1 Hari vs Berhari-hari)
  const [borrowMode, setBorrowMode] = useState('daily'); // 'daily' atau 'multi'
  const [startTime, setStartTime] = useState('08:00');
  const [endTime, setEndTime] = useState('16:00');

  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [kejuruanLainnya, setKejuruanLainnya] = useState(''); 
  const [showSuggestions, setShowSuggestions] = useState(false);
  const suggestionBoxRef = useRef(null);

  // Tutup dropdown autocomplete saat klik di luar
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (suggestionBoxRef.current && !suggestionBoxRef.current.contains(e.target)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Filter daftar peralatan: langsung tampilkan semua barang yang stoknya tersedia (> 0)
  const filteredEquipment = (equipmentList || []).filter((item) => {
    const stock = Number(item.availableQty ?? item.available ?? item.kuantitas_tersedia ?? 0);
    return stock > 0;
  });

  // Normalisasi string untuk pencocokan case-insensitive & trim spasi
  const normalizeText = (text) => String(text || '').trim().toLowerCase();

  // Cek apakah borrowerName saat ini cocok dengan DATA_USER atau DATA_INSTRUKTUR
  const matchedUser = masterUsers.find(
    (u) =>
      normalizeText(u.nama) === normalizeText(formData.borrowerName) ||
      normalizeText(u.nama_lengkap) === normalizeText(formData.borrowerName)
  );

  const matchedInstructor = masterInstructors.find(
    (i) =>
      normalizeText(i.nama_lengkap) === normalizeText(formData.borrowerName) ||
      normalizeText(i.nama) === normalizeText(formData.borrowerName)
  );

  const isRegisteredUser = Boolean(matchedUser);
  const isRegisteredInstructor = Boolean(matchedInstructor);

  // Daftar gabungan untuk autocomplete
  const allSuggestions = [
    ...masterUsers.map((u) => ({
      type: 'user',
      name: (u.nama || u.nama_lengkap || '').toUpperCase(),
      dept: u.program_pelatihan || u.kejuruan || '',
      kelas: u.kelas,
      batch: u.batch,
      tahun: u.tahun,
      raw: u
    })),
    ...masterInstructors.map((i) => ({
      type: 'instructor',
      name: (i.nama_lengkap || i.nama || '').toUpperCase(),
      dept: i.kejuruan || i.program_pelatihan || 'Instruktur Pengajar',
      raw: i
    }))
  ];

  // Filter saran nama berdasarkan apa yang diketik
  const filteredSuggestions = allSuggestions.filter((item) => {
    if (!formData.borrowerName) return true;
    const q = normalizeText(formData.borrowerName);
    return normalizeText(item.name).includes(q) || normalizeText(item.dept).includes(q);
  });

  // Fungsi menerapkan auto-fill ketika user peserta dipilih
  const applyUserData = (user) => {
    const canonicalName = (user.nama || user.nama_lengkap || '').toUpperCase();
    const dept = user.program_pelatihan || user.kejuruan || '';
    const details = [];
    if (user.kelas) details.push(`Kelas: ${user.kelas}`);
    if (user.batch) details.push(`Batch: ${user.batch}`);
    if (user.tahun) details.push(`Tahun: ${user.tahun}`);

    setFormData((prev) => ({
      ...prev,
      borrowerName: canonicalName,
      kejuruan: dept,
      borrowNotes: details.length > 0 ? details.join('; ') : '',
      whatsapp: prev.whatsapp || user.whatsapp || user.kontak || user.no_hp || ''
    }));
    setKejuruanLainnya('');
    setShowSuggestions(false);
    if (errors.borrowerName) setErrors((prev) => ({ ...prev, borrowerName: null }));
    if (errors.kejuruan) setErrors((prev) => ({ ...prev, kejuruan: null }));
  };

  // Fungsi menerapkan auto-fill ketika instruktur dipilih
  const applyInstructorData = (instructor) => {
    const canonicalName = (instructor.nama_lengkap || instructor.nama || '').toUpperCase();
    const dept = (instructor.kejuruan || instructor.program_pelatihan || '').trim();
    
    // Pencocokan fleksibel (case-insensitive) dengan daftar kejuruan
    const matchedKejuruan = KEJURUAN_LIST.find(
      (k) => k.trim().toLowerCase() === dept.toLowerCase()
    );

    if (matchedKejuruan) {
      setFormData((prev) => ({
        ...prev,
        borrowerName: canonicalName,
        kejuruan: matchedKejuruan,
        borrowNotes: 'Status: Instruktur Pengajar BBPVP Bandung',
        whatsapp: prev.whatsapp || instructor.whatsapp || instructor.kontak || instructor.no_hp || ''
      }));
      setKejuruanLainnya('');
    } else {
      setFormData((prev) => ({
        ...prev,
        borrowerName: canonicalName,
        kejuruan: dept ? 'Lainnya' : '',
        borrowNotes: 'Status: Instruktur Pengajar BBPVP Bandung',
        whatsapp: prev.whatsapp || instructor.whatsapp || instructor.kontak || instructor.no_hp || ''
      }));
      setKejuruanLainnya(dept || '');
    }

    setShowSuggestions(false);
    if (errors.borrowerName) setErrors((prev) => ({ ...prev, borrowerName: null }));
    if (errors.kejuruan) setErrors((prev) => ({ ...prev, kejuruan: null }));
  };

  // Handle Nama Input & Auto-Fill otomatis saat user mengetik
  const handleNameChange = (e) => {
    const rawVal = e.target.value;
    const uppercaseValue = rawVal.toUpperCase();
    const norm = normalizeText(rawVal);

    // Cek apakah persis cocok dengan DATA_USER atau DATA_INSTRUKTUR
    const foundUser = masterUsers.find(
      (u) => normalizeText(u.nama) === norm || normalizeText(u.nama_lengkap) === norm
    );
    const foundInstructor = masterInstructors.find(
      (i) => normalizeText(i.nama_lengkap) === norm || normalizeText(i.nama) === norm
    );

    if (foundUser) {
      applyUserData(foundUser);
    } else if (foundInstructor) {
      applyInstructorData(foundInstructor);
    } else {
      setFormData((prev) => ({ 
        ...prev, 
        borrowerName: uppercaseValue,
        kejuruan: '',
        borrowNotes: ''
      }));
      setKejuruanLainnya('');
    }

    setShowSuggestions(true);
    if (errors.borrowerName) {
      setErrors((prev) => ({ ...prev, borrowerName: null }));
    }
  };

  // Helper formatting & validasi nomor WhatsApp
  const formatWhatsAppNumber = (number) => {
    let clean = number.replace(/\D/g, ''); 
    if (clean.startsWith('0')) {
      clean = '62' + clean.slice(1); 
    }
    return clean;
  };

  const validateWhatsApp = (number) => {
    const cleanNum = number.replace(/\D/g, '');
    const waRegex = /^(628|08)\d{8,12}$/;
    return waRegex.test(cleanNum);
  };

  const handleWhatsAppChange = (e) => {
    const rawValue = e.target.value;
    setFormData((prev) => ({ ...prev, whatsapp: rawValue }));
    if (errors.whatsapp) {
      setErrors((prev) => ({ ...prev, whatsapp: null }));
    }
  };

  const handleEquipmentChange = (e) => {
    const selectedId = e.target.value;
    const item = (equipmentList || []).find((eq) => String(eq.id) === String(selectedId));
    setFormData((prev) => ({
      ...prev,
      equipmentId: selectedId,
      equipmentName: item ? item.name : '',
      qty: 1
    }));
    if (errors.equipmentId) {
      setErrors((prev) => ({ ...prev, equipmentId: null }));
    }
  };

  const handleSelectEquipmentItem = (item) => {
    if (!item) return;
    setFormData((prev) => ({
      ...prev,
      equipmentId: item.id,
      equipmentName: item.name,
      qty: 1
    }));
    if (errors.equipmentId) {
      setErrors((prev) => ({ ...prev, equipmentId: null }));
    }
  };

  const selectedItem = (equipmentList || []).find((eq) => String(eq.id) === String(formData.equipmentId));
  const selectedItemStock = Number(selectedItem?.availableQty ?? selectedItem?.available ?? selectedItem?.kuantitas_tersedia ?? 0);
  const selectedCondInfo = selectedItem ? getEquipmentConditionInfo(selectedItem, loans, maintenanceList) : null;

  const validateForm = () => {
    const newErrors = {};

    if (!formData.borrowerName.trim()) {
      newErrors.borrowerName = 'Nama lengkap wajib diisi.';
    } else if (formData.borrowerName !== formData.borrowerName.toUpperCase()) {
      newErrors.borrowerName = 'Nama lengkap harus menggunakan HURUF BESAR SEMUA (KAPITAL).';
    }

    if (!formData.whatsapp.trim()) {
      newErrors.whatsapp = 'Nomor WhatsApp aktif wajib diisi.';
    } else if (!validateWhatsApp(formData.whatsapp)) {
      newErrors.whatsapp = 'Nomor WhatsApp tidak valid. Gunakan format contoh: 081234567890 atau 6281234567890.';
    }

    if (!formData.kejuruan) {
      newErrors.kejuruan = 'Pilih kejuruan / jurusan Anda.';
    } else if (formData.kejuruan === 'Lainnya' && !kejuruanLainnya.trim()) {
      newErrors.kejuruan = 'Silakan tulis nama kejuruan / jurusan Anda.';
    }

    if (!formData.equipmentId) {
      newErrors.equipmentId = 'Silakan pilih barang yang ingin dipinjam dari database.';
    } else if (formData.qty > selectedItemStock) {
      newErrors.equipmentId = `Jumlah pinjam melebihi stok yang tersedia (${selectedItemStock} unit).`;
    }

    if (!formData.borrowDate) {
      newErrors.borrowDate = 'Tanggal peminjaman wajib diisi.';
    }

    if (borrowMode === 'multi') {
      if (!formData.returnDate) {
        newErrors.returnDate = 'Tanggal pengembalian wajib diisi.';
      } else if (formData.returnDate < formData.borrowDate) {
        newErrors.returnDate = 'Tanggal pengembalian tidak boleh sebelum tanggal peminjaman.';
      }
    }

    if (!formData.photoUrl) {
      newErrors.photoUrl = 'Wajib mengunggah foto wajah untuk verifikasi.';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) {
      return;
    }

    setIsSubmitting(true);

    const formattedWA = formatWhatsAppNumber(formData.whatsapp);
    const generatedId = `PJ-${new Date().getFullYear()}${String(new Date().getMonth() + 1).padStart(2, '0')}-${Math.floor(100 + Math.random() * 900)}`;
    const timestampStr = new Date().toLocaleString('id-ID');

    const finalKejuruan = formData.kejuruan === 'Lainnya'
      ? `Lainnya: ${kejuruanLainnya.trim()}`
      : formData.kejuruan;

    const finalReturnDate = borrowMode === 'daily' ? formData.borrowDate : formData.returnDate;
    
    // Perbaikan string template tanpa baris terpotong
    const timeInfo = borrowMode === 'daily' 
      ? ` (Jam ${startTime} - ${endTime} WIB)` 
      : ' (Peminjaman Multi-Hari)';

    const newLoanData = {
      ...formData,
      returnDate: finalReturnDate,
      catatan: `${formData.borrowNotes}${timeInfo}`.trim(), 
      borrowNotes: `${formData.borrowNotes}${timeInfo}`.trim(),
      whatsapp: formattedWA,
      email: formattedWA, 
      kejuruan: finalKejuruan,
      id: generatedId,
      timestamp: timestampStr,
      status: 'Dipinjam',
      driveFileId: `DRIVE-${Date.now()}`
    };

    try {
      if (onBorrowSubmit) {
        await onBorrowSubmit(newLoanData);
      }
    } catch (error) {
      console.error("Gagal mengirim data peminjaman:", error);
      alert("Terjadi kesalahan saat memproses peminjaman. Silakan coba lagi.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm p-6 sm:p-8">
      
      {/* Header Form */}
      <div className="border-b border-slate-100 pb-6 mb-6">
        <div className="inline-flex items-center gap-2 px-3 py-1 bg-blue-50 text-blue-700 rounded-full text-xs font-semibold mb-2">
          <Sparkles className="w-3.5 h-3.5" /> Sinkronisasi Database Spreadsheet
        </div>
        <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
          Formulir Peminjaman Peralatan
        </h2>
        <p className="text-sm text-slate-500 mt-1">
          Harap melengkapi identitas peminjam dengan benar. Notifikasi otomatis akan dikirim ke WhatsApp aktif Anda dan foto wajah disimpan ke Google Drive.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        
        {/* Section 1: Identitas Peminjam */}
        <div className="space-y-4">
          <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
            1. <User className="w-3.5 h-3.5 text-blue-500" /> Identitas Peminjam
          </h3>

          {/* Nama Lengkap dengan Autocomplete Interaktif dari Spreadsheet */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-sm font-bold text-slate-800">
                Nama Lengkap Peminjam <span className="text-red-500">*</span>
              </label>
              <span className="text-[11px] font-bold text-blue-700 bg-blue-50 px-2.5 py-0.5 rounded-full border border-blue-200/80 flex items-center gap-1">
                <Sparkles className="w-3 h-3 text-blue-600" /> TERHUBUNG DATABASE
              </span>
            </div>

            <div className="relative" ref={suggestionBoxRef}>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <User className="w-4 h-4" />
                </div>
                <input
                  type="text"
                  autoComplete="off"
                  value={formData.borrowerName}
                  onChange={handleNameChange}
                  onFocus={() => setShowSuggestions(true)}
                  placeholder="Ketik atau pilih nama dari database (contoh: ADITYA)..."
                  className={`w-full pl-10 pr-10 py-3 bg-slate-50 border rounded-xl font-bold text-slate-900 text-sm tracking-wide transition focus:outline-none focus:ring-2 ${
                    errors.borrowerName
                      ? 'border-red-400 focus:ring-red-200 bg-red-50/20'
                      : isRegisteredUser
                      ? 'border-emerald-400 focus:ring-emerald-100 bg-emerald-50/10'
                      : isRegisteredInstructor
                      ? 'border-blue-400 focus:ring-blue-100 bg-blue-50/10'
                      : 'border-slate-200 focus:border-blue-500 focus:ring-blue-100'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowSuggestions((prev) => !prev)}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-700"
                  title="Lihat daftar nama"
                >
                  <ChevronDown className={`w-4 h-4 transition-transform ${showSuggestions ? 'rotate-180' : ''}`} />
                </button>
              </div>

              {/* Dropdown Menu Interaktif: Langsung Klik Nama & Terisi Otomatis */}
              {showSuggestions && (
                <div className="absolute z-30 left-0 right-0 mt-1.5 bg-white border border-slate-200 rounded-2xl shadow-xl max-h-60 overflow-y-auto p-1.5 space-y-1">
                  <div className="px-3 py-1.5 text-[11px] font-bold text-slate-400 uppercase tracking-wider flex items-center justify-between border-b border-slate-100">
                    <span>Pilih Nama (Tersimpan di Spreadsheet)</span>
                    <span className="text-blue-600 font-semibold">{filteredSuggestions.length} Data</span>
                  </div>

                  {filteredSuggestions.length === 0 ? (
                    <div className="p-3 text-center text-xs text-slate-500">
                      Nama tidak ditemukan di database. Anda tetap dapat mengetik manual.
                    </div>
                  ) : (
                    filteredSuggestions.map((item, idx) => (
                      <button
                        key={`sug-${idx}`}
                        type="button"
                        onClick={() => {
                          if (item.type === 'user') {
                            applyUserData(item.raw);
                          } else {
                            applyInstructorData(item.raw);
                          }
                        }}
                        className="w-full text-left px-3 py-2.5 hover:bg-blue-50/80 rounded-xl transition flex items-center justify-between group"
                      >
                        <div className="space-y-0.5">
                          <div className="font-black text-xs sm:text-sm text-slate-900 group-hover:text-blue-700 flex items-center gap-1.5">
                            <span>{item.name}</span>
                            {item.type === 'user' ? (
                              <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                                Peserta
                              </span>
                            ) : (
                              <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-blue-100 text-blue-800 border border-blue-200">
                                Instruktur
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-slate-500 group-hover:text-blue-600">
                            {item.dept}
                            {item.kelas && ` • Kelas ${item.kelas}`}
                            {item.batch && ` • Batch ${item.batch}`}
                            {item.tahun && ` (${item.tahun})`}
                          </div>
                        </div>
                        <span className="text-blue-600 font-bold text-xs opacity-0 group-hover:opacity-100 transition">
                          Pilih ➔
                        </span>
                      </button>
                    ))
                  )}
                </div>
              )}
            </div>

            {/* Banner Verifikasi Otomatis untuk Peserta */}
            {matchedUser && (
              <div className="mt-2.5 p-3 bg-emerald-50 border border-emerald-200 rounded-2xl flex items-center justify-between text-xs animate-in fade-in duration-200">
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-xl bg-emerald-600 text-white flex items-center justify-center font-black shrink-0">
                    <Check className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="font-black text-emerald-950">
                      Peserta Terverifikasi: {formData.borrowerName}
                    </p>
                    <p className="text-emerald-700 text-[11px] font-medium mt-0.5">
                      Program: <b>{matchedUser.program_pelatihan}</b>
                      {matchedUser.kelas ? ` • Kelas ${matchedUser.kelas}` : ''}
                      {matchedUser.batch ? ` • Batch ${matchedUser.batch}` : ''}
                      {matchedUser.tahun ? ` (${matchedUser.tahun})` : ''}
                    </p>
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-emerald-200/80 text-emerald-900 font-black text-[10px] shrink-0 border border-emerald-300">
                  OTOMATIS
                </span>
              </div>
            )}

            {/* Banner Verifikasi Otomatis untuk Instruktur */}
            {matchedInstructor && (
              <div className="mt-2.5 p-3 bg-blue-50 border border-blue-200 rounded-2xl flex items-center justify-between text-xs animate-in fade-in duration-200">
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-xl bg-blue-600 text-white flex items-center justify-center font-black shrink-0">
                    <Check className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="font-black text-blue-950">
                      Instruktur Terverifikasi: {formData.borrowerName}
                    </p>
                    <p className="text-blue-700 text-[11px] font-medium mt-0.5">
                      Bidang Kejuruan: <b>{matchedInstructor.kejuruan || 'Instruktur Pengajar'}</b>
                    </p>
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-blue-200/80 text-blue-900 font-black text-[10px] shrink-0 border border-blue-300">
                  INSTRUKTUR
                </span>
              </div>
            )}

            {errors.borrowerName && (
              <p className="text-xs text-red-600 mt-1.5 flex items-center gap-1 font-medium">
                <AlertCircle className="w-3.5 h-3.5" /> {errors.borrowerName}
              </p>
            )}
            {!matchedUser && !matchedInstructor && (
              <p className="text-[11px] text-slate-500 mt-1">
                Ketik atau pilih nama dari database spreadsheet. Data kejuruan & kelas akan terisi secara otomatis.
              </p>
            )}
          </div>

          {/* Nomor WhatsApp */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-sm font-bold text-slate-800">
                Nomor WhatsApp <span className="text-red-500">*</span>
              </label>
              <span className="text-[11px] font-medium text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 flex items-center gap-1">
                <Phone className="w-3 h-3" /> Notifikasi WhatsApp Aktif
              </span>
            </div>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                <Phone className="w-4 h-4" />
              </div>
              <input
                type="tel"
                value={formData.whatsapp}
                onChange={handleWhatsAppChange}
                placeholder="Contoh: 081234567890"
                className={`w-full pl-10 pr-4 py-3 bg-slate-50 border rounded-xl text-slate-900 text-sm transition focus:outline-none focus:ring-2 ${
                  errors.whatsapp
                    ? 'border-red-400 focus:ring-red-200 bg-red-50/20'
                    : 'border-slate-200 focus:border-blue-500 focus:ring-blue-100'
                }`}
              />
            </div>
            {errors.whatsapp && (
              <p className="text-xs text-red-600 mt-1 flex items-center gap-1 font-medium">
                <AlertCircle className="w-3.5 h-3.5" /> {errors.whatsapp}
              </p>
            )}
            <p className="text-[11px] text-slate-500 mt-1">
              Pastikan nomor terhubung ke akun WhatsApp aktif untuk menerima instruksi & notifikasi peminjaman.
            </p>
          </div>

          {/* Kejuruan (Terkunci jika Peserta, Dropdown Aktif dengan Opsi "Lainnya" jika Instruktur/Manual) */}
          <div>
            <label className="block text-sm font-bold text-slate-800 mb-1.5">
              Program pelatihan / kejuruan / bidang <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                <BookOpen className="w-4 h-4" />
              </div>

              {isRegisteredUser ? (
                // Jika terdaftar sebagai PESERTA (DATA_USER), input dikunci (readonly)
                <div className="relative">
                  <input
                    type="text"
                    value={formData.kejuruan}
                    readOnly
                    className="w-full pl-10 pr-28 py-3 bg-emerald-50/70 border border-emerald-300 rounded-xl font-bold text-emerald-950 text-sm cursor-not-allowed shadow-2xs"
                  />
                  <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
                    <span className="text-[10px] font-black uppercase tracking-wider text-emerald-800 bg-emerald-200/90 px-2 py-0.5 rounded-md border border-emerald-300">
                      Terkunci Otomatis
                    </span>
                  </div>
                </div>
              ) : (
                // Jika INSTRUKTUR atau manual, tampilkan dropdown pilihan kejuruan lengkap dengan opsi "Lainnya"
                <select
                  value={formData.kejuruan}
                  onChange={(e) => {
                    const val = e.target.value;
                    setFormData((prev) => ({ ...prev, kejuruan: val }));
                    if (val !== 'Lainnya') setKejuruanLainnya('');
                    if (errors.kejuruan) setErrors((prev) => ({ ...prev, kejuruan: null }));
                  }}
                  className={`w-full pl-10 pr-4 py-3 bg-slate-50 border rounded-xl text-slate-900 text-sm transition focus:outline-none focus:ring-2 ${
                    errors.kejuruan
                      ? 'border-red-400 focus:ring-red-200 bg-red-50/20'
                      : 'border-slate-200 focus:border-blue-500 focus:ring-blue-100'
                  }`}
                >
                  <option value="">-- Pilih Program Pelatihan / Kejuruan --</option>
                  {KEJURUAN_LIST.filter(j => j.toLowerCase() !== 'lainnya').map((jurusan, idx) => (
                    <option key={idx} value={jurusan}>
                      {jurusan}
                    </option>
                  ))}
                  <option value="Lainnya">Lainnya (Tulis Manual)</option>
                </select>
              )}
            </div>

            {isRegisteredUser && (
              <p className="text-[11px] text-emerald-700 font-semibold mt-1 flex items-center gap-1">
                <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" /> Kejuruan otomatis terisi & terkunci sesuai data peserta di sheet DATA_USER.
              </p>
            )}

            {isRegisteredInstructor && (
              <p className="text-[11px] text-blue-700 font-semibold mt-1 flex items-center gap-1">
                <Check className="w-3.5 h-3.5 text-blue-600 shrink-0" /> Terdeteksi sebagai Instruktur. Kejuruan otomatis terisi dari sheet DATA_INSTRUKTUR.
              </p>
            )}

            {formData.kejuruan === 'Lainnya' && !isRegisteredUser && (
              <div className="mt-3">
                <label className="block text-xs font-bold text-slate-600 mb-1.5">
                  Tulis nama kejuruan / jurusan Anda <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                    <User className="w-4 h-4" />
                  </div>
                  <input
                    type="text"
                    value={kejuruanLainnya}
                    onChange={(e) => {
                      setKejuruanLainnya(e.target.value);
                      if (errors.kejuruan) setErrors((prev) => ({ ...prev, kejuruan: null }));
                    }}
                    placeholder="Contoh: Teknik Mesin, Desain Grafis, Akuntansi, dll."
                    className={`w-full pl-10 pr-4 py-3 bg-blue-50/50 border rounded-xl text-slate-900 text-sm transition focus:outline-none focus:ring-2 ${
                      errors.kejuruan && formData.kejuruan === 'Lainnya'
                        ? 'border-red-400 focus:ring-red-200 bg-red-50/20'
                        : 'border-blue-200 focus:border-blue-500 focus:ring-blue-100'
                    }`}
                  />
                </div>
              </div>
            )}

            {errors.kejuruan && (
              <p className="text-xs text-red-600 mt-1 flex items-center gap-1 font-medium">
                <AlertCircle className="w-3.5 h-3.5" /> {errors.kejuruan}
              </p>
            )}
          </div>

        </div>

        {/* Section 2: Informasi Peralatan & Waktu Peminjaman */}
        <div className="space-y-4 pt-4 border-t border-slate-100">
          <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
            <Layers className="w-3.5 h-3.5 text-blue-500" /> 2. Pilih Peralatan & Waktu Peminjaman
          </h3>

          {/* Dropdown Pemilihan Barang dengan Indikator Kondisi */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-sm font-bold text-slate-800">
                Daftar Seluruh Peralatan Tersedia <span className="text-red-500">*</span>
              </label>
              <span className="text-[11px] text-slate-500 font-semibold">
                {filteredEquipment.length} peralatan tersedia
              </span>
            </div>
            <div className="relative">
              <select
                value={formData.equipmentId}
                onChange={handleEquipmentChange}
                className={`w-full px-4 py-3 bg-slate-50 border rounded-xl text-slate-900 text-sm font-medium transition focus:outline-none focus:ring-2 ${
                  errors.equipmentId
                    ? 'border-red-400 focus:ring-red-200 bg-red-50/20'
                    : 'border-slate-200 focus:border-blue-500 focus:ring-blue-100'
                }`}
              >
                <option value="">-- Pilih Barang dari Database --</option>
                {filteredEquipment.map((item) => {
                  const stock = Number(item.availableQty ?? item.available ?? item.kuantitas_tersedia ?? 0);
                  const condInfo = getEquipmentConditionInfo(item, loans, maintenanceList);
                  
                  let condTag = '';
                  if (condInfo.hasPartialDamage) {
                    if (condInfo.heavyDamagedUnits > 0 && condInfo.lightDamagedUnits > 0) {
                      condTag = `• 🟢 ${condInfo.goodUnits} Baik, 🟡 ${condInfo.lightDamagedUnits} Rusak Ringan, 🔴 ${condInfo.heavyDamagedUnits} Rusak Berat`;
                    } else if (condInfo.heavyDamagedUnits > 0) {
                      condTag = `• 🟢 ${condInfo.goodUnits} Baik, 🔴 ${condInfo.heavyDamagedUnits} Rusak Berat`;
                    } else {
                      condTag = `• 🟢 ${condInfo.goodUnits} Baik, 🟡 ${condInfo.lightDamagedUnits} Rusak Ringan`;
                    }
                  } else if (condInfo.isFullyDamaged) {
                    const iconCond = condInfo.isHeavyDamaged ? '🔴' : '🟡';
                    condTag = `• ${iconCond} Kondisi: ${condInfo.condition}`;
                  } else {
                    condTag = `• 🟢 Kondisi: Baik / Bagus`;
                  }

                  return (
                    <option key={item.id} value={item.id}>
                      [{item.id}] {item.name} — Stok: {stock} unit {condTag} {item.location ? `(${item.location})` : ''}
                    </option>
                  );
                })}
              </select>
            </div>
            {errors.equipmentId && (
              <p className="text-xs text-red-600 mt-1 flex items-center gap-1 font-medium">
                <AlertCircle className="w-3.5 h-3.5" /> {errors.equipmentId}
              </p>
            )}
          </div>

          {/* Kartu Detail Barang Terpilih: Menampilkan Tulisan Kondisi Baik/Rusak yang Jelas & Rapi (Tanpa Wadah Gambar) */}
          {selectedItem && (
            <div className="p-4 sm:p-5 bg-gradient-to-br from-blue-50/80 to-slate-50 border border-blue-200 rounded-2xl shadow-xs space-y-3.5">
              {/* Baris Atas: Nama Barang, ID, Lokasi, Stok, dan Stepper Jumlah Pinjam */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-blue-100 pb-3">
                <div>
                  <h4 className="font-black text-slate-900 text-base sm:text-lg tracking-tight">
                    {selectedItem.name}
                  </h4>
                  <div className="flex flex-wrap items-center gap-2 mt-1 text-xs text-slate-600">
                    <span className="bg-white px-2.5 py-0.5 rounded-lg font-mono font-bold text-blue-700 border border-blue-200 shadow-2xs">
                      ID: {selectedItem.id}
                    </span>
                    {selectedItem.location && (
                      <span className="bg-white px-2 py-0.5 rounded-lg border border-slate-200">
                        Lokasi: <b>{selectedItem.location}</b>
                      </span>
                    )}
                    <span className="bg-emerald-50 text-emerald-800 px-2 py-0.5 rounded-lg border border-emerald-200 font-semibold">
                      Sisa Stok: <b>{selectedItemStock} Unit</b>
                      {selectedCondInfo.hasPartialDamage && (
                        <span className="ml-1 text-[11px] font-medium text-slate-600">
                          ({selectedCondInfo.goodUnits} Baik, {selectedCondInfo.damagedUnits} Rusak)
                        </span>
                      )}
                    </span>
                  </div>
                </div>

                {/* Pengatur Jumlah Unit Yang Dipinjam */}
                <div className="flex items-center gap-2 bg-white px-3 py-1.5 rounded-xl border border-blue-200 shadow-xs self-start sm:self-auto">
                  <span className="text-xs font-bold text-slate-600">Jumlah:</span>
                  <button
                    type="button"
                    onClick={() => setFormData((prev) => ({ ...prev, qty: Math.max(1, prev.qty - 1) }))}
                    disabled={formData.qty <= 1}
                    className="w-7 h-7 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center justify-center disabled:opacity-40 transition font-bold"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <input
                    type="number"
                    min={1}
                    max={selectedItemStock > 0 ? selectedItemStock : 1}
                    value={formData.qty}
                    onChange={(e) => {
                      const val = parseInt(e.target.value) || 1;
                      setFormData((prev) => ({ ...prev, qty: val > selectedItemStock ? selectedItemStock : val }));
                    }}
                    className="w-12 bg-transparent text-center font-black text-blue-800 text-sm focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setFormData((prev) => ({ ...prev, qty: Math.min(selectedItemStock, prev.qty + 1) }))}
                    disabled={formData.qty >= selectedItemStock}
                    className="w-7 h-7 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center justify-center disabled:opacity-40 transition font-bold"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Status Kondisi Fisik Barang: Mendukung Partial (Sebagian Baik, Sebagian Rusak) atau Penuh */}
              {selectedCondInfo.hasPartialDamage ? (
                <div className="p-3.5 bg-gradient-to-r from-emerald-50/80 to-amber-50/80 border border-amber-200 rounded-xl space-y-2">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5">
                    <div className="flex items-center gap-2 text-slate-900 font-bold text-xs sm:text-sm">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>Kondisi Fisik: {selectedCondInfo.goodUnits} Unit Baik (Siap Pakai), {selectedCondInfo.damagedUnits} Unit Berkendala</span>
                    </div>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-black text-[10px] border border-emerald-300">
                        {selectedCondInfo.goodUnits} NORMAL & SIAP PAKAI
                      </span>
                      {selectedCondInfo.lightDamagedUnits > 0 && (
                        <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 font-black text-[10px] border border-amber-300">
                          {selectedCondInfo.lightDamagedUnits} RUSAK RINGAN
                        </span>
                      )}
                      {selectedCondInfo.heavyDamagedUnits > 0 && (
                        <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-900 font-black text-[10px] border border-rose-300">
                          {selectedCondInfo.heavyDamagedUnits} RUSAK BERAT
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="text-xs text-slate-700 leading-relaxed space-y-1">
                    <p>
                      Sebanyak <b>{selectedCondInfo.goodUnits} unit</b> dalam kondisi prima dan siap digunakan. Terdapat <b>{selectedCondInfo.damagedUnits} unit</b> yang mengalami kendala fisik.
                    </p>
                    {formData.qty <= selectedCondInfo.goodUnits ? (
                      <p className="text-emerald-700 font-semibold flex items-center gap-1">
                        ✔ Jumlah yang Anda pinjam ({formData.qty} unit) dialokasikan dari unit yang berkondisi <b>BAIK & LAYAK PAKAI</b>.
                      </p>
                    ) : (
                      <p className="text-amber-800 font-semibold flex items-center gap-1">
                        ⚠️ Jumlah yang dipinjam ({formData.qty} unit) melebihi stok unit baik ({selectedCondInfo.goodUnits} unit), sehingga mencakup unit yang mengalami kendala fisik.
                      </p>
                    )}
                  </div>
                  {selectedCondInfo.notes && (
                    <div className="text-xs bg-white/90 p-2.5 rounded-lg border border-amber-200 text-amber-900 mt-1">
                      <b>Catatan Kendala Fisik ({selectedCondInfo.damagedUnits} Unit):</b> {selectedCondInfo.notes}
                    </div>
                  )}
                </div>
              ) : selectedCondInfo.isHeavyDamaged ? (
                <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-xl space-y-1">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-rose-800 font-bold text-xs sm:text-sm">
                      <ShieldAlert className="w-4 h-4 text-rose-600 shrink-0" />
                      <span>Kondisi Fisik: Rusak Berat</span>
                    </div>
                    <span className="px-2.5 py-0.5 rounded-full bg-rose-200 text-rose-900 font-black text-[10px]">
                      RUSAK BERAT
                    </span>
                  </div>
                  <p className="text-xs text-rose-700 leading-relaxed">
                    🚨 <b>Peringatan:</b> Barang ini terdata mengalami kerusakan berat. Harap pertimbangkan sebelum meminjam dan koordinasikan dengan petugas lab/teknisi.
                  </p>
                  {selectedCondInfo.notes && (
                    <div className="text-xs bg-white/80 p-2.5 rounded-lg border border-rose-200 text-rose-900 mt-1">
                      <b>Catatan Kerusakan:</b> {selectedCondInfo.notes}
                    </div>
                  )}
                </div>
              ) : selectedCondInfo.isLightDamaged ? (
                <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-xl space-y-1">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-amber-900 font-bold text-xs sm:text-sm">
                      <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                      <span>Kondisi Fisik: Rusak Ringan</span>
                    </div>
                    <span className="px-2.5 py-0.5 rounded-full bg-amber-200 text-amber-900 font-black text-[10px]">
                      RUSAK RINGAN
                    </span>
                  </div>
                  <p className="text-xs text-amber-800 leading-relaxed">
                    ⚠️ <b>Perhatian:</b> Peralatan ini terdata mengalami kendala fisik ringan. Silakan periksa kelayakan fisik saat serah terima alat.
                  </p>
                  {selectedCondInfo.notes && (
                    <div className="text-xs bg-white/80 p-2.5 rounded-lg border border-amber-200 text-amber-900 mt-1">
                      <b>Catatan Kelayakan / Kondisi:</b> {selectedCondInfo.notes}
                    </div>
                  )}
                </div>
              ) : (
                <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-xl space-y-1">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-emerald-900 font-bold text-xs sm:text-sm">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>Kondisi Fisik: Baik / Bagus (Layak Pakai)</span>
                    </div>
                    <span className="px-2.5 py-0.5 rounded-full bg-emerald-200 text-emerald-900 font-black text-[10px]">
                      NORMAL & SIAP PAKAI
                    </span>
                  </div>
                  <p className="text-xs text-emerald-700 leading-relaxed">
                    ✔ Peralatan dalam kondisi prima, berfungsi normal, dan siap digunakan untuk kegiatan praktikum.
                  </p>
                  {selectedCondInfo.notes && (
                    <div className="text-xs bg-white/80 p-2.5 rounded-lg border border-emerald-200 text-emerald-900 mt-1">
                      <b>Keterangan:</b> {selectedCondInfo.notes}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}



          <div className="pt-2">
            <label className="block text-sm font-bold text-slate-800 mb-2">
              Jenis Durasi Peminjaman <span className="text-red-500">*</span>
            </label>
            <div className="grid grid-cols-2 gap-3 mb-4">
              <button
                type="button"
                onClick={() => setBorrowMode('daily')}
                className={`py-2.5 px-4 rounded-xl text-xs sm:text-sm font-bold border transition flex items-center justify-center gap-2 ${
                  borrowMode === 'daily'
                    ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                    : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                }`}
              >
                <Clock className="w-4 h-4" /> 1 Hari (Jam Tertentu)
              </button>
              <button
                type="button"
                onClick={() => setBorrowMode('multi')}
                className={`py-2.5 px-4 rounded-xl text-xs sm:text-sm font-bold border transition flex items-center justify-center gap-2 ${
                  borrowMode === 'multi'
                    ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                    : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                }`}
              >
                <Calendar className="w-4 h-4" /> Berhari-hari (Multi-Hari)
              </button>
            </div>

            {borrowMode === 'daily' ? (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-4 bg-slate-50 border border-slate-200 rounded-2xl">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Tanggal Peminjaman *</label>
                  <input
                    type="date"
                    value={formData.borrowDate}
                    onChange={(e) => setFormData((prev) => ({ ...prev, borrowDate: e.target.value }))}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Jam Mulai *</label>
                  <input
                    type="time"
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Jam Selesai *</label>
                  <input
                    type="time"
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-100"
                  />
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 bg-slate-50 border border-slate-200 rounded-2xl">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Tanggal Peminjaman *</label>
                  <input
                    type="date"
                    value={formData.borrowDate}
                    onChange={(e) => setFormData((prev) => ({ ...prev, borrowDate: e.target.value }))}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Tanggal Pengembalian *</label>
                  <input
                    type="date"
                    min={formData.borrowDate}
                    value={formData.returnDate}
                    onChange={(e) => setFormData((prev) => ({ ...prev, returnDate: e.target.value }))}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-100"
                  />
                  {errors.returnDate && (
                    <p className="text-[11px] text-red-600 mt-1 font-medium">{errors.returnDate}</p>
                  )}
                </div>
              </div>
            )}
          </div>

        </div>

        {/* Section 3: Catatan / Keperluan Peminjaman */}
        <div className="pt-4 border-t border-slate-100">
          <div className="flex items-center justify-between mb-1.5">
            <label className="block text-sm font-bold text-slate-800 flex items-center gap-1.5">
              <FileText className="w-4 h-4 text-blue-500" /> Catatan Kondisi Alat Yang Dipinjam
            </label>
            <span className="text-[11px] font-semibold text-slate-400 bg-slate-100 px-2 py-0.5 rounded">
              Opsional
            </span>
          </div>
          <textarea
            rows={3}
            value={formData.borrowNotes}
            onChange={(e) => setFormData((prev) => ({ ...prev, borrowNotes: e.target.value }))}
            placeholder="Contoh: Digunakan untuk praktikum di Lab 2, atau Catatan: Membutuhkan kabel ekstensi tambahan jika ada..."
            className="w-full p-3.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-500 transition"
          />
        </div>

        {/* Section 4: Verifikasi Foto Wajah (Upload Only) */}
        <div className="pt-4 border-t border-slate-100">
          <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5 mb-3">
            3. Verifikasi Foto Wajah <span className="text-red-500">WAJIB</span>
          </h3>
          <CameraCapture
            currentPhoto={formData.photoUrl}
            onPhotoCaptured={(photoData) => {
              setFormData((prev) => ({ ...prev, photoUrl: photoData }));
              if (errors.photoUrl) setErrors((prev) => ({ ...prev, photoUrl: null }));
            }}
          />
          {errors.photoUrl && (
            <p className="text-xs text-red-600 mt-2 flex items-center gap-1 font-medium">
              <AlertCircle className="w-3.5 h-3.5" /> {errors.photoUrl}
            </p>
          )}
        </div>

        {/* Persetujuan & Terms */}
        <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200/80 text-xs text-slate-600 flex items-start gap-2.5">
          <ShieldAlert className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold text-slate-800">Ketentuan Peminjam:</p>
            <ul className="list-disc pl-4 space-y-0.5 mt-1 text-[11px] text-slate-500">
              <li>Peminjam wajib menjaga kondisi peralatan tetap utuh dan berfungsi normal.</li>
              <li>Pengembalian barang wajib tepat waktu sesuai tanggal rencana kembali.</li>
              <li>Data peminjaman & foto wajah otomatis tersimpan ke Spreadsheet & Google Drive sekolah.</li>
            </ul>
          </div>
        </div>

        {/* Tombol Submit */}
        <div className="pt-2">
          <button
            type="submit"
            disabled={isSubmitting}
            className={`w-full py-3.5 px-6 rounded-2xl font-bold text-white shadow-lg transition duration-200 flex items-center justify-center gap-2 ${
              isSubmitting
                ? 'bg-blue-400 cursor-not-allowed'
                : 'bg-blue-600 hover:bg-blue-700 shadow-blue-600/30 hover:shadow-blue-600/40 transform active:scale-[0.99]'
            }`}
          >
            {isSubmitting ? (
              <>
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                <span>Memproses Data & Mengunggah ke Spreadsheet...</span>
              </>
            ) : (
              <>
                <Send className="w-4 h-4" />
                <span>Kirim Permohonan Peminjaman</span>
              </>
            )}
          </button>
        </div>

      </form>
    </div>
  );
}

