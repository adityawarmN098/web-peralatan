/**
 * =============================================
 * API Service Layer — Koneksi ke Google Sheets
 * =============================================
 *
 * Modul ini menangani semua komunikasi antara frontend
 * dan backend Google Apps Script Web App.
 */

import { getMaintenanceStatusCategory, MAINTENANCE_STATUS } from '../utils/maintenanceHelper';

// URL endpoint Apps Script Web App
export const APPS_SCRIPT_URL = "https://script.google.com/macros/s/AKfycby4m9M48Nv0mvjVpwl0S-4LWyRiB8LZ1f-giu_WnHMfE2D_LyFNEi-v46FpuGuKAXe81g/exec";

// Kode Otorisasi Default Petugas Admin Resmi BBPVP (Bisa diganti jika diperlukan)
export const DEFAULT_ADMIN_AUTH_KEY = "BBPVP-TIK-2026";

// ============================================
// HELPER: Kirim POST request ke Apps Script
// ============================================
async function postToAppsScript(payload) {
  const response = await fetch(APPS_SCRIPT_URL, {
    method: 'POST',
    redirect: 'follow',
    headers: {
      'Content-Type': 'text/plain;charset=utf-8',
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    throw new Error(`HTTP Error: ${response.status} ${response.statusText}`);
  }

  const result = await response.json();

  if (!result.success && result.result !== 'success') {
    throw new Error(result.message || result.error || 'Operasi gagal di server');
  }

  return result;
}

// ============================================
// MAPPER: Backend (snake_case ID) → Frontend (camelCase EN)
// ============================================

function mapEquipmentFromBackend(item) {
  return {
    id: item.nomor_barang || item.id || '',
    nomor_barang: item.nomor_barang || item.id || '',
    name: item.nama_barang || item.name || '',
    nama_barang: item.nama_barang || item.name || '',
    category: item.kategori || item.category || 'Umum',
    kategori: item.kategori || item.category || 'Umum',
    totalQty: Number(item.kuantitas_total ?? item.totalQty ?? 1),
    kuantitas_total: Number(item.kuantitas_total ?? item.totalQty ?? 1),
    availableQty: Number(item.kuantitas_tersedia ?? item.availableQty ?? 1),
    kuantitas_tersedia: Number(item.kuantitas_tersedia ?? item.availableQty ?? 1),
    status: item.status || 'Tersedia',
    location: item.lokasi || item.location || '',
    lokasi: item.lokasi || item.location || '',
    description: item.deskrisi || item.deskripsi || item.description || '',
    deskripsi: item.deskrisi || item.deskripsi || item.description || '',
    condition: item.condition || item.kondisi_barang || item.kondisi || 'Baik / Bagus',
    kondisi_barang: item.condition || item.kondisi_barang || item.kondisi || 'Baik / Bagus',
    imageUrl: item.imageUrl || item.foto || item.gambar || '',
    foto: item.imageUrl || item.foto || item.gambar || '',
  };
}

function mapLoanFromBackend(item) {
  const waVal = item.whatsapp || item.no_whatsapp || item.email || item.email_aktif || '';
  const notesVal = item.catatan || item.borrowNotes || item.keterangan || item.catatan_peminjaman || '';
  const conditionVal = item.condition || item.kondisi_barang || item.kondisi || '';
  const returnNotesVal = item.returnNotes || item.catatan_pengembalian || item.notes || '';
  return {
    id: item.id_peminjaman || item.id || item.id_tiket || '',
    timestamp: item.timestamp || '',
    borrowerName: item.nama_lengkap || item.borrowerName || '',
    whatsapp: waVal,
    email: waVal,
    kejuruan: item.kejuruan || '',
    equipmentId: item.nomor_barang || item.equipmentId || '',
    equipmentName: item.nama_barang || item.peralatan_dipinjam || item.equipmentName || '',
    qty: Number(item.jumlah ?? item.qty) || 1,
    borrowDate: item.tgl_pinjam || item.borrowDate || '',
    returnDate: item.tgl_kembali || item.returnDate || '',
    catatan: notesVal,
    borrowNotes: notesVal,
    catatan_peminjaman: notesVal,
    actualReturnDate: item.tgl_kembali_aktual || item.actualReturnDate || null,
    status: item.status || 'Dipinjam',
    condition: conditionVal,
    kondisi_barang: conditionVal,
    returnNotes: returnNotesVal,
    catatan_pengembalian: returnNotesVal,
    photoUrl: item.link_foto_drive || item.photoUrl || '',
    driveFileId: item.file_id_drive || item.driveFileId || '',
  };
}

function mapMaintenanceFromBackend(item) {
  return {
    id: item.id_pemeliharaan || item.id || '',
    equipmentId: item.nomor_barang || item.equipmentId || '',
    equipmentName: item.nama_barang || item.equipmentName || '',
    qty: Number(item.jumlah_rusak ?? item.jumlah ?? item.qty) || 1,
    maintenanceDate: item.tgl_servis || item.maintenanceDate || '',
    type: item.jenis_perawatan || item.type || 'Perbaikan Kerusakan',
    notes: item.catatan_kerusakan || item.notes || item.issue || '',
    technician: item.teknisi || item.technician || '',
    status: getMaintenanceStatusCategory(item.status),
    cost: Number(item.biaya ?? item.cost) || 0,
  };
}

// ============================================
// MAPPER: Frontend → Backend
// ============================================

function mapEquipmentToBackend(item) {
  return {
    nomor_barang: item.id || item.nomor_barang || '',
    nama_barang: item.name || item.nama_barang || '',
    kategori: item.category || item.kategori || 'Umum',
    kuantitas_total: Number(item.totalQty || item.kuantitas_total || 1),
    kuantitas_tersedia: Number(item.availableQty || item.kuantitas_tersedia || 1),
    status: item.status || 'Tersedia',
    lokasi: item.location || item.lokasi || '',
    deskripsi: item.description || item.deskripsi || item.deskrisi || '',
    deskrisi: item.description || item.deskripsi || item.deskrisi || '',
  };
}

function mapLoanToBackend(item) {
  const waVal = item.whatsapp || item.no_whatsapp || item.email || '';
  const photoData = item.photoUrl || item.foto_wajah || '';
  const notesVal = item.catatan || item.borrowNotes || item.keterangan || '';

  return {
    id_peminjaman: item.id,
    timestamp: item.timestamp,
    nama_lengkap: item.borrowerName,
    whatsapp: waVal,
    no_whatsapp: waVal,
    email: waVal,
    kejuruan: item.kejuruan,
    nomor_barang: item.equipmentId,
    nama_barang: item.equipmentName,
    jumlah: item.qty || 1,
    tgl_pinjam: item.borrowDate,
    tgl_kembali: item.returnDate,
    catatan: notesVal,
    borrowNotes: notesVal,
    keterangan: notesVal,
    status: item.status || 'Dipinjam',
    foto_wajah: photoData,
    photoUrl: photoData,
    link_foto_drive: photoData,
    file_id_drive: item.driveFileId || '',
  };
}

function mapMaintenanceToBackend(item) {
  return {
    id_pemeliharaan: item.id,
    nomor_barang: item.equipmentId,
    nama_barang: item.equipmentName,
    jumlah_rusak: item.qty || 1,
    jumlah: item.qty || 1,
    qty: item.qty || 1,
    tgl_servis: item.maintenanceDate,
    jenis_perawatan: item.type,
    catatan_kerusakan: item.notes || '',
    teknisi: item.technician || '',
    biaya: item.cost || 0,
    status: item.status || 'Belum Dikirim',
  };
}

// ============================================
// API FUNCTIONS — GET (Baca Data)
// ============================================

export async function fetchAllData() {
  const response = await fetch(`${APPS_SCRIPT_URL}?action=getAll`);

  if (!response.ok) {
    throw new Error(`Gagal mengambil data: ${response.status}`);
  }

  const result = await response.json();

  if (!result.success) {
    throw new Error(result.message || 'Gagal mengambil data dari spreadsheet');
  }

  return {
    equipment: (result.equipment || []).map(mapEquipmentFromBackend),
    loans: (result.loans || []).map(mapLoanFromBackend),
    maintenance: (result.maintenance || []).map(mapMaintenanceFromBackend),
    users: result.users || [],
    instructors: result.instructors || [],
  };
}

// ============================================
// API FUNCTIONS — POST (Tulis Data)
// ============================================

export async function apiAddEquipment(data) {
  return postToAppsScript({
    action: 'addEquipment',
    ...mapEquipmentToBackend(data),
  });
}

export async function apiUpdateEquipment(data) {
  return postToAppsScript({
    action: 'updateEquipment',
    ...mapEquipmentToBackend(data),
  });
}

export async function apiDeleteEquipment(equipmentId) {
  return postToAppsScript({
    action: 'deleteEquipment',
    id: equipmentId,
    nomor_barang: equipmentId,
  });
}

export async function apiAddLoan(data) {
  return postToAppsScript({
    action: 'addLoan',
    ...mapLoanToBackend(data),
  });
}

export async function apiReturnLoan(loanId, equipmentId, qty, returnDetails = {}) {
  const condition = returnDetails.condition || returnDetails.kondisi_barang || 'Baik / Bagus';
  const notes = returnDetails.returnNotes || returnDetails.catatan_pengembalian || '';
  return postToAppsScript({
    action: 'returnLoan',
    id_peminjaman: loanId,
    id_tiket: loanId,
    nomor_barang: equipmentId,
    jumlah: qty,
    condition: condition,
    kondisi_barang: condition,
    returnNotes: notes,
    catatan_pengembalian: notes,
  });
}

export async function apiAddMaintenance(data) {
  return postToAppsScript({
    action: 'addMaintenance',
    ...mapMaintenanceToBackend(data),
  });
}

export async function apiCompleteMaintenance(maintenanceId, equipmentId, qty) {
  return postToAppsScript({
    action: 'completeMaintenance',
    id_pemeliharaan: maintenanceId,
    id: maintenanceId,
    nomor_barang: equipmentId,
    equipmentId: equipmentId,
    jumlah_rusak: qty || 1,
    jumlah: qty || 1,
    qty: qty || 1,
  });
}

export async function apiUpdateMaintenanceStatus(maintenanceId, newStatus) {
  return postToAppsScript({
    action: 'updateMaintenanceStatus',
    id_pemeliharaan: maintenanceId,
    id: maintenanceId,
    status: newStatus,
  });
}

export async function testConnection() {
  try {
    const data = await fetchAllData();
    return {
      success: true,
      message: 'Koneksi ke Google Sheets berhasil!',
      dataCount: {
        equipment: data.equipment.length,
        loans: data.loans.length,
        maintenance: data.maintenance.length,
      },
    };
  } catch (err) {
    return {
      success: false,
      message: `Koneksi gagal: ${err.message}`,
      dataCount: null,
    };
  }
}

// ============================================
// API FUNCTIONS — ADMIN AUTH & MANAGEMENT
// ============================================

export async function apiAdminLogin(email, password) {
  return postToAppsScript({
    action: 'adminLogin',
    email: (email || '').trim().toLowerCase(),
    password: password || '',
  });
}

export async function apiRegisterAdmin({ fullName, email, password, authKey }) {
  return postToAppsScript({
    action: 'registerAdmin',
    fullName: (fullName || '').trim(),
    email: (email || '').trim().toLowerCase(),
    password: password || '',
    authKey: (authKey || '').trim(),
    authCode: (authKey || '').trim(),
  });
}

export async function apiForgotPassword(email) {
  return postToAppsScript({
    action: 'forgotPassword',
    email: (email || '').trim().toLowerCase(),
  });
}

export async function apiGetAdmins() {
  const response = await fetch(`${APPS_SCRIPT_URL}?action=getAdmins`);
  if (!response.ok) {
    throw new Error(`Gagal memuat daftar admin: ${response.status}`);
  }
  const result = await response.json();
  if (!result.success && result.result !== 'success') {
    throw new Error(result.message || 'Gagal memuat daftar admin');
  }
  return result;
}