import React, { useState, useEffect, useCallback } from 'react';
import Navbar from './components/Navbar';
import BorrowForm from './components/UserPortal/BorrowForm';
import BorrowSuccessModal from './components/UserPortal/BorrowSuccessModal';
import AdminDashboard from './components/AdminPortal/AdminDashboard';
import AdminLogin from './components/AdminPortal/AdminLogin';
import { Package, Shield, UserCheck, Sparkles, CheckCircle, Info, LogOut, BellRing, RefreshCw, Wifi, WifiOff, Loader2 } from 'lucide-react';
import { getMaintenanceStatusCategory, MAINTENANCE_STATUS } from './utils/maintenanceHelper';
import {
  getEquipmentImageUrl,
  getEquipmentConditionInfo,
  saveEquipmentImageToStorage,
  saveEquipmentConditionToStorage,
  saveLoanReturnConditionToStorage,
  getStoredLoanReturnConditions,
  saveReturnedLoanStatusToStorage,
  getStoredReturnedLoans
} from './utils/equipmentHelper';
import { INITIAL_USERS, INITIAL_INSTRUCTORS } from './data/mockData';


// === URL APPS SCRIPT WEB APP TERBARU ===
const SPREADSHEET_URL = "https://script.google.com/macros/s/AKfycby4m9M48Nv0mvjVpwl0S-4LWyRiB8LZ1f-giu_WnHMfE2D_LyFNEi-v46FpuGuKAXe81g/exec";

// Fungsi API untuk mengambil semua data dari Google Sheets
async function fetchAllDataFromApi() {
  const response = await fetch(`${SPREADSHEET_URL}?action=getAll`);
  const data = await response.json();
  return data;
}

// Helper untuk mengirim POST request ke Apps Script
async function apiCallHelper(action, payload) {
  const response = await fetch(SPREADSHEET_URL, {
    method: 'POST',
    redirect: 'follow',
    headers: {
      'Content-Type': 'text/plain;charset=utf-8',
    },
    body: JSON.stringify({ action, ...payload }),
  });
  return await response.json();
}

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error("ErrorBoundary caught error:", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="p-8 max-w-lg mx-auto my-12 bg-white rounded-3xl border border-red-200 shadow-xl text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-red-100 text-red-600 flex items-center justify-center mx-auto font-black text-xl">
            ⚠️
          </div>
          <h3 className="font-black text-slate-900 text-lg">Halaman Dimuat Ulang</h3>
          <p className="text-xs text-slate-500 leading-relaxed">
            Terjadi pembaruan data sistem. Silakan klik tombol di bawah untuk menyegarkan tampilan.
          </p>
          <button
            onClick={() => {
              this.setState({ hasError: false, error: null });
              window.location.reload();
            }}
            className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl transition shadow-md shadow-blue-500/20"
          >
            Segarkan Halaman (Refresh)
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  const [activePortal, setActivePortal] = useState('user'); // 'user' or 'admin'
  const [equipmentList, setEquipmentList] = useState([]);
  const [loans, setLoans] = useState([]);
  const [maintenanceList, setMaintenanceList] = useState([]);
  
  // === Master Data User & Instruktur dari Sheets ===
  const [masterUsers, setMasterUsers] = useState(INITIAL_USERS);
  const [masterInstructors, setMasterInstructors] = useState(INITIAL_INSTRUCTORS);

  const [successModalData, setSuccessModalData] = useState(null);

  // === Status Koneksi Spreadsheet ===
  const [isLoading, setIsLoading] = useState(true);
  const [isOnline, setIsOnline] = useState(false);
  const [syncError, setSyncError] = useState(null);
  const [isSaving, setIsSaving] = useState(false);

  // Admin Auth State
  const [isAdminLoggedIn, setIsAdminLoggedIn] = useState(() => {
    return localStorage.getItem('silentara_admin_logged') === 'true';
  });
  const [adminUser, setAdminUser] = useState(() => {
    const saved = localStorage.getItem('silentara_admin_user');
    return saved ? JSON.parse(saved) : null;
  });

  const [notificationToast, setNotificationToast] = useState(null);

  // === Toast Helper ===
  const showToast = (title, message, type = 'info') => {
    setNotificationToast({ title, message, type });
    setTimeout(() => setNotificationToast(null), 5000);
  };

  // === LOAD DATA DARI SPREADSHEET ===
  const loadDataFromSpreadsheet = useCallback(async () => {
    setIsLoading(true);
    setSyncError(null);
    try {
      const data = await fetchAllDataFromApi();
      const rawEqList = Array.isArray(data.equipment) ? data.equipment : [];
      
      const fetchedUsers = Array.isArray(data.users) && data.users.length > 0 ? data.users : INITIAL_USERS;
      const fetchedInstructors = Array.isArray(data.instructors) && data.instructors.length > 0 ? data.instructors : INITIAL_INSTRUCTORS;
      setMasterUsers(fetchedUsers);
      setMasterInstructors(fetchedInstructors);
      
      // Pembersihan otomatis cache kondisi peralatan stale agar tidak semua barang ikut menjadi "Rusak Ringan"
      try {
        if (!localStorage.getItem('silentara_conds_v8_clean')) {
          localStorage.removeItem('silentara_equipment_conditions');
          localStorage.removeItem('silentara_returned_loans');
          localStorage.setItem('silentara_conds_v8_clean', 'true');
        }
      } catch (e) {}

      let cachedPhotos = {};
      let cachedLoanConditions = getStoredLoanReturnConditions();
      let storedReturnedLoans = getStoredReturnedLoans();
      try {
        cachedPhotos = JSON.parse(localStorage.getItem('silentara_loan_photos') || '{}');
      } catch (e) {
        cachedPhotos = {};
      }

      const rawLoans = Array.isArray(data.loans) ? data.loans : [];

      // Hitung stok peralatan yang dikompensasi jika ada tiket berstatus Dikembalikan di lokal
      // namun di Google Sheets masih 'Dipinjam' (misal karena jeda sinkronisasi)
      const pendingReturnedQtyMap = {};
      rawLoans.forEach((loan, idx) => {
        const id = loan.id_peminjaman || loan.id_tiket || loan.id || `PJ-${idx}`;
        const rawStat = String(loan.status || '').toLowerCase();
        const isSheetDipinjam = !rawStat.includes('kembali') && !rawStat.includes('selesai');
        if (storedReturnedLoans[id] && isSheetDipinjam) {
          const eqId = loan.nomor_barang || loan.equipmentId || storedReturnedLoans[id].equipmentId;
          const q = Number(loan.jumlah ?? loan.qty ?? storedReturnedLoans[id].qty ?? 1);
          if (eqId) {
            const norm = String(eqId).replace(/\s+/g, '').toLowerCase();
            pendingReturnedQtyMap[norm] = (pendingReturnedQtyMap[norm] || 0) + q;
          }
        }
      });

      const currentEqList = rawEqList.map((eq) => {
        const total = Number(eq.totalQty ?? eq.kuantitas_total ?? eq.qty ?? 1);
        const avail = Number(eq.availableQty ?? eq.kuantitas_tersedia ?? eq.qty ?? total);
        const eqId = eq.id || eq.nomor_barang || '';
        const eqIdNorm = String(eqId).replace(/\s+/g, '').toLowerCase();

        const pendingCompensateQty = pendingReturnedQtyMap[eqIdNorm] || 0;
        const adjustedAvail = Math.min(total, avail + pendingCompensateQty);

        // Ambil data kondisi & foto yang tersimpan di localStorage
        let storedCond = null;
        let storedImg = null;
        try {
          const conds = JSON.parse(localStorage.getItem('silentara_equipment_conditions') || '{}');
          if (conds[eqId]) storedCond = conds[eqId];
          else if (eqIdNorm && conds[eqIdNorm]) storedCond = conds[eqIdNorm];
          const imgs = JSON.parse(localStorage.getItem('silentara_equipment_images') || '{}');
          if (imgs[eqId]) storedImg = imgs[eqId];
          else if (eqIdNorm && imgs[eqIdNorm]) storedImg = imgs[eqIdNorm];
        } catch (e) {}

        // Hanya gunakan kondisi tersimpan jika diedit langsung secara manual oleh Admin di menu inventaris
        // Default selalu 'Baik / Bagus'
        const finalCondition = (storedCond?.isManualEdit ? storedCond.condition : '') || eq.condition || eq.kondisi_barang || 'Baik / Bagus';
        const finalNotes = (storedCond?.isManualEdit ? storedCond.notes : '') || eq.conditionNotes || eq.catatan_kondisi || eq.description || '';
        const finalImage = eq.imageUrl || eq.foto || eq.gambar || storedImg || '';

        return {
          ...eq,
          id: eqId,
          nomor_barang: eqId,
          name: eq.name || eq.nama_barang || '',
          nama_barang: eq.name || eq.nama_barang || '',
          category: eq.category || eq.kategori || 'Umum',
          kategori: eq.category || eq.kategori || 'Umum',
          totalQty: total,
          kuantitas_total: total,
          availableQty: adjustedAvail,
          kuantitas_tersedia: adjustedAvail,
          qty: adjustedAvail,
          status: eq.status || (adjustedAvail === 0 ? 'Habis' : 'Tersedia'),
          condition: finalCondition,
          kondisi_barang: finalCondition,
          conditionNotes: finalNotes,
          catatan_kondisi: finalNotes,
          imageUrl: finalImage,
          foto: finalImage
        };
      });

      // Pemulihan otomatis (backfill): jika ada tiket berstatus Dikembalikan yang belum tercatat kondisinya
      // tapi storage peralatan sempat menyimpan kondisi rusak akibat bug sebelumnya, pindahkan ke tiket yang bersangkutan
      try {
        const storedEqConds = JSON.parse(localStorage.getItem('silentara_equipment_conditions') || '{}');
        let hasMigrated = false;
        rawLoans.forEach((l) => {
          const lId = l.id_peminjaman || l.id_tiket || l.id;
          const eqId = l.nomor_barang || l.equipmentId || '';
          const isRet = l.status === 'Dikembalikan' || String(l.status).toLowerCase().includes('kembali') || !!storedReturnedLoans[lId];
          if (isRet && eqId && storedEqConds[eqId] && !storedEqConds[eqId].isManualEdit && !cachedLoanConditions[lId]) {
            const cond = storedEqConds[eqId].condition;
            if (cond && cond !== 'Baik / Bagus') {
              cachedLoanConditions[lId] = {
                condition: cond,
                kondisi_barang: cond,
                returnNotes: storedEqConds[eqId].notes || '',
                catatan_pengembalian: storedEqConds[eqId].notes || '',
              };
              delete storedEqConds[eqId];
              hasMigrated = true;
            }
          }
        });
        if (hasMigrated) {
          localStorage.setItem('silentara_equipment_conditions', JSON.stringify(storedEqConds));
          localStorage.setItem('silentara_loan_return_conditions', JSON.stringify(cachedLoanConditions));
        }
      } catch (e) {}
      
      const enrichedLoans = rawLoans.map((loan, idx) => {
        const id = loan.id_peminjaman || loan.id_tiket || loan.id || `PJ-${idx}`;
        const photo = loan.photoUrl || loan.link_foto_drive || cachedPhotos[id] || '';
        const rawEquip = String(loan.peralatan_dipinjam || loan.nama_barang || loan.equipmentName || '');

        let parsedQty = Number(loan.jumlah ?? loan.qty ?? 0);
        let cleanEquipName = rawEquip;

        const matchQty = rawEquip.match(/\((\d+)\s*Unit\)/i);
        if (matchQty) {
          if (!parsedQty) parsedQty = parseInt(matchQty[1]);
          cleanEquipName = rawEquip.replace(/\(\d+\s*Unit\)/i, '').trim();
        }
        if (!parsedQty) parsedQty = 1;

        let eqId = loan.nomor_barang || loan.equipmentId || '';
        if (!eqId && cleanEquipName) {
          const found = currentEqList.find(
            (e) => (e.name && e.name.trim().toLowerCase() === cleanEquipName.trim().toLowerCase())
          );
          if (found) eqId = found.id;
        }

        const waVal = loan.no_whatsapp || loan.whatsapp || loan.email_aktif || loan.email || '';
        const borrower = loan.nama_lengkap || loan.borrowerName || '';
        const notes = loan.catatan || loan.borrowNotes || loan.keterangan || loan.catatan_peminjaman || '';

        const cachedCond = cachedLoanConditions[id] || {};
        const localReturned = storedReturnedLoans[id];
        const rawStat = String(loan.status || '').toLowerCase();
        const isSheetReturned = rawStat.includes('kembali') || rawStat.includes('selesai');
        
        // Prioritaskan status real dari Spreadsheet:
        // Jika di Spreadsheet berstatus 'Dipinjam', jangan dipaksa 'Dikembalikan' oleh cache lokal lama
        // sehingga tombol 'Konfirmasi Kembali' tetap bisa diklik oleh Admin!
        const isRecentlyReturned = localReturned && (Date.now() - new Date(localReturned.returnedAt || 0).getTime() < 15000);
        const isReturned = isSheetReturned || Boolean(isRecentlyReturned);

        const finalStatus = isReturned ? 'Dikembalikan' : (loan.status || 'Dipinjam');
        const finalCondition = loan.kondisi_barang || loan.condition || localReturned?.condition || cachedCond.condition || 'Baik / Bagus';
        const finalReturnNotes = loan.catatan_pengembalian || loan.returnNotes || localReturned?.returnNotes || cachedCond.returnNotes || '';

        return {
          ...loan,
          id: id,
          id_peminjaman: id,
          id_tiket: id,
          borrowerName: borrower,
          nama_lengkap: borrower,
          whatsapp: waVal,
          no_whatsapp: waVal,
          email: waVal,
          kejuruan: loan.kejuruan || '',
          equipmentId: eqId,
          nomor_barang: eqId,
          equipmentName: cleanEquipName || rawEquip,
          nama_barang: cleanEquipName || rawEquip,
          peralatan_dipinjam: rawEquip || `${cleanEquipName} (${parsedQty} Unit)`,
          qty: parsedQty,
          jumlah: parsedQty,
          borrowDate: loan.tgl_pinjam || loan.tanggal_peminjaman || loan.borrowDate || '',
          tanggal_peminjaman: loan.tgl_pinjam || loan.tanggal_peminjaman || loan.borrowDate || '',
          returnDate: localReturned?.actualReturnDate || loan.tgl_kembali || loan.tanggal_pengembalian || loan.returnDate || '',
          tanggal_pengembalian: localReturned?.actualReturnDate || loan.tgl_kembali || loan.tanggal_pengembalian || loan.returnDate || '',
          status: finalStatus,
          catatan: notes,
          borrowNotes: notes,
          keterangan: notes,
          catatan_peminjaman: notes,
          photoUrl: photo,
          condition: finalCondition,
          kondisi_barang: finalCondition,
          returnNotes: finalReturnNotes,
          catatan_pengembalian: finalReturnNotes,
        };
      });

      const rawMaintenance = Array.isArray(data.maintenance) ? data.maintenance : [];
      const enrichedMaintenance = rawMaintenance.map((m) => {
        return {
          ...m,
          id: m.id || m.id_pemeliharaan || '',
          equipmentId: m.equipmentId || m.nomor_barang || '',
          equipmentName: m.equipmentName || m.nama_barang || '',
          qty: Number(m.qty || m.jumlah || m.jumlah_rusak || 1),
          maintenanceDate: m.maintenanceDate || m.tgl_servis || '',
          type: m.type || m.jenis_perawatan || 'Perbaikan Kerusakan',
          notes: m.notes || m.catatan_kerusakan || m.issue || '',
          technician: m.technician || m.teknisi || '',
          cost: Number(m.cost || m.biaya || 0),
          status: getMaintenanceStatusCategory(m.status)
        };
      });

      setEquipmentList(currentEqList);
      setLoans(enrichedLoans);
      setMaintenanceList(enrichedMaintenance);
      setIsOnline(true);
      setSyncError(null);
    } catch (err) {
      console.warn('⚠️ Gagal mengambil data dari Spreadsheet:', err.message);
      setIsOnline(false);
      setSyncError(err.message);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDataFromSpreadsheet();

    const intervalId = setInterval(() => {
      loadDataFromSpreadsheet();
    }, 20000);

    const handleFocus = () => {
      loadDataFromSpreadsheet();
    };
    window.addEventListener('focus', handleFocus);

    return () => {
      clearInterval(intervalId);
      window.removeEventListener('focus', handleFocus);
    };
  }, [loadDataFromSpreadsheet]);

  // Auto-Logout Otomatis Demi Keamanan (Jika 20 menit tidak ada interaksi di komputer lab)
  useEffect(() => {
    if (!isAdminLoggedIn) return;

    let timeoutId;
    const INACTIVITY_TIMEOUT = 20 * 60 * 1000; // 20 menit

    const handleUserActivity = () => {
      clearTimeout(timeoutId);
      timeoutId = setTimeout(() => {
        handleAdminLogout();
        showToast(
          'Sesi Admin Berakhir',
          'Akun otomatis keluar demi keamanan karena tidak ada aktivitas selama 20 menit.',
          'info'
        );
      }, INACTIVITY_TIMEOUT);
    };

    const trackedEvents = ['mousemove', 'mousedown', 'keydown', 'scroll', 'touchstart'];
    trackedEvents.forEach((evt) => window.addEventListener(evt, handleUserActivity, { passive: true }));

    // Start timer on mount
    handleUserActivity();

    return () => {
      clearTimeout(timeoutId);
      trackedEvents.forEach((evt) => window.removeEventListener(evt, handleUserActivity));
    };
  }, [isAdminLoggedIn]);

  const handleAdminLogin = (profile) => {
    setIsAdminLoggedIn(true);
    setAdminUser(profile);
    localStorage.setItem('silentara_admin_logged', 'true');
    localStorage.setItem('silentara_admin_user', JSON.stringify(profile));

    showToast(
      'Login Petugas Berhasil ✅',
      `Selamat bertugas, ${profile.fullName} (${profile.role || 'Petugas Resmi BBPVP'})`,
      'success'
    );
  };

  const handleAdminLogout = () => {
    setIsAdminLoggedIn(false);
    setAdminUser(null);
    localStorage.removeItem('silentara_admin_logged');
    localStorage.removeItem('silentara_admin_user');
    setActivePortal('user');
  };

  // 1. Submit Peminjaman dari User Form
  const handleBorrowSubmit = async (newLoan) => {
    if (newLoan.photoUrl && newLoan.id) {
      try {
        const currentPhotos = JSON.parse(localStorage.getItem('silentara_loan_photos') || '{}');
        currentPhotos[newLoan.id] = newLoan.photoUrl;
        localStorage.setItem('silentara_loan_photos', JSON.stringify(currentPhotos));
      } catch (err) {
        console.warn('Gagal menyimpan foto ke localStorage:', err);
      }
    }

    setLoans((prev) => [newLoan, ...prev]);
    
    setEquipmentList((prev) =>
      prev.map((eq) => {
        if (eq.id === newLoan.equipmentId || eq.equipmentId === newLoan.equipmentId) {
          const borrowQty = parseInt(newLoan.qty) || 1;
          const currentStock = Number(eq.availableQty ?? eq.kuantitas_tersedia ?? 0);
          const newAvailable = Math.max(0, currentStock - borrowQty);

          return {
            ...eq,
            availableQty: newAvailable,
            kuantitas_tersedia: newAvailable,
            status: newAvailable === 0 ? 'Habis' : eq.status,
          };
        }
        return eq;
      })
    );

    setSuccessModalData(newLoan);

    try {
      const payload = {
        action: 'addLoan',
        id_peminjaman: newLoan.id,
        id_tiket: newLoan.id,
        id: newLoan.id,
        timestamp: newLoan.timestamp,
        nama_lengkap: newLoan.borrowerName,
        borrowerName: newLoan.borrowerName,
        email: newLoan.email,
        email_aktif: newLoan.email,
        kejuruan: newLoan.kejuruan,
        nomor_barang: newLoan.equipmentId,
        equipmentId: newLoan.equipmentId,
        nama_barang: newLoan.equipmentName,
        equipmentName: newLoan.equipmentName,
        peralatan_dipinjam: `${newLoan.equipmentName} (${newLoan.qty} Unit)`,
        jumlah: newLoan.qty,
        qty: newLoan.qty,
        tgl_pinjam: newLoan.borrowDate,
        tanggal_peminjaman: newLoan.borrowDate,
        borrowDate: newLoan.borrowDate,
        tgl_kembali: newLoan.returnDate,
        tanggal_pengembalian: newLoan.returnDate,
        returnDate: newLoan.returnDate,
        catatan: newLoan.catatan || newLoan.borrowNotes || '',
        borrowNotes: newLoan.borrowNotes || newLoan.catatan || '',
        keterangan: newLoan.catatan || newLoan.borrowNotes || '',
        catatan_peminjaman: newLoan.catatan || newLoan.borrowNotes || '',
        foto_wajah: newLoan.photoUrl || '',
        photoUrl: newLoan.photoUrl || '',
        status: 'Dipinjam',
      };

      const result = await apiCallHelper('addLoan', payload);
      if (result && result.emailSent) {
        showToast('Notifikasi Gmail Terkirim ✉️', `Bukti peminjaman telah dikirim ke ${newLoan.email}`, 'success');
      } else if (result && result.success) {
        showToast('Tersimpan di Sheets ✅', 'Data peminjaman berhasil disimpan', 'success');
      }
      
      loadDataFromSpreadsheet();
    } catch (err) {
      console.warn('Gagal sync ke Google Apps Script:', err);
    }
  };

  // 2. Tambah Peralatan Baru oleh Admin
  const handleAddEquipment = async (newEquipment) => {
    setIsSaving(true);
    
    const eqId = newEquipment.id || newEquipment.nomor_barang || ('EQ-' + Math.floor(100 + Math.random() * 900));
    const initialCondition = newEquipment.condition || newEquipment.kondisi_barang || 'Baik / Bagus';
    const initialNotes = newEquipment.conditionNotes || newEquipment.catatan_kondisi || newEquipment.note || newEquipment.description || '';
    const initialImage = newEquipment.imageUrl || newEquipment.foto || '';

    saveEquipmentConditionToStorage(eqId, initialCondition, initialNotes);
    if (initialImage) {
      saveEquipmentImageToStorage(eqId, initialImage);
    }

    const formattedEquipment = {
      id: eqId,
      nomor_barang: eqId,
      name: newEquipment.name || newEquipment.nama_barang || '',
      nama_barang: newEquipment.name || newEquipment.nama_barang || '',
      category: newEquipment.category || newEquipment.kategori || 'Umum',
      kategori: newEquipment.category || newEquipment.kategori || 'Umum',
      totalQty: Number(newEquipment.totalQty || newEquipment.kuantitas_total || 1),
      kuantitas_total: Number(newEquipment.totalQty || newEquipment.kuantitas_total || 1),
      availableQty: Number(newEquipment.availableQty || newEquipment.kuantitas_tersedia || newEquipment.totalQty || newEquipment.kuantitas_total || 1),
      kuantitas_tersedia: Number(newEquipment.availableQty || newEquipment.kuantitas_tersedia || newEquipment.totalQty || newEquipment.kuantitas_total || 1),
      status: newEquipment.status || 'Tersedia',
      location: newEquipment.location || newEquipment.lokasi || '',
      lokasi: newEquipment.location || newEquipment.lokasi || '',
      description: newEquipment.description || newEquipment.deskripsi || newEquipment.note || '',
      deskripsi: newEquipment.description || newEquipment.deskripsi || newEquipment.note || '',
      condition: initialCondition,
      kondisi_barang: initialCondition,
      conditionNotes: initialNotes,
      catatan_kondisi: initialNotes,
      imageUrl: initialImage,
      foto: initialImage,
    };

    setEquipmentList((prev) => [formattedEquipment, ...prev]);

    try {
      const payload = {
        action: 'addEquipment',
        nomor_barang: formattedEquipment.id,
        nama_barang: formattedEquipment.name,
        kategori: formattedEquipment.category,
        kuantitas_total: formattedEquipment.totalQty,
        kuantitas_tersedia: formattedEquipment.availableQty,
        status: formattedEquipment.status,
        lokasi: formattedEquipment.location,
        deskripsi: formattedEquipment.description,
        deskrisi: formattedEquipment.description,
        kondisi_barang: formattedEquipment.condition,
        imageUrl: formattedEquipment.imageUrl,
        foto: formattedEquipment.imageUrl
      };

      const res = await apiCallHelper('addEquipment', payload);
      if (res && res.success) {
        showToast('Berhasil ✅', `Peralatan "${formattedEquipment.name}" berhasil disimpan ke Google Sheets`, 'success');
      } else {
        showToast('Info', 'Peralatan ditambahkan ke tampilan web', 'info');
      }
      
      await loadDataFromSpreadsheet();
    } catch (err) {
      console.error('Gagal menambah peralatan:', err);
      showToast('Peringatan', 'Tersimpan lokal, gagal sync ke Spreadsheet: ' + err.message, 'warning');
    } finally {
      setIsSaving(false);
    }
  };

  // 3. Update Peralatan oleh Admin
  const handleUpdateEquipment = async (updatedEquipment) => {
    setIsSaving(true);
    const eqId = updatedEquipment.id || updatedEquipment.nomor_barang;
    const updateCond = updatedEquipment.condition || updatedEquipment.kondisi_barang || 'Baik / Bagus';
    const updateNotes = updatedEquipment.conditionNotes || updatedEquipment.catatan_kondisi || '';
    const updateImage = updatedEquipment.imageUrl || updatedEquipment.foto || '';

    saveEquipmentConditionToStorage(eqId, updateCond, updateNotes, true);
    if (updateImage) {
      saveEquipmentImageToStorage(eqId, updateImage);
    }

    // Jika Admin menyetel kondisi menjadi "Baik / Bagus" (alat sudah selesai dibenarkan secara nyata)
    if (updateCond === 'Baik / Bagus') {
      const eqIdNorm = String(eqId || '').replace(/\s+/g, '').toLowerCase();
      // Perbarui status tiket peminjaman yang sempat tercatat rusak untuk alat ini agar tidak lagi dihitung rusak
      setLoans((prev) =>
        prev.map((l) => {
          const lEqId = String(l.equipmentId || l.nomor_barang || '').replace(/\s+/g, '').toLowerCase();
          if (lEqId === eqIdNorm && (l.status === 'Dikembalikan' || String(l.status).toLowerCase().includes('kembali'))) {
            return {
              ...l,
              condition: 'Baik / Bagus',
              kondisi_barang: 'Baik / Bagus'
            };
          }
          return l;
        })
      );
    }

    try {
      setEquipmentList((prev) =>
        prev.map((eq) => (eq.id === updatedEquipment.id ? { ...eq, ...updatedEquipment, condition: updateCond, kondisi_barang: updateCond, imageUrl: updateImage, foto: updateImage, conditionNotes: updateNotes } : eq))
      );

      const payload = {
        action: 'updateEquipment',
        nomor_barang: updatedEquipment.id || updatedEquipment.nomor_barang,
        nama_barang: updatedEquipment.name || updatedEquipment.nama_barang,
        kategori: updatedEquipment.category || updatedEquipment.kategori,
        kuantitas_total: Number(updatedEquipment.totalQty || updatedEquipment.kuantitas_total),
        kuantitas_tersedia: Number(updatedEquipment.availableQty || updatedEquipment.kuantitas_tersedia),
        status: updatedEquipment.status,
        lokasi: updatedEquipment.location || updatedEquipment.lokasi,
        deskripsi: updatedEquipment.description || updatedEquipment.deskripsi,
        kondisi_barang: updateCond,
        imageUrl: updateImage,
        foto: updateImage
      };

      await apiCallHelper('updateEquipment', payload);
      showToast('Berhasil ✅', 'Data peralatan berhasil diperbarui di Spreadsheet', 'success');
      await loadDataFromSpreadsheet();
    } catch (err) {
      console.error('Gagal update peralatan:', err);
      showToast('Peringatan', 'Gagal sync: ' + err.message, 'warning');
    } finally {
      setIsSaving(false);
    }
  };

  // 3.5. Hapus Peralatan oleh Admin
  const handleDeleteEquipment = async (equipmentId) => {
    setIsSaving(true);
    try {
      setEquipmentList((prev) => prev.filter((eq) => eq.id !== equipmentId));

      await apiCallHelper('deleteEquipment', { action: 'deleteEquipment', id: equipmentId, nomor_barang: equipmentId });
      showToast('Berhasil ✅', 'Peralatan berhasil dihapus dari Spreadsheet', 'success');
      await loadDataFromSpreadsheet();
    } catch (err) {
      console.error('Gagal menghapus peralatan:', err);
      showToast('Peringatan', 'Gagal sync ke Spreadsheet: ' + err.message, 'warning');
    } finally {
      setIsSaving(false);
    }
  };

  // 4. Konfirmasi Pengembalian Barang oleh Admin (DIPERBAIKI AGAR KONDISI ALAT TERSIMPAN)
  const handleReturnEquipment = async (loanId, equipmentId, qty, returnDetails = {}) => {
    setIsSaving(true);
    try {
      const targetLoan = loans.find(
        (l) => l.id === loanId || l.id_peminjaman === loanId || l.id_tiket === loanId
      );
      const actualLoanId = targetLoan?.id || targetLoan?.id_peminjaman || targetLoan?.id_tiket || loanId;
      const actualEqId = targetLoan?.equipmentId || targetLoan?.nomor_barang || equipmentId;
      const actualQty = Number(qty || targetLoan?.qty || targetLoan?.jumlah || 1);
      const borrowerName = targetLoan?.borrowerName || targetLoan?.nama_lengkap || '';
      
      const returnedCondition = returnDetails?.condition || returnDetails?.kondisi_barang || 'Baik / Bagus';
      const returnedNotes = returnDetails?.returnNotes || returnDetails?.catatan_pengembalian || '';

      // 1. Simpan kondisi & status pengembalian khusus pada tiket peminjaman ini di storage lokal
      saveLoanReturnConditionToStorage(actualLoanId, returnedCondition, returnedNotes);
      saveReturnedLoanStatusToStorage(actualLoanId, {
        condition: returnedCondition,
        returnNotes: returnedNotes,
        qty: actualQty,
        equipmentId: actualEqId,
        actualReturnDate: new Date().toISOString().split('T')[0]
      });

      // Pengembalian tiket perseorangan dihitung independen per peminjam.
      // Hapus stale override global agar kerusakan dari tiket-tiket lain yang masih aktif tidak tertimpa.
      try {
        const conds = JSON.parse(localStorage.getItem('silentara_equipment_conditions') || '{}');
        if (conds[actualEqId]) delete conds[actualEqId];
        const normId = String(actualEqId || '').replace(/\s+/g, '').toLowerCase();
        if (conds[normId]) delete conds[normId];
        localStorage.setItem('silentara_equipment_conditions', JSON.stringify(conds));
      } catch (e) {}

      // 2. Update state loans dengan kondisi pengembalian aktual
      setLoans((prev) =>
        prev.map((l) =>
          (l.id === actualLoanId || l.id_peminjaman === actualLoanId || l.id_tiket === actualLoanId)
            ? {
                ...l,
                status: 'Dikembalikan',
                actualReturnDate: new Date().toISOString().split('T')[0],
                condition: returnedCondition,
                kondisi_barang: returnedCondition,
                returnNotes: returnedNotes,
                catatan_pengembalian: returnedNotes,
              }
            : l
        )
      );

      // 3. Update state equipmentList agar stok bertambah kembali sesuai jumlah yang dikembalikan
      // dan jika kondisi dikembalikan 'Baik / Bagus', kondisi alat disetel pulih kembali
      const targetEqIdNorm = String(actualEqId || '').replace(/\s+/g, '').toLowerCase();
      setEquipmentList((prev) =>
        prev.map((eq) => {
          const eqIdNorm = String(eq.id || eq.nomor_barang || '').replace(/\s+/g, '').toLowerCase();
          const isMatch = (eq.id === actualEqId || eq.nomor_barang === actualEqId || (targetEqIdNorm && eqIdNorm && targetEqIdNorm === eqIdNorm));
          if (isMatch) {
            const currentStock = Number(eq.availableQty ?? eq.kuantitas_tersedia ?? 0);
            const totalStock = Number(eq.totalQty ?? eq.kuantitas_total ?? (currentStock + actualQty));
            const newAvail = Math.min(totalStock, currentStock + actualQty);
            return {
              ...eq,
              availableQty: newAvail,
              kuantitas_tersedia: newAvail,
              status: newAvail > 0 ? 'Tersedia' : eq.status,
              ...(returnedCondition === 'Baik / Bagus' ? { condition: 'Baik / Bagus', kondisi_barang: 'Baik / Bagus' } : {})
            };
          }
          return eq;
        })
      );

      await apiCallHelper('returnLoan', {
        action: 'returnLoan',
        id: actualLoanId,
        id_peminjaman: actualLoanId,
        id_tiket: actualLoanId,
        loanId: actualLoanId,
        borrowerName: borrowerName,
        nama_lengkap: borrowerName,
        equipmentId: actualEqId,
        nomor_barang: actualEqId,
        qty: actualQty,
        jumlah: actualQty,
        condition: returnedCondition,
        kondisi_barang: returnedCondition,
        returnNotes: returnedNotes,
        catatan_pengembalian: returnedNotes,
      });

      showToast('Berhasil ✅', 'Pengembalian dikonfirmasi dan kondisi alat diperbarui di database', 'success');
      await loadDataFromSpreadsheet();
    } catch (err) {
      console.error('Gagal konfirmasi pengembalian:', err);
      showToast('Peringatan', 'Gagal sync: ' + err.message, 'warning');
    } finally {
      setIsSaving(false);
    }
  };

  // 5. Catat Pemeliharaan oleh Admin
  const handleAddMaintenance = async (newMaintenance) => {
    setIsSaving(true);
    const qty = Number(newMaintenance.qty || newMaintenance.jumlah || newMaintenance.jumlah_rusak || 1);
    const statusVal = getMaintenanceStatusCategory(newMaintenance.status);

    try {
      const formattedMaintenance = {
        ...newMaintenance,
        status: statusVal
      };
      setMaintenanceList((prev) => [formattedMaintenance, ...prev]);

      const payload = {
        action: 'addMaintenance',
        id: newMaintenance.id,
        id_pemeliharaan: newMaintenance.id,
        equipmentId: newMaintenance.equipmentId,
        nomor_barang: newMaintenance.equipmentId,
        equipmentName: newMaintenance.equipmentName,
        nama_barang: newMaintenance.equipmentName,
        qty: qty,
        jumlah: qty,
        jumlah_rusak: qty,
        maintenanceDate: newMaintenance.maintenanceDate,
        tgl_servis: newMaintenance.maintenanceDate,
        type: newMaintenance.type,
        jenis_perawatan: newMaintenance.type,
        notes: newMaintenance.notes,
        catatan_kerusakan: newMaintenance.notes,
        technician: newMaintenance.technician,
        teknisi: newMaintenance.technician,
        cost: newMaintenance.cost,
        biaya: newMaintenance.cost,
        status: statusVal
      };
      await apiCallHelper('addMaintenance', payload);
      showToast('Berhasil ✅', `Catatan pemeliharaan (${qty} unit) tersimpan di Spreadsheet [Status: ${statusVal}]`, 'success');
      await loadDataFromSpreadsheet();
    } catch (err) {
      console.error('Gagal catat pemeliharaan:', err);
      showToast('Peringatan', 'Gagal sync: ' + err.message, 'warning');
    } finally {
      setIsSaving(false);
    }
  };

  // 6. Selesaikan Pemeliharaan oleh Admin
  const handleCompleteMaintenance = async (maintenanceId, equipmentId, unitQty) => {
    setIsSaving(true);
    const targetMt = maintenanceList.find((m) => m.id === maintenanceId);
    const targetEqId = equipmentId || targetMt?.equipmentId || targetMt?.nomor_barang || '';
    const qty = Number(unitQty || targetMt?.qty || targetMt?.jumlah || targetMt?.jumlah_rusak || 1);

    try {
      setMaintenanceList((prev) =>
        prev.map((m) =>
          m.id === maintenanceId ? { ...m, status: MAINTENANCE_STATUS.SELESAI } : m
        )
      );

      setEquipmentList((prev) =>
        prev.map((eq) => {
          const match = String(eq.id || eq.nomor_barang || '') === String(targetEqId);
          if (match) {
            const currentAvail = Number(eq.availableQty ?? eq.kuantitas_tersedia ?? 0);
            const total = Number(eq.totalQty ?? eq.kuantitas_total ?? currentAvail + qty);
            const newAvail = Math.min(total, currentAvail + qty);
            return {
              ...eq,
              availableQty: newAvail,
              kuantitas_tersedia: newAvail
            };
          }
          return eq;
        })
      );

      await apiCallHelper('completeMaintenance', {
        action: 'completeMaintenance',
        id: maintenanceId,
        id_pemeliharaan: maintenanceId,
        maintenanceId: maintenanceId,
        equipmentId: targetEqId,
        nomor_barang: targetEqId,
        qty: qty,
        jumlah: qty,
        jumlah_rusak: qty,
      });
      showToast('Berhasil ✅', `Pemeliharaan selesai, ${qty} unit telah kembali siap digunakan`, 'success');
      await loadDataFromSpreadsheet();
    } catch (err) {
      console.error('Gagal selesaikan pemeliharaan:', err);
      showToast('Peringatan', 'Gagal sync: ' + err.message, 'warning');
    } finally {
      setIsSaving(false);
    }
  };

  // 7. Update Status Pemeliharaan
  const handleUpdateStatus = async (maintenanceId, newStatus) => {
    if (newStatus === MAINTENANCE_STATUS.SELESAI) {
      const targetMt = maintenanceList.find((m) => m.id === maintenanceId);
      return handleCompleteMaintenance(maintenanceId, targetMt?.equipmentId, targetMt?.qty);
    }

    setIsSaving(true);
    const targetCategory = getMaintenanceStatusCategory(newStatus);

    try {
      setMaintenanceList((prev) =>
        prev.map((m) =>
          m.id === maintenanceId ? { ...m, status: targetCategory } : m
        )
      );

      await apiCallHelper('updateMaintenanceStatus', {
        action: 'updateMaintenanceStatus',
        id: maintenanceId,
        id_pemeliharaan: maintenanceId,
        status: targetCategory
      });

      showToast('Berhasil ✅', `Status pemeliharaan diperbarui menjadi "${targetCategory}" di Spreadsheet`, 'success');
      await loadDataFromSpreadsheet();
    } catch (err) {
      console.error('Gagal update status pemeliharaan:', err);
      showToast('Peringatan', 'Gagal sync: ' + err.message, 'warning');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {notificationToast && (
        <div className={`fixed top-20 right-4 z-50 max-w-sm w-full p-4 rounded-2xl shadow-2xl border flex items-start gap-3 animate-slide-in ${
          notificationToast.type === 'success' 
            ? 'bg-emerald-900 text-white border-emerald-700' 
            : notificationToast.type === 'warning'
            ? 'bg-amber-900 text-white border-amber-700'
            : 'bg-slate-900 text-white border-slate-700'
        }`}>
          <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${
            notificationToast.type === 'success' 
              ? 'bg-emerald-500/20 text-emerald-400' 
              : notificationToast.type === 'warning'
              ? 'bg-amber-500/20 text-amber-400'
              : 'bg-blue-500/20 text-blue-400'
          }`}>
            <BellRing className="w-4 h-4 animate-bounce" />
          </div>
          <div className="flex-1 text-xs">
            <p className="font-bold text-white flex items-center justify-between">
              <span>{notificationToast.title}</span>
            </p>
            <p className="text-slate-300 text-[11px] mt-0.5">
              {notificationToast.message}
            </p>
          </div>
        </div>
      )}

      {isSaving && (
        <div className="fixed top-0 left-0 right-0 z-[60] h-1 bg-blue-200">
          <div className="h-full bg-blue-600 animate-pulse" style={{ width: '100%' }} />
        </div>
      )}

      <Navbar
        activePortal={activePortal}
        setActivePortal={setActivePortal}
        loanCount={(loans || []).filter((l) => l && (l.status === 'Dipinjam' || l.status === 'Terlambat')).length}
        equipmentCount={(equipmentList || []).length}
        isAdminLoggedIn={isAdminLoggedIn}
        adminUser={adminUser}
        onAdminLogout={handleAdminLogout}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        <div className="mb-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-4 bg-white rounded-2xl border border-slate-200/80 shadow-2xs">
          <div className="flex items-center gap-2.5">
            <span className={`w-3 h-3 rounded-full animate-pulse ${activePortal === 'user' ? 'bg-blue-500' : 'bg-indigo-600'}`} />
            <div>
              <p className="text-xs font-bold text-slate-800">
                Mode Aktif: {activePortal === 'user' ? 'Portal Peminjaman' : 'Portal Admin'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-[11px] font-bold border ${
              isLoading ? 'bg-slate-50 text-slate-500 border-slate-250' : isOnline ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-red-50 text-red-600 border-red-200'
            }`}>
              {isLoading ? <Loader2 className="w-3 h-3 animate-spin" /> : isOnline ? <Wifi className="w-3 h-3" /> : <WifiOff className="w-3 h-3" />}
              <span>{isLoading ? 'Memuat...' : isOnline ? 'Spreadsheet Online' : 'Mode Offline'}</span>
            </div>

            <button
              onClick={loadDataFromSpreadsheet}
              disabled={isLoading}
              className="p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-xl border border-slate-200 transition disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            </button>

            <button
              onClick={() => setActivePortal(activePortal === 'user' ? 'admin' : 'user')}
              className="text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 px-3 py-1.5 rounded-xl transition"
            >
              Beralih ke {activePortal === 'user' ? 'Portal Admin' : 'Portal Peminjam'} →
            </button>
          </div>
        </div>

        {syncError && (
          <div className="mb-4 p-3 bg-amber-50 border border-amber-200 rounded-xl flex items-center gap-2 text-xs text-amber-800">
            <WifiOff className="w-4 h-4 shrink-0" />
            <span><b>Catatan Error:</b> Pastikan deployment Google Apps Script Anda menggunakan opsi akses <i>"Anyone" (Siapa saja)</i> agar tidak terblokir CORS.</span>
          </div>
        )}

        <ErrorBoundary>
          {activePortal === 'user' ? (
            <div className="max-w-3xl mx-auto">
              <BorrowForm 
                equipmentList={equipmentList || []} 
                loans={loans || []}
                maintenanceList={maintenanceList || []}
                masterUsers={masterUsers}               /* <-- Dikirim ke BorrowForm */
                masterInstructors={masterInstructors}   /* <-- Dikirim ke BorrowForm */
                onBorrowSubmit={handleBorrowSubmit} 
              />
            </div>
          ) : !isAdminLoggedIn ? (
            <AdminLogin onLoginSuccess={handleAdminLogin} onBackToUserPortal={() => setActivePortal('user')} />
          ) : (
            <AdminDashboard
              equipmentList={equipmentList || []}
              loans={loans || []}
              maintenanceList={maintenanceList || []}
              onAddEquipment={handleAddEquipment}
              onUpdateEquipment={handleUpdateEquipment}
              onDeleteEquipment={handleDeleteEquipment}
              onReturnEquipment={handleReturnEquipment}
              onAddMaintenance={handleAddMaintenance}
              onCompleteMaintenance={handleCompleteMaintenance}
              onUpdateStatus={handleUpdateStatus}
              isOnline={isOnline}
              isLoading={isLoading}
              isSaving={isSaving}
              syncError={syncError}
              onRefresh={loadDataFromSpreadsheet}
            />
          )}
        </ErrorBoundary>
      </main>

      {successModalData && (
        <BorrowSuccessModal loanData={successModalData} onClose={() => setSuccessModalData(null)} />
      )}
    </div>
  );
}