/**
 * Helper & Konstanta Status Pemeliharaan (Servis) Peralatan
 */

export const MAINTENANCE_STATUS = {
  BELUM_DIKIRIM: 'Belum Dikirim',
  DIKIRIM: 'Dikirim / Dalam Servis',
  SELESAI: 'Selesai',
};

/**
 * Menentukan kategori status secara aman dan konsisten
 * dari berbagai format teks status di Spreadsheet / input user.
 * 
 * Prioritas pemeriksaan:
 * 1. 'Selesai' (status selesai servis)
 * 2. 'Belum' (status baru dicatat tapi belum dikirim ke teknisi)
 * 3. 'Kirim / Servis / Jalan' (status sedang di perjalanan atau di teknisi)
 */
export function getMaintenanceStatusCategory(statusRaw) {
  const s = String(statusRaw || '').trim().toLowerCase();

  if (s.includes('selesai') || s.includes('done') || s.includes('complete')) {
    return MAINTENANCE_STATUS.SELESAI;
  }

  if (s.includes('belum')) {
    return MAINTENANCE_STATUS.BELUM_DIKIRIM;
  }

  if (
    s.includes('kirim') ||
    s.includes('servis') ||
    s.includes('jalan') ||
    s.includes('proses') ||
    s.includes('teknisi')
  ) {
    return MAINTENANCE_STATUS.DIKIRIM;
  }

  // Standar default jika baru dicatat
  return MAINTENANCE_STATUS.BELUM_DIKIRIM;
}
