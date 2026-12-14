/**
 * =========================================================================
 * BBPVP BANDUNG - SISTEM PEMINJAMAN PERALATAN & MANAJEMEN INVENTARIS
 * Google Apps Script Backend (Code.gs)
 * =========================================================================
 * 
 * PETUNJUK INSTALASI / PEMBARUAN:
 * 1. Buka Google Sheets database Anda.
 * 2. Klik menu 'Ekstensi' (Extensions) -> 'Apps Script'.
 * 3. Hapus semua kode yang ada di 'Code.gs', lalu tempelkan (paste) seluruh isi file ini.
 * 4. Klik ikon 'Simpan' (Save / Ctrl+S).
 * 5. Klik tombol biru 'Terapkan' (Deploy) di kanan atas -> 'Kelola Penerapan' (Manage deployments).
 * 6. Klik ikon pensil (Edit) pada penerapan Web App aktif.
 * 7. Pilih Versi: 'Baru' (New version), lalu klik 'Terapkan' (Deploy).
 *    (Atau buat 'Penerapan baru' -> Jenis: 'Aplikasi Web' -> Akses: 'Siapa saja / Anyone').
 * 8. Berikan Izin Akses (Authorize Access) jika Google memintanya.
 * =========================================================================
 */

// ID Google Sheets Database (BBPVP Bandung)
const SPREADSHEET_ID = '1Cvf1lrlZzvqjKsazVs4PXcsK6AiKOL0EUNWCC6ngz68';

// Konfigurasi Nama Sheet / Tab Database
const SHEET_NAMES = {
  EQUIPMENT: 'PERALATAN',
  LOANS: 'PEMINJAMAN',
  MAINTENANCE: 'PEMELIHARAAN',
  ADMIN: 'ADMIN_PETUGAS',
  USERS: 'DATA_USER',
  INSTRUCTORS: 'DATA_INSTRUKTUR',
};

// Keamanan Khusus Portal Admin (Maksimal 5 Petugas Resmi)
const ADMIN_REGISTRATION_KEY = 'BBPVP-TIK-2026'; // Kode Otorisasi Petugas untuk registrasi
const MAX_ADMIN_LIMIT = 5; // Batasan kuota petugas admin resmi

// Nama Folder di Google Drive untuk menyimpan Foto Wajah Peminjam
const DRIVE_FOLDER_NAME = 'Foto_Peminjam_Alat';

// Helper: Mengambil Spreadsheet (Support Container-bound maupun Standalone)
function getSpreadsheet() {
  try {
    const active = SpreadsheetApp.getActiveSpreadsheet();
    if (active) return active;
  } catch (e) {
    Logger.log('getActiveSpreadsheet gagal: ' + e.toString());
  }
  return SpreadsheetApp.openById(SPREADSHEET_ID);
}

// =========================================================================
// FUNGSI UNTUK OTORISASI PERTAMA KALI (Klik 'Jalankan' pada fungsi ini)
// =========================================================================
function authorizeAndTest() {
  const ss = getSpreadsheet();
  const sheets = ss.getSheets().map(function(s) { return s.getName(); });
  Logger.log('✅ BERHASIL TERHUBUNG KE DATABASE: ' + ss.getName());
  Logger.log('Daftar Tab: ' + sheets.join(', '));
  return 'Koneksi Berhasil: ' + ss.getName();
}

// Helper: Cari sheet tanpa sensitif huruf besar/kecil (misal pemeliharaan vs PEMELIHARAAN)
function getSheetSafe(ss, sheetName) {
  if (!ss) return null;
  const sheets = ss.getSheets();
  const target = String(sheetName || '').trim().toLowerCase();

  // 1. Coba pencarian persis case-insensitive
  for (let i = 0; i < sheets.length; i++) {
    if (sheets[i].getName().trim().toLowerCase() === target) {
      return sheets[i];
    }
  }

  // 2. Coba pencarian sebagian (substring match)
  for (let i = 0; i < sheets.length; i++) {
    const sName = sheets[i].getName().trim().toLowerCase();
    if (sName.includes(target) || target.includes(sName)) {
      return sheets[i];
    }
  }

  return ss.getSheetByName(sheetName);
}

// =========================================================================
// 1. GET REQUEST HANDLER (BACA DATA)
// =========================================================================
function doGet(e) {
  const action = (e && e.parameter && e.parameter.action) || 'getAll';

  try {
    if (action === 'getAll') {
      const data = getAllData();
      return createJsonResponse({ success: true, ...data });
    }

    if (action === 'getAdmins') {
      const result = handleGetAdmins();
      return createJsonResponse(result);
    }

    if (action === 'ping' || action === 'test') {
      return createJsonResponse({ success: true, message: 'Google Apps Script Backend Aktif & Terhubung!' });
    }

    return createJsonResponse({ success: false, message: 'Action GET tidak dikenali: ' + action });
  } catch (err) {
    return createJsonResponse({ success: false, message: err.toString() });
  }
}

// =========================================================================
// 2. POST REQUEST HANDLER (TULIS DATA & KIRIM EMAIL)
// =========================================================================
function doPost(e) {
  try {
    let payload = {};
    if (e.postData && e.postData.contents) {
      try {
        payload = JSON.parse(e.postData.contents);
      } catch (parseErr) {
        payload = e.parameter || {};
      }
    } else if (e.parameter) {
      payload = e.parameter;
    }

    const action = (e.parameter && e.parameter.action) || payload.action || '';

    // A. Tambah Peminjaman & Kirim Notifikasi Email Otomatis ke Gmail
    if (action === 'addLoan' || action === 'tambah_peminjaman') {
      const result = handleAddLoan(payload);
      return createJsonResponse(result);
    }

    // B. Konfirmasi Pengembalian Barang
    if (action === 'returnLoan' || action === 'kembalikan_peminjaman') {
      const result = handleReturnLoan(payload);
      return createJsonResponse(result);
    }

    // C. Tambah Peralatan Baru
    if (action === 'addEquipment') {
      const result = handleAddEquipment(payload);
      return createJsonResponse(result);
    }

    // D. Perbarui Data Peralatan
    if (action === 'updateEquipment') {
      const result = handleUpdateEquipment(payload);
      return createJsonResponse(result);
    }

    // E. Hapus Peralatan
    if (action === 'deleteEquipment') {
      const result = handleDeleteEquipment(payload);
      return createJsonResponse(result);
    }

    // F. Tambah Pemeliharaan Peralatan (Dengan Jumlah Rusak & Pengurangan Stok)
    if (action === 'addMaintenance') {
      const result = handleAddMaintenance(payload);
      return createJsonResponse(result);
    }

    // G. Selesaikan Pemeliharaan (Kembalikan Stok)
    if (action === 'completeMaintenance') {
      const result = handleCompleteMaintenance(payload);
      return createJsonResponse(result);
    }

    // H. Update Status Pemeliharaan (Belum Dikirim -> Dikirim / Dalam Servis)
    if (action === 'updateMaintenanceStatus') {
      const result = handleUpdateMaintenanceStatus(payload);
      return createJsonResponse(result);
    }

    // I. Lupa Kata Sandi (Kirim Sandi Baru ke Email Admin)
    if (action === 'forgotPassword') {
      const result = handleForgotPassword(payload);
      return createJsonResponse(result);
    }

    // J. Autentikasi Admin & Proteksi Keamanan 5 Petugas
    if (action === 'adminLogin') {
      const result = handleAdminLogin(payload);
      return createJsonResponse(result);
    }

    if (action === 'registerAdmin') {
      const result = handleRegisterAdmin(payload);
      return createJsonResponse(result);
    }

    if (action === 'getAdmins') {
      const result = handleGetAdmins();
      return createJsonResponse(result);
    }

    return createJsonResponse({ success: false, message: 'Action POST tidak dikenali: ' + action });
  } catch (err) {
    Logger.log('Error doPost: ' + err.toString());
    return createJsonResponse({ success: false, message: err.toString() });
  }
}

// =========================================================================
// 3. LOGIKA PEMINJAMAN & NOTIFIKASI EMAIL GMAIL
// =========================================================================

function handleAddLoan(payload) {
  const ss = getSpreadsheet();
  initSheetsIfNotExist(ss);
  
  const loanSheet = getSheetSafe(ss, SHEET_NAMES.LOANS);
  const equipSheet = getSheetSafe(ss, SHEET_NAMES.EQUIPMENT);

  // Normalisasi data input
  const idLoan = payload.id_peminjaman || payload.id_tiket || payload.id || ('PJ-' + Utilities.formatDate(new Date(), 'Asia/Jakarta', 'yyyyMM-') + Math.floor(100 + Math.random() * 900));
  const timestamp = payload.timestamp || Utilities.formatDate(new Date(), 'Asia/Jakarta', 'dd/MM/yyyy HH:mm:ss');
  const borrowerName = (payload.nama_lengkap || payload.borrowerName || '').toUpperCase();
  const email = (payload.email_aktif || payload.email || '').trim();
  const kejuruan = payload.kejuruan || '';
  const equipmentId = payload.nomor_barang || payload.equipmentId || '';
  const equipmentName = payload.nama_barang || payload.equipmentName || '';
  const qty = parseInt(payload.jumlah || payload.qty || 1);
  const borrowDate = payload.tanggal_peminjaman || payload.tgl_pinjam || payload.borrowDate || Utilities.formatDate(new Date(), 'Asia/Jakarta', 'yyyy-MM-dd');
  const returnDate = payload.tanggal_pengembalian || payload.tgl_kembali || payload.returnDate || '';
  const notes = payload.catatan || payload.borrowNotes || payload.keterangan || payload.catatan_peminjaman || payload.catatan_kondisi || '';
  const photoData = payload.foto_wajah || payload.photoUrl || payload.link_foto_drive || '';
  const status = 'Dipinjam';

  // Format Peralatan Dipinjam
  const peralatanDipinjam = equipmentName + ' (' + qty + ' Unit)';

  // 1. Simpan Foto Wajah ke Google Drive jika berupa data Base64
  let drivePhotoUrl = '';
  let driveFileId = '';

  if (photoData && photoData.indexOf('data:image') === 0) {
    try {
      const folder = getOrCreateFolder(DRIVE_FOLDER_NAME);
      const contentType = photoData.substring(5, photoData.indexOf(';'));
      const base64Data = photoData.substring(photoData.indexOf(',') + 1);
      const decodedBlob = Utilities.newBlob(Utilities.base64Decode(base64Data), contentType, idLoan + '_' + borrowerName.replace(/\s+/g, '_') + '.jpg');
      const file = folder.createFile(decodedBlob);
      file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
      driveFileId = file.getId();
      drivePhotoUrl = 'https://drive.google.com/uc?export=view&id=' + driveFileId;
    } catch (driveErr) {
      Logger.log('Gagal menyimpan foto ke Drive: ' + driveErr.toString());
      drivePhotoUrl = 'Error Simpan Drive: ' + driveErr.message;
    }
  } else if (photoData && photoData.indexOf('http') === 0) {
    drivePhotoUrl = photoData;
  }

  // 2. Simpan Baris ke Tab Sheet PEMINJAMAN (Dinamis sesuai urutan header kolom database Anda)
  let headers = loanSheet.getLastRow() > 0 
    ? loanSheet.getRange(1, 1, 1, Math.max(loanSheet.getLastColumn(), 1)).getValues()[0].map(function(h) { return String(h || '').trim().toLowerCase(); })
    : [];

  // Periksa apakah kolom 'catatan' sudah ada di header sheet
  let hasNotesCol = false;
  for (let c = 0; c < headers.length; c++) {
    if (headers[c].includes('catatan') || headers[c].includes('keterangan') || headers[c].includes('note')) {
      hasNotesCol = true;
      break;
    }
  }

  // Jika kolom catatan belum ada di spreadsheet, otomatis buat kolom 'catatan' di baris header
  if (!hasNotesCol && loanSheet.getLastRow() > 0) {
    const nextCol = loanSheet.getLastColumn() + 1;
    loanSheet.getRange(1, nextCol).setValue('catatan');
    loanSheet.getRange(1, nextCol).setFontWeight('bold');
    headers = loanSheet.getRange(1, 1, 1, nextCol).getValues()[0].map(function(h) { return String(h || '').trim().toLowerCase(); });
  }

  let rowToAppend = [];
  if (headers.length > 0 && headers[0] !== '') {
    for (let c = 0; c < headers.length; c++) {
      const h = headers[c];
      if (h === 'id_peminjaman' || h === 'id_tiket' || h === 'id' || h.includes('id_peminjaman')) {
        rowToAppend.push(idLoan);
      } else if (h === 'timestamp' || h.includes('time') || (h.includes('waktu') && !h.includes('kembali'))) {
        rowToAppend.push(timestamp);
      } else if (h.includes('nama_lengkap') || h.includes('peminjam') || (h.includes('nama') && !h.includes('barang') && !h.includes('peralatan'))) {
        rowToAppend.push(borrowerName);
      } else if (h.includes('whatsapp') || h.includes('email') || h.includes('kontak') || h.includes('telepon')) {
        rowToAppend.push(email);
      } else if (h.includes('kejuruan') || h.includes('jurusan')) {
        rowToAppend.push(kejuruan);
      } else if (h.includes('nomor_barang') || h === 'equipmentid' || h.includes('id_barang')) {
        rowToAppend.push(equipmentId);
      } else if (h.includes('nama_barang') || h.includes('peralatan') || h.includes('alat') || (h.includes('barang') && !h.includes('nomor'))) {
        rowToAppend.push(equipmentName || peralatanDipinjam);
      } else if (h === 'jumlah' || h === 'qty' || h.includes('jumlah') || h.includes('qty')) {
        rowToAppend.push(qty);
      } else if (h.includes('tgl_pinjam') || h.includes('tanggal_peminjaman') || (h.includes('pinjam') && !h.includes('peralatan') && !h.includes('id') && !h.includes('catatan'))) {
        rowToAppend.push(borrowDate);
      } else if (h.includes('tgl_kembali') || h.includes('tanggal_pengembalian') || (h.includes('kembali') && !h.includes('waktu'))) {
        rowToAppend.push(returnDate);
      } else if (h.includes('catatan_pengembalian') || (h.includes('catatan') && h.includes('kembali')) || h.includes('return_note')) {
        rowToAppend.push(''); // Catatan pengembalian KOSONG saat awal pinjam
      } else if (h.includes('kondisi') || h.includes('condition')) {
        rowToAppend.push(''); // Kondisi pengembalian KOSONG saat awal pinjam
      } else if (h.includes('catatan') || h.includes('keterangan') || h.includes('note')) {
        rowToAppend.push(notes);
      } else if (h.includes('status')) {
        rowToAppend.push(status);
      } else if (h.includes('foto') || h.includes('link_foto') || h.includes('photo')) {
        rowToAppend.push(drivePhotoUrl);
      } else if (h.includes('file_id') || h.includes('drive')) {
        rowToAppend.push(driveFileId);
      } else if (h.includes('waktu_dikembalikan') || (h.includes('waktu') && h.includes('kembali'))) {
        rowToAppend.push('');
      } else {
        rowToAppend.push('');
      }
    }
  } else {
    loanSheet.appendRow(['id_peminjaman', 'timestamp', 'nama_lengkap', 'no_whatsapp', 'kejuruan', 'nomor_barang', 'nama_barang', 'jumlah', 'tgl_pinjam', 'tgl_kembali', 'catatan', 'status', 'link_foto_drive', 'file_id_drive', 'waktu_dikembalikan']);
    rowToAppend = [
      idLoan,
      timestamp,
      borrowerName,
      email,
      kejuruan,
      equipmentId,
      equipmentName,
      qty,
      borrowDate,
      returnDate,
      notes,
      status,
      drivePhotoUrl,
      driveFileId,
      ''
    ];
  }
  loanSheet.appendRow(rowToAppend);

  // 3. Kurangi Stok Kuantitas Tersedia di Tab PERALATAN
  if (equipSheet && (equipmentId || equipmentName)) {
    updateEquipmentStock(equipSheet, equipmentId || equipmentName, -qty);
  }

  // 4. KIRIM EMAIL NOTIFIKASI OTOMATIS KE GMAIL PEMINJAM
  let emailSent = false;
  let emailError = null;

  if (email && email.indexOf('@') !== -1) {
    try {
      emailSent = sendLoanEmailNotification({
        id: idLoan,
        borrowerName: borrowerName,
        email: email,
        kejuruan: kejuruan,
        equipmentId: equipmentId,
        equipmentName: equipmentName,
        qty: qty,
        borrowDate: borrowDate,
        returnDate: returnDate,
        notes: notes,
        photoUrl: drivePhotoUrl
      });
    } catch (mailErr) {
      Logger.log('Gagal kirim email: ' + mailErr.toString());
      emailError = mailErr.toString();
    }
  }

  return {
    success: true,
    message: 'Data peminjaman berhasil dicatat ke spreadsheet.',
    id_peminjaman: idLoan,
    drivePhotoUrl: drivePhotoUrl,
    driveFileId: driveFileId,
    emailSent: emailSent,
    emailError: emailError
  };
}

/**
 * Mengirim email konfirmasi peminjaman dengan template HTML profesional
 */
function sendLoanEmailNotification(data) {
  const subject = '📋 [BUKTI PEMINJAMAN] ' + data.equipmentName + ' (' + data.id + ') - BBPVP Bandung';

  const htmlBody = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; max-width: 600px; margin: 0 auto; background-color: #ffffff; border: 1px solid #e2e8f0; border-radius: 20px; overflow: hidden; box-shadow: 0 10px 25px rgba(0,0,0,0.06);">
      
      <!-- Header Banner -->
      <div style="background: linear-gradient(135deg, #1e3a8a 0%, #2563eb 100%); padding: 30px 24px; text-align: center; color: #ffffff;">
        <h1 style="margin: 0; font-size: 22px; font-weight: 900; letter-spacing: 0.5px;">BBPVP BANDUNG</h1>
        <p style="margin: 6px 0 0 0; font-size: 13px; opacity: 0.9; font-weight: 500;">Sistem Manajemen Peminjaman Peralatan & Inventaris</p>
      </div>

      <!-- Badge Konfirmasi -->
      <div style="padding: 24px 24px 0 24px;">
        <div style="background-color: #ecfdf5; border: 1px solid #a7f3d0; border-radius: 14px; padding: 14px 18px; text-align: center;">
          <h2 style="margin: 0; color: #065f46; font-size: 16px; font-weight: 800;">✅ Pengajuan Peminjaman Telah Diterima</h2>
          <p style="margin: 4px 0 0 0; font-size: 12px; color: #047857;">Email ini adalah bukti resmi verifikasi peminjaman barang Anda.</p>
        </div>
      </div>

      <!-- Body Konten -->
      <div style="padding: 20px 24px 24px 24px;">
        <p style="font-size: 14px; color: #334155; margin-top: 0;">Halo <b>${data.borrowerName}</b>,</p>
        <p style="font-size: 13px; color: #64748b; line-height: 1.6; margin-bottom: 20px;">
          Terima kasih telah mengisi formulir peminjaman peralatan. Data Anda telah diverifikasi dan tersimpan secara otomatis di basis data inventaris kami.
        </p>

        <!-- Tabel Detail Peminjaman -->
        <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 14px; overflow: hidden; margin-bottom: 20px;">
          <div style="background-color: #f1f5f9; padding: 10px 16px; border-bottom: 1px solid #e2e8f0;">
            <span style="font-size: 11px; font-weight: 800; color: #475569; text-transform: uppercase; letter-spacing: 0.5px;">Rincian Transaksi Peminjaman</span>
          </div>
          <table style="width: 100%; border-collapse: collapse; font-size: 13px;">
            <tr style="border-bottom: 1px solid #e2e8f0;">
              <td style="padding: 10px 16px; color: #64748b; width: 42%;">ID Peminjaman / Tiket</td>
              <td style="padding: 10px 16px; font-weight: 800; color: #1e40af; font-family: monospace; font-size: 14px;">${data.id}</td>
            </tr>
            <tr style="border-bottom: 1px solid #e2e8f0;">
              <td style="padding: 10px 16px; color: #64748b;">Nama Peminjam</td>
              <td style="padding: 10px 16px; font-weight: 700; color: #0f172a;">${data.borrowerName}</td>
            </tr>
            <tr style="border-bottom: 1px solid #e2e8f0;">
              <td style="padding: 10px 16px; color: #64748b;">Kejuruan / Jurusan</td>
              <td style="padding: 10px 16px; font-weight: 600; color: #334155;">${data.kejuruan}</td>
            </tr>
            <tr style="border-bottom: 1px solid #e2e8f0;">
              <td style="padding: 10px 16px; color: #64748b;">Peralatan Dipinjam</td>
              <td style="padding: 10px 16px; font-weight: 800; color: #0f172a;">
                ${data.equipmentName} <span style="display: inline-block; background-color: #dbeafe; color: #1e40af; font-size: 11px; padding: 2px 8px; border-radius: 6px; font-weight: 700; margin-left: 4px;">${data.qty} Unit</span>
              </td>
            </tr>
            <tr style="border-bottom: 1px solid #e2e8f0;">
              <td style="padding: 10px 16px; color: #64748b;">Tanggal Peminjaman</td>
              <td style="padding: 10px 16px; font-weight: 600; color: #334155;">${data.borrowDate}</td>
            </tr>
            <tr style="border-bottom: 1px solid #e2e8f0; background-color: #fef2f2;">
              <td style="padding: 10px 16px; color: #991b1b; font-weight: 700;">Batas Waktu Pengembalian</td>
              <td style="padding: 10px 16px; font-weight: 900; color: #dc2626; font-size: 14px;">${data.returnDate}</td>
            </tr>
            ${data.notes ? `
            <tr style="border-bottom: 1px solid #e2e8f0;">
              <td style="padding: 10px 16px; color: #64748b;">Catatan Kondisi Alat</td>
              <td style="padding: 10px 16px; font-weight: 600; color: #334155; font-style: italic;">"${data.notes}"</td>
            </tr>` : ''}
            <tr>
              <td style="padding: 10px 16px; color: #64748b;">Status Saat Ini</td>
              <td style="padding: 10px 16px;">
                <span style="background-color: #fef3c7; color: #92400e; font-weight: 800; padding: 4px 10px; border-radius: 6px; font-size: 11px; border: 1px solid #fde68a;">Dipinjam</span>
              </td>
            </tr>
          </table>
        </div>

        <!-- Ketentuan & Peringatan -->
        <div style="background-color: #fffbeb; border: 1px solid #fef08a; border-radius: 14px; padding: 16px; margin-bottom: 20px;">
          <h4 style="margin: 0 0 8px 0; color: #92400e; font-size: 12px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.5px;">
            ⚠️ Ketentuan & Kewajiban Peminjam:
          </h4>
          <ul style="margin: 0; padding-left: 18px; font-size: 12px; color: #78350f; line-height: 1.5;">
            <li>Wajib mengembalikan peralatan sebelum atau paling lambat pada tanggal <b>${data.returnDate}</b>.</li>
            <li>Peralatan harus dikembalikan dalam keadaan bersih, lengkap, dan berfungsi normal.</li>
            <li>Segala bentuk kerusakan atau kehilangan menjadi tanggung jawab peminjam.</li>
            <li>Tunjukkan email ini atau ID Tiket <b>(${data.id})</b> saat proses pengembalian kepada petugas bengkel/lab.</li>
          </ul>
        </div>

        <p style="font-size: 12px; color: #94a3b8; text-align: center; margin-bottom: 0;">
          Terima kasih atas kerja samanya dalam merawat peralatan dan fasilitas pelatihan BBPVP Bandung.
        </p>
      </div>

      <!-- Footer -->
      <div style="background-color: #f8fafc; border-top: 1px solid #e2e8f0; padding: 20px; text-align: center; color: #94a3b8; font-size: 11px;">
        <p style="margin: 0; font-weight: 700; color: #475569;">Balai Besar Pelatihan Vokasi dan Produktivitas (BBPVP) Bandung</p>
        <p style="margin: 4px 0 0 0; color: #64748b;">Kementerian Ketenagakerjaan Republik Indonesia</p>
        <p style="margin: 4px 0 0 0; color: #94a3b8;">Jl. Gatot Subroto No.170, Bandung, Jawa Barat</p>
        <p style="margin: 8px 0 0 0; font-size: 10px; color: #cbd5e1;">(Pesan dibuat secara otomatis oleh sistem, mohon tidak membalas email ini)</p>
      </div>

    </div>
  `;

  try {
    MailApp.sendEmail({
      to: data.email,
      subject: subject,
      htmlBody: htmlBody
    });
    return true;
  } catch (err1) {
    Logger.log('MailApp gagal, fallback ke GmailApp: ' + err1.toString());
    try {
      GmailApp.sendEmail(data.email, subject, '', {
        htmlBody: htmlBody,
        name: 'Inventaris BBPVP Bandung'
      });
      return true;
    } catch (err2) {
      Logger.log('GmailApp juga gagal: ' + err2.toString());
      throw err2;
    }
  }
}

// =========================================================================
// 4. LOGIKA PENGEMBALIAN & MANAJEMEN INVENTARIS
// =========================================================================

function handleReturnLoan(payload) {
  const ss = getSpreadsheet();
  const loanSheet = getSheetSafe(ss, SHEET_NAMES.LOANS);
  const equipSheet = getSheetSafe(ss, SHEET_NAMES.EQUIPMENT);

  const rawId = String(payload.id_peminjaman || payload.id_tiket || payload.loanId || payload.id || '').trim();
  const targetId = rawId.toLowerCase().replace(/\s+/g, '');
  const borrowerName = String(payload.borrowerName || payload.nama_lengkap || '').trim().toLowerCase();
  const equipmentId = payload.nomor_barang || payload.equipmentId || '';
  const qty = parseInt(payload.jumlah || payload.qty || 1);

  if (!loanSheet) throw new Error('Sheet PEMINJAMAN tidak ditemukan');

  const rows = loanSheet.getDataRange().getValues();
  if (rows.length <= 1) return { success: false, message: 'Data peminjaman kosong' };

  // 1. Cari indeks kolom secara dinamis dari baris header (baris 1)
  const headers = rows[0].map(function(h) { return String(h || '').trim().toLowerCase(); });
  let colId = -1, colName = -1, colEqId = -1, colEqName = -1, colQty = -1;
  let statusColIndex = -1, returnTimeColIndex = -1, conditionColIndex = -1, returnNotesColIndex = -1;

  for (let c = 0; c < headers.length; c++) {
    const h = headers[c];
    if (h === 'id_peminjaman' || h === 'id_tiket' || h === 'id' || h.includes('tiket') || h.includes('id_peminjaman')) colId = c;
    else if (h.includes('nama_lengkap') || h.includes('peminjam') || (h.includes('nama') && !h.includes('barang') && !h.includes('peralatan'))) colName = c;
    else if (h.includes('nomor_barang') || h === 'equipmentid' || h.includes('id_barang')) colEqId = c;
    else if (h.includes('nama_barang') || h.includes('peralatan') || h.includes('alat') || (h.includes('barang') && !h.includes('nomor'))) colEqName = c;
    else if (h === 'jumlah' || h === 'qty' || h.includes('jumlah') || h.includes('qty')) colQty = c;
    else if (h === 'status' || h.includes('status')) statusColIndex = c + 1;
    else if (h.includes('waktu_dikembalikan') || h.includes('tgl_kembali_aktual') || (h.includes('waktu') && h.includes('kembali'))) returnTimeColIndex = c + 1;
    else if (h.includes('kondisi') || h.includes('condition')) conditionColIndex = c + 1;
    else if (h.includes('catatan_pengembalian') || h.includes('return_notes') || (h.includes('catatan') && h.includes('kembali'))) returnNotesColIndex = c + 1;
  }

  // Jika kolom status belum terdeteksi dari header, cari di baris header secara fleksibel
  if (statusColIndex === -1) {
    for (let c = 0; c < headers.length; c++) {
      if (headers[c].indexOf('stat') !== -1) {
        statusColIndex = c + 1;
        break;
      }
    }
  }

  // Jika kolom kondisi atau catatan_pengembalian belum ada di header, buat kolom baru
  if (conditionColIndex === -1 && loanSheet.getLastRow() > 0) {
    const nextCol = loanSheet.getLastColumn() + 1;
    loanSheet.getRange(1, nextCol).setValue('kondisi');
    loanSheet.getRange(1, nextCol).setFontWeight('bold');
    conditionColIndex = nextCol;
  }
  if (returnNotesColIndex === -1 && loanSheet.getLastRow() > 0) {
    const nextCol = loanSheet.getLastColumn() + 1;
    loanSheet.getRange(1, nextCol).setValue('catatan_pengembalian');
    loanSheet.getRange(1, nextCol).setFontWeight('bold');
    returnNotesColIndex = nextCol;
  }

  // 2. Cari baris peminjaman yang cocok berdasarkan ID tiket di seluruh kolom atau nama peminjam
  let updated = false;
  for (let i = 1; i < rows.length; i++) {
    const r = rows[i];
    
    // Pencocokan ID tiket di baris ini
    let matchId = false;
    if (targetId) {
      // 1. Prioritaskan kolom ID tiket utama (colId atau kolom 0)
      const primaryIdCol = colId !== -1 ? colId : 0;
      const primaryIdVal = String(r[primaryIdCol] || '').trim().toLowerCase().replace(/\s+/g, '');
      if (primaryIdVal === targetId || (primaryIdVal.length >= 6 && primaryIdVal.indexOf(targetId) !== -1) || (targetId.length >= 6 && targetId === primaryIdVal)) {
        matchId = true;
      }

      // 2. Jika belum cocok, periksa kolom lain HANYA jika nilainya persis sama dengan targetId atau diawali pj-
      if (!matchId) {
        for (let c = 0; c < r.length; c++) {
          const cellVal = String(r[c] || '').trim().toLowerCase().replace(/\s+/g, '');
          if (cellVal && cellVal === targetId) {
            matchId = true;
            break;
          }
          if (cellVal && targetId.length >= 6 && cellVal.indexOf(targetId) !== -1 && cellVal.indexOf('pj-') !== -1) {
            matchId = true;
            break;
          }
        }
      }
    }

    // Pencocokan nama peminjam HANYA jika ID tiket sama sekali tidak disediakan
    const rowName = colName !== -1 ? String(r[colName] || '').trim().toLowerCase() : '';
    const matchName = !targetId && borrowerName && rowName && (rowName === borrowerName);

    if (matchId || matchName) {
      // Tentukan kolom status yang tepat: gunakan statusColIndex dari header, atau cari cell yang berisi 'Dipinjam'
      let targetStatusCol = statusColIndex;
      if (targetStatusCol === -1) {
        for (let c = 0; c < r.length; c++) {
          const val = String(r[c] || '').trim().toLowerCase();
          if (val === 'dipinjam' || val.indexOf('pinjam') !== -1) {
            targetStatusCol = c + 1;
            break;
          }
        }
      }
      if (targetStatusCol === -1) targetStatusCol = 12; // Fallback kolom L

      const prevStatus = String(r[targetStatusCol - 1] || '').trim();
      
      // Update status menjadi 'Dikembalikan'
      loanSheet.getRange(i + 1, targetStatusCol).setValue('Dikembalikan');

      // Bersihkan juga cell lain di baris ini jika sempat tertulis 'Dipinjam' karena pergeseran kolom terdahulu
      for (let c = 0; c < r.length; c++) {
        const val = String(r[c] || '').trim().toLowerCase();
        if (val === 'dipinjam') {
          loanSheet.getRange(i + 1, c + 1).setValue('Dikembalikan');
        }
      }

      // Update cap waktu pengembalian
      if (returnTimeColIndex !== -1) {
        const nowStr = Utilities.formatDate(new Date(), 'Asia/Jakarta', 'dd/MM/yyyy, HH:mm:ss');
        loanSheet.getRange(i + 1, returnTimeColIndex).setValue(nowStr);
      }

      // Update kondisi alat saat dikembalikan
      if (conditionColIndex !== -1 && (payload.condition || payload.kondisi_barang)) {
        loanSheet.getRange(i + 1, conditionColIndex).setValue(payload.condition || payload.kondisi_barang);
      }

      // Update catatan pengembalian
      if (returnNotesColIndex !== -1 && (payload.returnNotes || payload.catatan_pengembalian)) {
        loanSheet.getRange(i + 1, returnNotesColIndex).setValue(payload.returnNotes || payload.catatan_pengembalian);
      }

      updated = true;

      // Ambil eqId dan qty dari baris spreadsheet
      const rowEqId = colEqId !== -1 ? String(r[colEqId] || '') : '';
      const rowEqName = colEqName !== -1 ? String(r[colEqName] || '') : '';
      const rowQty = (colQty !== -1 && Number(r[colQty])) ? Number(r[colQty]) : qty;
      const targetEquip = equipmentId || rowEqId || payload.nama_barang || payload.equipmentName || rowEqName;
      const returnQty = qty || rowQty || 1;

      // 3. Kembalikan stok peralatan HANYA jika sebelumnya belum berstatus 'Dikembalikan'
      if (!prevStatus.toLowerCase().includes('kembali') && equipSheet && targetEquip) {
        updateEquipmentStock(equipSheet, targetEquip, returnQty);
      }

      // Sinkronkan juga kondisi alat di tab PERALATAN (Baik / Bagus maupun Rusak)
      if (equipSheet && targetEquip && (payload.condition || payload.kondisi_barang)) {
        updateEquipmentCondition(equipSheet, targetEquip, payload.condition || payload.kondisi_barang);
      }
      break;
    }
  }

  return { 
    success: updated, 
    message: updated ? 'Status peminjaman berhasil diubah menjadi Dikembalikan di Spreadsheet.' : 'Data peminjaman tidak ditemukan di baris spreadsheet.', 
    loanId: rawId, 
    updated: updated 
  };
}

function handleAddEquipment(payload) {
  const ss = getSpreadsheet();
  initSheetsIfNotExist(ss);
  const sheet = getSheetSafe(ss, SHEET_NAMES.EQUIPMENT);

  const newId = payload.nomor_barang || payload.id || ('EQ-' + String(sheet.getLastRow()).padStart(3, '0'));
  const name = payload.nama_barang || payload.name || '';
  const cat = payload.kategori || payload.category || 'Umum';
  const total = Number(payload.kuantitas_total || payload.totalQty || 1);
  const avail = Number(payload.kuantitas_tersedia || payload.availableQty || total);
  const status = payload.status || (avail > 0 ? 'Tersedia' : 'Habis');
  const loc = payload.lokasi || payload.location || '';
  const desc = payload.deskripsi || payload.description || payload.note || payload.deskrisi || '';

  const headers = sheet.getLastRow() > 0 
    ? sheet.getRange(1, 1, 1, Math.max(sheet.getLastColumn(), 8)).getValues()[0].map(function(h) { return String(h || '').trim().toLowerCase(); })
    : [];

  let rowToAppend = [];
  if (headers.length > 0 && headers[0] !== '') {
    for (let c = 0; c < headers.length; c++) {
      const h = headers[c];
      if (h.includes('nomor') || h === 'id' || h.includes('id_barang') || h.includes('kode')) rowToAppend.push(newId);
      else if (h.includes('nama')) rowToAppend.push(name);
      else if (h.includes('kategori') || h.includes('category') || h.includes('lantai')) rowToAppend.push(cat);
      else if (h.includes('total')) rowToAppend.push(total);
      else if (h.includes('tersedia') || h.includes('available') || h.includes('stok') || h.includes('qty')) rowToAppend.push(avail);
      else if (h.includes('status')) rowToAppend.push(status);
      else if (h.includes('lokasi') || h.includes('location')) rowToAppend.push(loc);
      else if (h.includes('deskripsi') || h.includes('description') || h.includes('note') || h.includes('deskrisi') || h.includes('keterangan')) rowToAppend.push(desc);
      else rowToAppend.push('');
    }
  } else {
    sheet.appendRow(['nomor_barang', 'nama_barang', 'kategori', 'kuantitas_total', 'kuantitas_tersedia', 'status', 'lokasi', 'deskripsi']);
    rowToAppend = [newId, name, cat, total, avail, status, loc, desc];
  }
  sheet.appendRow(rowToAppend);

  return { success: true, message: 'Peralatan berhasil ditambahkan.', id: newId };
}

function handleUpdateEquipment(payload) {
  const ss = getSpreadsheet();
  const sheet = getSheetSafe(ss, SHEET_NAMES.EQUIPMENT);
  if (!sheet) throw new Error('Sheet PERALATAN tidak ditemukan');

  const targetId = String(payload.nomor_barang || payload.id).trim().toLowerCase();
  const rows = sheet.getDataRange().getValues();
  if (rows.length <= 1) return { success: false, message: 'Data peralatan kosong' };

  const headers = rows[0].map(function(h) { return String(h || '').trim().toLowerCase(); });
  let colId = 0, colName = 1, colCat = 2, colTotal = 3, colAvail = 4, colStatus = 5, colLoc = 6, colDesc = 7, colCond = -1;

  for (let c = 0; c < headers.length; c++) {
    const h = headers[c];
    if (h.includes('nomor') || h === 'id' || h.includes('kode')) colId = c;
    else if (h.includes('nama')) colName = c;
    else if (h.includes('kategori') || h.includes('category')) colCat = c;
    else if (h.includes('total')) colTotal = c;
    else if (h.includes('tersedia') || h.includes('available') || h.includes('stok') || h.includes('qty')) colAvail = c;
    else if (h.includes('status')) colStatus = c;
    else if (h.includes('lokasi') || h.includes('location')) colLoc = c;
    else if (h.includes('deskripsi') || h.includes('description') || h.includes('note') || h.includes('deskrisi')) colDesc = c;
    else if (h.includes('kondisi') || h.includes('condition')) colCond = c;
  }

  for (let i = 1; i < rows.length; i++) {
    const rowId = String(rows[i][colId] || '').trim().toLowerCase();
    if (rowId === targetId || rowId.replace(/\s+/g, '') === targetId.replace(/\s+/g, '')) {
      if (payload.nama_barang || payload.name) sheet.getRange(i + 1, colName + 1).setValue(payload.nama_barang || payload.name);
      if (payload.kategori || payload.category) sheet.getRange(i + 1, colCat + 1).setValue(payload.kategori || payload.category);
      if (payload.kuantitas_total !== undefined || payload.totalQty !== undefined) {
        sheet.getRange(i + 1, colTotal + 1).setValue(Number(payload.kuantitas_total ?? payload.totalQty));
      }
      if (payload.kuantitas_tersedia !== undefined || payload.availableQty !== undefined) {
        sheet.getRange(i + 1, colAvail + 1).setValue(Number(payload.kuantitas_tersedia ?? payload.availableQty));
      }
      if (payload.status) sheet.getRange(i + 1, colStatus + 1).setValue(payload.status);
      if (payload.lokasi || payload.location) sheet.getRange(i + 1, colLoc + 1).setValue(payload.lokasi || payload.location);
      if (payload.deskripsi || payload.description || payload.note || payload.deskrisi) {
        sheet.getRange(i + 1, colDesc + 1).setValue(payload.deskripsi || payload.description || payload.note || payload.deskrisi);
      }
      if (colCond !== -1 && (payload.kondisi_barang || payload.condition)) {
        sheet.getRange(i + 1, colCond + 1).setValue(payload.kondisi_barang || payload.condition);
      }
      return { success: true, message: 'Peralatan berhasil diperbarui.' };
    }
  }

  return { success: false, message: 'Peralatan dengan ID ' + targetId + ' tidak ditemukan.' };
}

function handleDeleteEquipment(payload) {
  const ss = getSpreadsheet();
  const sheet = getSheetSafe(ss, SHEET_NAMES.EQUIPMENT);
  if (!sheet) throw new Error('Sheet PERALATAN tidak ditemukan');

  const targetId = String(payload.nomor_barang || payload.id);
  const rows = sheet.getDataRange().getValues();

  for (let i = 1; i < rows.length; i++) {
    if (String(rows[i][0]) === targetId) {
      sheet.deleteRow(i + 1);
      return { success: true, message: 'Peralatan berhasil dihapus.' };
    }
  }

  return { success: false, message: 'Peralatan dengan ID ' + targetId + ' tidak ditemukan.' };
}

// =========================================================================
// 4.1 LOGIKA PEMELIHARAAN (DENGAN JUMLAH RUSAK & AUTO PENGURANGAN STOK)
// =========================================================================

function handleAddMaintenance(payload) {
  const ss = getSpreadsheet();
  initSheetsIfNotExist(ss);
  const sheet = getSheetSafe(ss, SHEET_NAMES.MAINTENANCE);
  const equipSheet = getSheetSafe(ss, SHEET_NAMES.EQUIPMENT);

  if (!sheet) throw new Error('Sheet PEMELIHARAAN tidak ditemukan');

  const id = payload.id_pemeliharaan || payload.id || ('MT-' + Utilities.formatDate(new Date(), 'Asia/Jakarta', 'yyyyMM-') + Math.floor(10 + Math.random() * 90));
  const eqId = payload.nomor_barang || payload.equipmentId || '';
  const eqName = payload.nama_barang || payload.equipmentName || '';
  const qty = parseInt(payload.jumlah_rusak || payload.jumlah || payload.qty || 1);
  const maintDate = payload.tgl_servis || payload.maintenanceDate || Utilities.formatDate(new Date(), 'Asia/Jakarta', 'yyyy-MM-dd');
  const type = payload.jenis_perawatan || payload.type || 'Perbaikan Kerusakan';
  const notes = payload.catatan_kerusakan || payload.notes || payload.issue || '';
  const technician = payload.teknisi || payload.technician || 'Petugas Lab';
  const cost = Number(payload.biaya || payload.cost || 0);
  const status = payload.status || 'Belum Dikirim';

  // Periksa apakah sheet kosong / belum ada header
  const rows = sheet.getDataRange().getValues();
  if (rows.length === 0) {
    sheet.appendRow(['id_pemeliharaan', 'nomor_barang', 'nama_barang', 'jumlah_rusak', 'tgl_servis', 'jenis_perawatan', 'catatan_kerusakan', 'teknisi', 'biaya', 'status']);
  }

  // Tulis baris baru ke sheet PEMELIHARAAN
  sheet.appendRow([
    id,
    eqId,
    eqName,
    qty,
    maintDate,
    type,
    notes,
    technician,
    cost,
    status
  ]);

  // Kurangi stok kuantitas tersedia di tab PERALATAN sebesar unit yang rusak
  if (equipSheet && (eqId || eqName)) {
    updateEquipmentStock(equipSheet, eqId || eqName, -qty);
  }

  return { 
    success: true, 
    message: 'Data pemeliharaan (' + qty + ' unit) berhasil dicatat ke spreadsheet.',
    id: id,
    qty: qty
  };
}

function handleCompleteMaintenance(payload) {
  const ss = getSpreadsheet();
  const sheet = getSheetSafe(ss, SHEET_NAMES.MAINTENANCE);
  const equipSheet = getSheetSafe(ss, SHEET_NAMES.EQUIPMENT);

  const mtId = String(payload.id_pemeliharaan || payload.id || payload.maintenanceId || '').trim().toLowerCase();
  let eqId = payload.nomor_barang || payload.equipmentId || '';
  let eqName = payload.nama_barang || payload.equipmentName || '';
  let qty = parseInt(payload.jumlah_rusak || payload.jumlah || payload.qty || 0);

  let updated = false;

  if (sheet) {
    const rows = sheet.getDataRange().getValues();
    if (rows.length > 1) {
      const headers = rows[0].map(function(h) { return String(h).trim().toLowerCase(); });
      
      let colId = 0;
      let colStatus = rows[0].length - 1;
      let colQty = -1;
      let colEqId = -1;
      let colEqName = -1;

      for (let c = 0; c < headers.length; c++) {
        const h = headers[c];
        if (h === 'id' || h === 'id_pemeliharaan' || h.includes('id_pemeliharaan')) colId = c;
        else if (h.includes('status')) colStatus = c;
        else if (h.includes('jumlah') || h.includes('qty') || h.includes('rusak')) colQty = c;
        else if (h.includes('nomor') || h.includes('equipmentid') || h === 'id_barang') colEqId = c;
        else if (h.includes('nama') || h.includes('equipmentname') || h === 'barang') colEqName = c;
      }

      for (let i = 1; i < rows.length; i++) {
        const rowId = String(rows[i][colId] || '').trim().toLowerCase();
        if (rowId === mtId || (rowId && (rowId.includes(mtId) || mtId.includes(rowId)))) {
          sheet.getRange(i + 1, colStatus + 1).setValue('Selesai');
          if (!qty && colQty !== -1) {
            qty = Number(rows[i][colQty]) || 1;
          }
          if (!eqId && colEqId !== -1) {
            eqId = rows[i][colEqId];
          }
          if (!eqName && colEqName !== -1) {
            eqName = rows[i][colEqName];
          }
          updated = true;
          break;
        }
      }
    }
  }

  if (!qty) qty = 1;

  // Kembalikan stok kuantitas tersedia di tab PERALATAN
  if (equipSheet && (eqId || eqName)) {
    updateEquipmentStock(equipSheet, eqId || eqName, qty);
  }

  return { 
    success: true, 
    message: 'Pemeliharaan selesai, ' + qty + ' unit telah dikembalikan ke stok tersedia.', 
    updated: updated, 
    qty: qty 
  };
}

function handleUpdateMaintenanceStatus(payload) {
  const ss = getSpreadsheet();
  const sheet = getSheetSafe(ss, SHEET_NAMES.MAINTENANCE);

  const mtId = String(payload.id_pemeliharaan || payload.id || payload.maintenanceId || '').trim().toLowerCase();
  const newStatus = payload.status || 'Dikirim / Dalam Servis';

  if (newStatus.toLowerCase().includes('selesai')) {
    return handleCompleteMaintenance(payload);
  }

  if (!sheet) throw new Error('Sheet PEMELIHARAAN tidak ditemukan');

  const rows = sheet.getDataRange().getValues();
  if (rows.length <= 1) {
    throw new Error('Data pemeliharaan kosong di spreadsheet');
  }

  const headers = rows[0].map(function(h) { return String(h).trim().toLowerCase(); });
  let colId = 0;
  let colStatus = -1;

  for (let c = 0; c < headers.length; c++) {
    const h = headers[c];
    if (h === 'id' || h === 'id_pemeliharaan' || h.includes('id_pemeliharaan')) colId = c;
    else if (h.includes('status')) colStatus = c;
  }

  if (colStatus === -1) {
    colStatus = rows[0].length - 1;
  }

  let updated = false;
  for (let i = 1; i < rows.length; i++) {
    const rowId = String(rows[i][colId] || '').trim().toLowerCase();
    if (rowId === mtId || (rowId && (rowId.includes(mtId) || mtId.includes(rowId)))) {
      sheet.getRange(i + 1, colStatus + 1).setValue(newStatus);
      updated = true;
      break;
    }
  }

  return {
    success: true,
    message: 'Status pemeliharaan berhasil diubah menjadi: ' + newStatus,
    id: mtId,
    status: newStatus,
    updated: updated
  };
}

// =========================================================================
// 4.5. MANAJEMEN AUTENTIKASI ADMIN & KEAMANAN 5 PETUGAS
// =========================================================================

function handleAdminLogin(payload) {
  const ss = getSpreadsheet();
  initSheetsIfNotExist(ss);
  const sheet = getSheetSafe(ss, SHEET_NAMES.ADMIN);
  if (!sheet) throw new Error('Sheet ADMIN_PETUGAS tidak ditemukan');

  const email = String(payload.email || '').trim().toLowerCase();
  const password = String(payload.password || '');

  if (!email || !password) {
    return { success: false, message: 'Email dan kata sandi wajib diisi.' };
  }

  const rows = sheet.getDataRange().getValues();
  if (rows.length <= 1) {
    return { success: false, message: 'Belum ada data admin terdaftar.' };
  }

  const headers = rows[0].map(function(h) { return String(h || '').trim().toLowerCase(); });
  const colId = headers.indexOf('id_admin');
  const colName = headers.indexOf('nama_lengkap');
  const colEmail = headers.indexOf('email');
  const colPass = headers.indexOf('password');
  const colRole = headers.indexOf('role');
  const colStatus = headers.indexOf('status');
  const colLastLogin = headers.indexOf('terakhir_login');

  let adminFound = null;
  let rowIndex = -1;

  for (let i = 1; i < rows.length; i++) {
    const rowEmail = String(rows[i][colEmail !== -1 ? colEmail : 2] || '').trim().toLowerCase();
    if (rowEmail === email) {
      rowIndex = i + 1;
      adminFound = {
        id: String(rows[i][colId !== -1 ? colId : 0] || ''),
        fullName: String(rows[i][colName !== -1 ? colName : 1] || 'Petugas Admin'),
        email: rowEmail,
        password: String(rows[i][colPass !== -1 ? colPass : 3] || ''),
        role: String(rows[i][colRole !== -1 ? colRole : 4] || 'Petugas Inventaris'),
        status: String(rows[i][colStatus !== -1 ? colStatus : 5] || 'Aktif')
      };
      break;
    }
  }

  if (!adminFound) {
    return { success: false, message: 'Email tidak terdaftar sebagai petugas resmi BBPVP.' };
  }

  if (adminFound.status.toLowerCase() !== 'aktif') {
    return { success: false, message: 'Akun admin Anda sedang dinonaktifkan. Hubungi Super Admin.' };
  }

  if (adminFound.password !== password) {
    return { success: false, message: 'Kata sandi salah. Silakan periksa kembali kata sandi Anda.' };
  }

  // Update cap waktu terakhir login
  try {
    const targetCol = colLastLogin !== -1 ? colLastLogin + 1 : 7;
    sheet.getRange(rowIndex, targetCol).setValue(new Date().toLocaleString('id-ID'));
  } catch (e) {
    Logger.log('Gagal mencatat log login: ' + e.toString());
  }

  return {
    success: true,
    message: 'Login berhasil! Selamat bertugas.',
    admin: {
      id: adminFound.id,
      fullName: adminFound.fullName,
      email: adminFound.email,
      role: adminFound.role
    }
  };
}

function handleRegisterAdmin(payload) {
  const ss = getSpreadsheet();
  initSheetsIfNotExist(ss);
  const sheet = getSheetSafe(ss, SHEET_NAMES.ADMIN);
  if (!sheet) throw new Error('Sheet ADMIN_PETUGAS tidak ditemukan');

  const authKey = String(payload.authKey || payload.authCode || '').trim();
  const fullName = String(payload.fullName || payload.nama_lengkap || '').trim();
  const email = String(payload.email || '').trim().toLowerCase();
  const password = String(payload.password || '');

  // 1. Validasi Kode Otorisasi Petugas (Master Secret Key)
  if (authKey !== ADMIN_REGISTRATION_KEY) {
    return {
      success: false,
      message: 'Kode Otorisasi Petugas salah! Akses pendaftaran ditolak demi keamanan.'
    };
  }

  if (!fullName || !email || !password) {
    return { success: false, message: 'Nama lengkap, email, dan kata sandi wajib diisi.' };
  }

  if (password.length < 5) {
    return { success: false, message: 'Kata sandi minimal 5 karakter.' };
  }

  const rows = sheet.getDataRange().getValues();
  const headers = rows.length > 0 ? rows[0].map(function(h) { return String(h || '').trim().toLowerCase(); }) : [];
  const colEmail = headers.indexOf('email');
  const colStatus = headers.indexOf('status');

  // 2. Cek apakah email sudah terdaftar
  let activeAdminCount = 0;
  for (let i = 1; i < rows.length; i++) {
    const rowEmail = String(rows[i][colEmail !== -1 ? colEmail : 2] || '').trim().toLowerCase();
    const rowStatus = String(rows[i][colStatus !== -1 ? colStatus : 5] || 'Aktif').trim().toLowerCase();

    if (rowEmail === email) {
      return { success: false, message: 'Email ini sudah terdaftar sebagai petugas admin.' };
    }
    if (rowStatus === 'aktif') {
      activeAdminCount++;
    }
  }

  // 3. Batasi kuota maksimal 5 petugas admin
  if (activeAdminCount >= MAX_ADMIN_LIMIT) {
    return {
      success: false,
      message: 'Batas kuota maksimal ' + MAX_ADMIN_LIMIT + ' petugas admin telah tercapai! Hubungi Super Admin.'
    };
  }

  const newId = 'ADM-' + String(sheet.getLastRow()).padStart(3, '0');
  const role = activeAdminCount === 0 ? 'Super Admin' : 'Petugas Inventaris';
  const nowStr = new Date().toISOString();

  sheet.appendRow([
    newId,
    fullName,
    email,
    password,
    role,
    'Aktif',
    '',
    nowStr
  ]);

  return {
    success: true,
    message: 'Akun petugas admin baru berhasil didaftarkan!',
    admin: {
      id: newId,
      fullName: fullName,
      email: email,
      role: role
    }
  };
}

function handleGetAdmins() {
  const ss = getSpreadsheet();
  initSheetsIfNotExist(ss);
  const sheet = getSheetSafe(ss, SHEET_NAMES.ADMIN);
  if (!sheet) return { success: true, admins: [], total: 0, maxLimit: MAX_ADMIN_LIMIT };

  const rows = sheet.getDataRange().getValues();
  if (rows.length <= 1) return { success: true, admins: [], total: 0, maxLimit: MAX_ADMIN_LIMIT };

  const headers = rows[0].map(function(h) { return String(h || '').trim().toLowerCase(); });
  const colId = headers.indexOf('id_admin');
  const colName = headers.indexOf('nama_lengkap');
  const colEmail = headers.indexOf('email');
  const colRole = headers.indexOf('role');
  const colStatus = headers.indexOf('status');
  const colLastLogin = headers.indexOf('terakhir_login');

  const admins = [];
  for (let i = 1; i < rows.length; i++) {
    const email = String(rows[i][colEmail !== -1 ? colEmail : 2] || '').trim();
    if (!email) continue;
    admins.push({
      id: String(rows[i][colId !== -1 ? colId : 0] || ''),
      fullName: String(rows[i][colName !== -1 ? colName : 1] || 'Petugas'),
      email: email,
      role: String(rows[i][colRole !== -1 ? colRole : 4] || 'Petugas Inventaris'),
      status: String(rows[i][colStatus !== -1 ? colStatus : 5] || 'Aktif'),
      lastLogin: String(rows[i][colLastLogin !== -1 ? colLastLogin : 6] || '-')
    });
  }

  return {
    success: true,
    admins: admins,
    total: admins.length,
    maxLimit: MAX_ADMIN_LIMIT
  };
}

function handleForgotPassword(payload) {
  const email = (payload.email || '').trim().toLowerCase();
  if (!email || email.indexOf('@') === -1) {
    return { result: 'error', success: false, message: 'Email tidak valid.' };
  }

  const ss = getSpreadsheet();
  initSheetsIfNotExist(ss);
  const sheet = getSheetSafe(ss, SHEET_NAMES.ADMIN);
  let adminFound = false;
  let adminRowIndex = -1;
  let colPassIndex = 3;

  if (sheet) {
    const rows = sheet.getDataRange().getValues();
    if (rows.length > 0) {
      const headers = rows[0].map(function(h) { return String(h || '').trim().toLowerCase(); });
      const colEmail = headers.indexOf('email');
      const colPass = headers.indexOf('password');
      if (colPass !== -1) colPassIndex = colPass;

      for (let i = 1; i < rows.length; i++) {
        const rowEmail = String(rows[i][colEmail !== -1 ? colEmail : 2] || '').trim().toLowerCase();
        if (rowEmail === email) {
          adminFound = true;
          adminRowIndex = i + 1;
          break;
        }
      }
    }
  }

  if (sheet && !adminFound) {
    return {
      result: 'error',
      success: false,
      message: 'Email ini tidak terdaftar sebagai petugas admin resmi.'
    };
  }

  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let tempPassword = 'BBPVP-';
  for (let i = 0; i < 6; i++) {
    tempPassword += chars.charAt(Math.floor(Math.random() * chars.length));
  }

  // Update sandi baru langsung di sheet database
  if (sheet && adminRowIndex !== -1) {
    sheet.getRange(adminRowIndex, colPassIndex + 1).setValue(tempPassword);
  }

  const subject = '🔐 Pemulihan Kata Sandi Admin - BBPVP Bandung';
  const htmlBody = `
    <div style="font-family: Arial, sans-serif; max-width: 500px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 12px;">
      <h2 style="color: #1e40af; margin-top: 0;">Pemulihan Kata Sandi Admin</h2>
      <p>Halo Petugas Admin,</p>
      <p>Berikut adalah kata sandi pemulihan baru Anda untuk masuk ke Portal Admin Inventaris BBPVP Bandung:</p>
      <div style="background-color: #f1f5f9; padding: 15px; border-radius: 8px; text-align: center; margin: 20px 0;">
        <span style="font-size: 22px; font-weight: bold; font-family: monospace; color: #1e293b; letter-spacing: 2px;">${tempPassword}</span>
      </div>
      <p style="font-size: 12px; color: #64748b;">Gunakan kata sandi sementara ini untuk login. Demi keamanan, jangan bagikan kata sandi ini kepada siapa pun.</p>
    </div>
  `;

  try {
    MailApp.sendEmail({
      to: email,
      subject: subject,
      htmlBody: htmlBody
    });
    return {
      result: 'success',
      success: true,
      tempPassword: tempPassword,
      message: 'Sandi baru telah dikirimkan ke Gmail: ' + email
    };
  } catch (err) {
    return { result: 'error', success: false, message: 'Gagal kirim email: ' + err.toString() };
  }
}

// =========================================================================
// 5. HELPER UTILITY & PARSER FUNCTIONS
// =========================================================================

function getAllData() {
  const ss = getSpreadsheet();
  initSheetsIfNotExist(ss);

  const equipSheet = getSheetSafe(ss, SHEET_NAMES.EQUIPMENT);
  const loanSheet = getSheetSafe(ss, SHEET_NAMES.LOANS);
  const maintSheet = getSheetSafe(ss, SHEET_NAMES.MAINTENANCE);
  const userSheet = getSheetSafe(ss, SHEET_NAMES.USERS);
  const instructorSheet = getSheetSafe(ss, SHEET_NAMES.INSTRUCTORS);

  return {
    equipment: parseEquipmentSheet(equipSheet),
    loans: parseLoansSheet(loanSheet),
    maintenance: parseMaintenanceSheet(maintSheet),
    users: parseUsersSheet(userSheet),
    instructors: parseInstructorsSheet(instructorSheet)
  };
}

function parseEquipmentSheet(sheet) {
  if (!sheet) return [];
  const rows = sheet.getDataRange().getValues();
  if (rows.length <= 1) return [];

  const headers = rows[0].map(function(h) { return String(h || '').trim().toLowerCase(); });
  let colId = -1, colName = -1, colCat = -1, colTotal = -1, colAvail = -1, colStatus = -1, colLoc = -1, colDesc = -1, colCond = -1, colImage = -1;

  for (let c = 0; c < headers.length; c++) {
    const h = headers[c];
    if (h === 'nomor_barang' || h === 'id' || h === 'id_barang' || h.includes('nomor')) colId = c;
    else if (h.includes('nama')) colName = c;
    else if (h.includes('kategori') || h.includes('lantai') || h.includes('category')) colCat = c;
    else if (h.includes('total')) colTotal = c;
    else if (h.includes('tersedia') || h.includes('available') || h.includes('stok') || h.includes('qty')) colAvail = c;
    else if (h.includes('status')) colStatus = c;
    else if (h.includes('lokasi') || h.includes('location')) colLoc = c;
    else if (h.includes('kondisi') || h.includes('condition')) colCond = c;
    else if (h.includes('foto') || h.includes('gambar') || h.includes('image')) colImage = c;
    else if (h.includes('deskripsi') || h.includes('keterangan') || h.includes('description') || h.includes('note') || h.includes('deskrisi')) colDesc = c;
  }

  const list = [];
  for (let i = 1; i < rows.length; i++) {
    const r = rows[i];
    if (!r[0] && !r[1]) continue;

    const id = colId !== -1 ? String(r[colId] || '') : String(r[0] || '');
    const name = colName !== -1 ? String(r[colName] || '') : String(r[1] || '');
    if (!id && !name) continue;

    const category = colCat !== -1 ? String(r[colCat] || 'Umum') : (r[2] || 'Umum');
    const totalQty = colTotal !== -1 ? (Number(r[colTotal]) || 0) : (Number(r[3]) || 0);
    const availableQty = colAvail !== -1 ? (Number(r[colAvail]) || 0) : (Number(r[4]) || 0);
    const status = colStatus !== -1 ? String(r[colStatus] || 'Tersedia') : (r[5] || 'Tersedia');
    const location = colLoc !== -1 ? String(r[colLoc] || '') : (r[6] || '');
    const description = colDesc !== -1 ? String(r[colDesc] || '') : (r[7] || '');
    const condition = colCond !== -1 ? String(r[colCond] || 'Baik / Bagus') : 'Baik / Bagus';
    const imageUrl = colImage !== -1 ? String(r[colImage] || '') : '';

    list.push({
      id: id,
      nomor_barang: id,
      name: name,
      nama_barang: name,
      category: category,
      kategori: category,
      totalQty: totalQty || availableQty || 1,
      kuantitas_total: totalQty || availableQty || 1,
      availableQty: availableQty,
      kuantitas_tersedia: availableQty,
      qty: availableQty,
      status: status || (availableQty > 0 ? 'Tersedia' : 'Habis'),
      location: location,
      lokasi: location,
      description: description,
      deskripsi: description,
      note: description,
      condition: condition,
      kondisi_barang: condition,
      imageUrl: imageUrl,
      foto: imageUrl
    });
  }
  return list;
}

function parseLoansSheet(sheet) {
  if (!sheet) return [];
  const rows = sheet.getDataRange().getValues();
  if (rows.length <= 1) return [];

  const headers = rows[0].map(function(h) { return String(h || '').trim().toLowerCase(); });
  let colId = -1, colTime = -1, colName = -1, colEmail = -1, colKejuruan = -1, colEqId = -1, colEqName = -1, colQty = -1, colBorrowDate = -1, colReturnDate = -1, colStatus = -1, colPhoto = -1, colDriveId = -1, colNotes = -1, colCondition = -1, colReturnNotes = -1;

  for (let c = 0; c < headers.length; c++) {
    const h = headers[c];
    if (h === 'id_peminjaman' || h === 'id_tiket' || h === 'id' || h.includes('id_peminjaman')) colId = c;
    else if (h === 'timestamp' || h.includes('time') || (h.includes('waktu') && !h.includes('kembali'))) colTime = c;
    else if (h.includes('nama_lengkap') || h.includes('peminjam') || (h.includes('nama') && !h.includes('barang') && !h.includes('peralatan'))) colName = c;
    else if (h.includes('whatsapp') || h.includes('email') || h.includes('kontak') || h.includes('telepon')) colEmail = c;
    else if (h.includes('kejuruan') || h.includes('jurusan')) colKejuruan = c;
    else if (h.includes('nomor_barang') || h === 'equipmentid' || h.includes('id_barang')) colEqId = c;
    else if (h.includes('nama_barang') || h.includes('peralatan') || h.includes('alat') || (h.includes('barang') && !h.includes('nomor'))) colEqName = c;
    else if (h === 'jumlah' || h === 'qty' || h.includes('jumlah') || h.includes('qty')) colQty = c;
    else if (h.includes('tgl_pinjam') || h.includes('tanggal_peminjaman') || (h.includes('pinjam') && !h.includes('peralatan') && !h.includes('id') && !h.includes('catatan'))) colBorrowDate = c;
    else if (h.includes('tgl_kembali') || h.includes('tanggal_pengembalian') || (h.includes('kembali') && !h.includes('waktu'))) colReturnDate = c;
    else if (h.includes('catatan_pengembalian') || h.includes('return_notes') || (h.includes('catatan') && h.includes('kembali'))) colReturnNotes = c;
    else if (h.includes('catatan') || h.includes('keterangan') || h.includes('note')) colNotes = c;
    else if (h.includes('kondisi') || h.includes('condition')) colCondition = c;
    else if (h.includes('status')) colStatus = c;
    else if (h.includes('foto') || h.includes('link_foto') || h.includes('photo')) colPhoto = c;
    else if (h.includes('file_id') || h.includes('drive')) colDriveId = c;
  }

  const list = [];
  for (let i = 1; i < rows.length; i++) {
    const r = rows[i];
    if (!r[0] && !r[1] && !r[2]) continue;

    const formatDate = function(val) {
      if (!val) return '';
      if (val instanceof Date) return Utilities.formatDate(val, 'Asia/Jakarta', 'yyyy-MM-dd');
      return String(val);
    };

    // Deteksi jika baris sempat tergeser (timestamp di kolom 0, ID tiket di kolom 1)
    const isLegacyShifted = (String(r[0] || '').includes('/') || String(r[0] || '').includes(':')) && String(r[1] || '').toUpperCase().indexOf('PJ-') === 0;

    let id, time, borrower, contact, dept, eqId, rawEqName, itemQty, bDate, rDate, photo, driveId, notes;

    if (isLegacyShifted) {
      id = String(r[1] || ('PJ-' + i));
      time = String(r[0] || '');
      borrower = String(r[2] || '');
      contact = String(r[3] || '');
      dept = String(r[4] || '');
      rawEqName = String(r[5] || '');
      eqId = rawEqName.replace(/\s*\(\d+\s*Unit\)/i, '').trim();
      itemQty = 1;
      const match = rawEqName.match(/\((\d+)\s*Unit\)/i);
      if (match) itemQty = parseInt(match[1]);
      bDate = formatDate(r[6]);
      rDate = formatDate(r[7]);
      photo = String(r[9] || '');
      driveId = String(r[10] || '');
      notes = colNotes !== -1 ? String(r[colNotes] || '') : '';
    } else {
      id = colId !== -1 ? String(r[colId] || '') : String(r[0] || ('PJ-' + i));
      time = colTime !== -1 ? String(r[colTime] || '') : String(r[1] || '');
      borrower = colName !== -1 ? String(r[colName] || '') : String(r[2] || '');
      contact = colEmail !== -1 ? String(r[colEmail] || '') : String(r[3] || '');
      dept = colKejuruan !== -1 ? String(r[colKejuruan] || '') : String(r[4] || '');
      eqId = colEqId !== -1 ? String(r[colEqId] || '') : String(r[5] || '');
      rawEqName = colEqName !== -1 ? String(r[colEqName] || '') : String(r[6] || '');
      
      itemQty = 1;
      if (colQty !== -1 && !isNaN(Number(r[colQty])) && Number(r[colQty]) > 0 && Number(r[colQty]) < 10000) {
        itemQty = Number(r[colQty]);
      } else {
        const match = rawEqName.match(/\((\d+)\s*Unit\)/i);
        if (match) itemQty = parseInt(match[1]);
      }

      bDate = colBorrowDate !== -1 ? formatDate(r[colBorrowDate]) : formatDate(r[8]);
      rDate = colReturnDate !== -1 ? formatDate(r[colReturnDate]) : formatDate(r[9]);
      notes = colNotes !== -1 ? String(r[colNotes] || '') : '';
      photo = colPhoto !== -1 ? String(r[colPhoto] || '') : String(r[11] || '');
      driveId = colDriveId !== -1 ? String(r[colDriveId] || '') : String(r[12] || '');
    }

    // Deteksi status: prioritaskan kolom status dari header atau cari nilai 'Dikembalikan' / 'Kembali' di seluruh cell
    let cleanStatus = 'Dipinjam';
    const explicitStatus = colStatus !== -1 ? String(r[colStatus] || '').trim().toLowerCase() : '';
    if (explicitStatus.includes('kembali') || explicitStatus.includes('selesai')) {
      cleanStatus = 'Dikembalikan';
    } else {
      for (let c = 0; c < r.length; c++) {
        const cellVal = String(r[c] || '').trim().toLowerCase();
        if (cellVal.includes('kembali') || cellVal.includes('selesai')) {
          cleanStatus = 'Dikembalikan';
          break;
        }
      }
    }

    list.push({
      id: id,
      id_peminjaman: id,
      id_tiket: id,
      timestamp: time,
      borrowerName: borrower,
      nama_lengkap: borrower,
      email: contact,
      no_whatsapp: contact,
      whatsapp: contact,
      kejuruan: dept,
      equipmentId: eqId,
      nomor_barang: eqId,
      equipmentName: rawEqName,
      nama_barang: rawEqName,
      qty: itemQty,
      jumlah: itemQty,
      borrowDate: bDate,
      tgl_pinjam: bDate,
      returnDate: rDate,
      tgl_kembali: rDate,
      catatan: notes,
      borrowNotes: notes,
      keterangan: notes,
      catatan_peminjaman: notes,
      status: cleanStatus,
      condition: colCondition !== -1 ? String(r[colCondition] || '') : '',
      kondisi_barang: colCondition !== -1 ? String(r[colCondition] || '') : '',
      returnNotes: colReturnNotes !== -1 ? String(r[colReturnNotes] || '') : '',
      catatan_pengembalian: colReturnNotes !== -1 ? String(r[colReturnNotes] || '') : '',
      photoUrl: photo,
      link_foto_drive: photo,
      driveFileId: driveId
    });
  }
  return list;
}

function parseMaintenanceSheet(sheet) {
  if (!sheet) return [];
  const rows = sheet.getDataRange().getValues();
  if (rows.length <= 1) return [];

  const headers = rows[0].map(function(h) { return String(h).trim().toLowerCase(); });
  let colId = -1, colEqId = -1, colEqName = -1, colQty = -1, colDate = -1, colType = -1, colNotes = -1, colTech = -1, colCost = -1, colStatus = -1;

  for (let c = 0; c < headers.length; c++) {
    const h = headers[c];
    if (h === 'id' || h === 'id_pemeliharaan' || h.includes('id_pemeliharaan')) colId = c;
    else if (h.includes('nomor') || h.includes('equipmentid') || h === 'id_barang') colEqId = c;
    else if (h.includes('nama') || h.includes('equipmentname') || h === 'barang') colEqName = c;
    else if (h.includes('jumlah') || h.includes('qty') || h.includes('unit') || h.includes('rusak')) colQty = c;
    else if (h.includes('tgl') || h.includes('tanggal') || h.includes('date') || h.includes('servis')) colDate = c;
    else if (h.includes('jenis') || h.includes('type') || h.includes('perawatan')) colType = c;
    else if (h.includes('catatan') || h.includes('keterangan') || h.includes('diagnosa') || h.includes('notes') || h.includes('issue')) colNotes = c;
    else if (h.includes('teknisi') || h.includes('technician') || h.includes('petugas')) colTech = c;
    else if (h.includes('biaya') || h.includes('cost')) colCost = c;
    else if (h.includes('status')) colStatus = c;
  }

  const list = [];
  for (let i = 1; i < rows.length; i++) {
    const r = rows[i];
    if (!r[0] && !r[1] && !r[2]) continue;

    const id = colId !== -1 ? String(r[colId]) : String(r[0]);
    const equipmentId = colEqId !== -1 ? String(r[colEqId]) : String(r[1]);
    const equipmentName = colEqName !== -1 ? String(r[colEqName]) : String(r[2]);
    const qty = colQty !== -1 ? (Number(r[colQty]) || 1) : 1;
    const maintenanceDate = colDate !== -1 ? (r[colDate] instanceof Date ? Utilities.formatDate(r[colDate], 'Asia/Jakarta', 'yyyy-MM-dd') : String(r[colDate])) : (r[3] || '');
    const type = colType !== -1 ? String(r[colType]) : (r[4] || 'Perbaikan Kerusakan');
    const notes = colNotes !== -1 ? String(r[colNotes]) : (r[5] || '');
    const technician = colTech !== -1 ? String(r[colTech]) : (r[6] || '');
    const cost = colCost !== -1 ? Number(r[colCost]) || 0 : (Number(r[7]) || 0);
    const status = colStatus !== -1 ? String(r[colStatus]) : (String(r[8]) || 'Belum Dikirim');

    list.push({
      id: id || ('MT-' + i),
      equipmentId: equipmentId,
      equipmentName: equipmentName,
      qty: qty,
      jumlah: qty,
      jumlah_rusak: qty,
      maintenanceDate: maintenanceDate,
      type: type,
      notes: notes,
      technician: technician,
      cost: cost,
      status: status || 'Belum Dikirim'
    });
  }
  return list;
}

function parseUsersSheet(sheet) {
  if (!sheet) return [];
  const rows = sheet.getDataRange().getValues();
  if (rows.length <= 1) return [];

  const headers = rows[0].map(function(h) { return String(h || '').trim().toLowerCase(); });
  let colName = -1, colProgram = -1, colKelas = -1, colBatch = -1, colTahun = -1, colWa = -1;

  for (let c = 0; c < headers.length; c++) {
    const h = headers[c];
    if (h === 'nama' || h === 'nama_lengkap' || h.includes('nama') || h.includes('peserta')) {
      if (colName === -1) colName = c;
    } else if (h.includes('program') || h.includes('pelatihan') || h.includes('kejuruan') || h.includes('jurusan')) {
      if (colProgram === -1) colProgram = c;
    } else if (h.includes('kelas') || h.includes('tingkat') || h === 'kls') {
      if (colKelas === -1) colKelas = c;
    } else if (h.includes('batch') || h.includes('gelombang') || h.includes('angkatan')) {
      if (colBatch === -1) colBatch = c;
    } else if (h.includes('tahun') || h.includes('periode') || h.includes('year') || h === 'thn') {
      if (colTahun === -1) colTahun = c;
    } else if (h.includes('whatsapp') || h.includes('kontak') || h.includes('hp') || h.includes('telepon') || h.includes('phone')) {
      if (colWa === -1) colWa = c;
    }
  }

  const list = [];
  for (let i = 1; i < rows.length; i++) {
    const r = rows[i];
    const rawName = colName !== -1 ? String(r[colName] || '').trim() : String(r[0] || '').trim();
    if (!rawName) continue;

    const program = colProgram !== -1 ? String(r[colProgram] || '').trim() : (r[1] ? String(r[1]).trim() : '');
    const kelas = colKelas !== -1 ? String(r[colKelas] || '').trim() : (r[2] ? String(r[2]).trim() : '');
    const batch = colBatch !== -1 ? String(r[colBatch] || '').trim() : (r[3] ? String(r[3]).trim() : '');
    const tahun = colTahun !== -1 ? String(r[colTahun] || '').trim() : (r[4] ? String(r[4]).trim() : '');
    const wa = colWa !== -1 ? String(r[colWa] || '').trim() : '';

    list.push({
      nama: rawName,
      nama_lengkap: rawName,
      program_pelatihan: program,
      kejuruan: program,
      kelas: kelas,
      batch: batch,
      tahun: tahun,
      whatsapp: wa,
      kontak: wa
    });
  }
  return list;
}

function parseInstructorsSheet(sheet) {
  if (!sheet) return [];
  const rows = sheet.getDataRange().getValues();
  if (rows.length <= 1) return [];

  const headers = rows[0].map(function(h) { return String(h || '').trim().toLowerCase(); });
  let colName = -1, colKejuruan = -1, colWa = -1, colNip = -1;

  for (let c = 0; c < headers.length; c++) {
    const h = headers[c];
    if (h === 'nama' || h === 'nama_lengkap' || h.includes('nama') || h.includes('instruktur')) {
      if (colName === -1) colName = c;
    } else if (h.includes('kejuruan') || h.includes('program') || h.includes('jurusan') || h.includes('bidang') || h.includes('pelatihan')) {
      if (colKejuruan === -1) colKejuruan = c;
    } else if (h.includes('whatsapp') || h.includes('kontak') || h.includes('hp') || h.includes('telepon') || h.includes('phone') || h.includes('email')) {
      if (colWa === -1) colWa = c;
    } else if (h.includes('nip') || h.includes('nik') || h.includes('id')) {
      if (colNip === -1) colNip = c;
    }
  }

  const list = [];
  for (let i = 1; i < rows.length; i++) {
    const r = rows[i];
    const rawName = colName !== -1 ? String(r[colName] || '').trim() : String(r[0] || '').trim();
    if (!rawName) continue;

    const kejuruan = colKejuruan !== -1 ? String(r[colKejuruan] || '').trim() : (r[1] ? String(r[1]).trim() : '');
    const wa = colWa !== -1 ? String(r[colWa] || '').trim() : (r[2] ? String(r[2]).trim() : '');
    const nip = colNip !== -1 ? String(r[colNip] || '').trim() : '';

    list.push({
      nama: rawName,
      nama_lengkap: rawName,
      kejuruan: kejuruan,
      program_pelatihan: kejuruan,
      whatsapp: wa,
      kontak: wa,
      nip: nip
    });
  }
  return list;
}

function updateEquipmentStock(equipSheet, equipmentIdentifier, deltaQty) {
  if (!equipSheet || !equipmentIdentifier) return;
  const rows = equipSheet.getDataRange().getValues();
  if (rows.length <= 1) return;

  const headers = rows[0].map(function(h) { return String(h).trim().toLowerCase(); });
  let idCol = 0;
  let nameCol = 1;
  let totalCol = 3;
  let availCol = 4;
  let statusCol = 5;

  for (let c = 0; c < headers.length; c++) {
    const h = headers[c];
    if (h.includes('nomor') || h.includes('id') || h.includes('kode')) idCol = c;
    else if (h.includes('nama') || h.includes('barang') || h.includes('equipment')) nameCol = c;
    else if (h.includes('total')) totalCol = c;
    else if (h.includes('tersedia') || h.includes('available') || h.includes('stok') || h.includes('qty')) availCol = c;
    else if (h.includes('status')) statusCol = c;
  }

  const searchKey = String(equipmentIdentifier).trim().toLowerCase();

  for (let i = 1; i < rows.length; i++) {
    const rowId = String(rows[i][idCol] || '').trim().toLowerCase();
    const rowName = String(rows[i][nameCol] || '').trim().toLowerCase();

    if (
      rowId === searchKey || 
      rowName === searchKey || 
      (rowId && searchKey.indexOf(rowId) !== -1) || 
      (rowName && searchKey.indexOf(rowName) !== -1) ||
      (searchKey && rowName.indexOf(searchKey) !== -1)
    ) {
      const currentAvailable = Number(rows[i][availCol]) || 0;
      const totalStock = Number(rows[i][totalCol]) || currentAvailable;
      const newAvailable = Math.max(0, Math.min(totalStock, currentAvailable + deltaQty));
      
      equipSheet.getRange(i + 1, availCol + 1).setValue(newAvailable);
      
      if (newAvailable === 0) {
        equipSheet.getRange(i + 1, statusCol + 1).setValue('Dalam Pemeliharaan');
      } else if (newAvailable > 0) {
        equipSheet.getRange(i + 1, statusCol + 1).setValue('Tersedia');
      }
      break;
    }
  }
}

function updateEquipmentCondition(equipSheet, equipmentIdentifier, condition) {
  if (!equipSheet || !equipmentIdentifier || !condition) return;
  const rows = equipSheet.getDataRange().getValues();
  if (rows.length <= 1) return;

  const headers = rows[0].map(function(h) { return String(h).trim().toLowerCase(); });
  let idCol = 0;
  let nameCol = 1;
  let condCol = -1;

  for (let c = 0; c < headers.length; c++) {
    const h = headers[c];
    if (h.includes('nomor') || h.includes('id') || h.includes('kode')) idCol = c;
    else if (h.includes('nama') || h.includes('barang') || h.includes('equipment')) nameCol = c;
    else if (h.includes('kondisi') || h.includes('condition')) condCol = c;
  }

  if (condCol === -1) return;

  const searchKey = String(equipmentIdentifier).trim().toLowerCase().replace(/\s+/g, '');

  for (let i = 1; i < rows.length; i++) {
    const rowId = String(rows[i][idCol] || '').trim().toLowerCase().replace(/\s+/g, '');
    const rowName = String(rows[i][nameCol] || '').trim().toLowerCase();

    if (
      rowId === searchKey || 
      rowName === searchKey || 
      (rowId && searchKey.indexOf(rowId) !== -1) || 
      (rowName && searchKey.indexOf(rowName) !== -1)
    ) {
      equipSheet.getRange(i + 1, condCol + 1).setValue(condition);
      break;
    }
  }
}

function getOrCreateFolder(folderName) {
  const folders = DriveApp.getFoldersByName(folderName);
  if (folders.hasNext()) {
    return folders.next();
  }
  return DriveApp.createFolder(folderName);
}

function initSheetsIfNotExist(ss) {
  if (!getSheetSafe(ss, SHEET_NAMES.EQUIPMENT)) {
    const s = ss.insertSheet(SHEET_NAMES.EQUIPMENT);
    s.appendRow(['nomor_barang', 'nama_barang', 'kategori', 'kuantitas_total', 'kuantitas_tersedia', 'status', 'lokasi', 'deskripsi']);
  }
  if (!getSheetSafe(ss, SHEET_NAMES.LOANS)) {
    const s = ss.insertSheet(SHEET_NAMES.LOANS);
    s.appendRow(['id_peminjaman', 'timestamp', 'nama_lengkap', 'no_whatsapp', 'kejuruan', 'nomor_barang', 'nama_barang', 'jumlah', 'tgl_pinjam', 'tgl_kembali', 'status', 'link_foto_drive', 'file_id_drive']);
  }
  if (!getSheetSafe(ss, SHEET_NAMES.MAINTENANCE)) {
    const s = ss.insertSheet(SHEET_NAMES.MAINTENANCE);
    s.appendRow(['id_pemeliharaan', 'nomor_barang', 'nama_barang', 'jumlah_rusak', 'tgl_servis', 'jenis_perawatan', 'catatan_kerusakan', 'teknisi', 'biaya', 'status']);
  }
  if (!getSheetSafe(ss, SHEET_NAMES.ADMIN)) {
    const s = ss.insertSheet(SHEET_NAMES.ADMIN);
    s.appendRow(['id_admin', 'nama_lengkap', 'email', 'password', 'role', 'status', 'terakhir_login', 'dibuat_pada']);
    // Akun admin bawaan utama (Super Admin)
    s.appendRow([
      'ADM-001',
      'Aditya Warman',
      'adityawarman0909@gmail.com',
      'adminbbpvp2026',
      'Super Admin',
      'Aktif',
      '',
      new Date().toISOString()
    ]);
  }
  if (!getSheetSafe(ss, SHEET_NAMES.USERS)) {
    const s = ss.insertSheet(SHEET_NAMES.USERS);
    s.appendRow(['nama', 'program_pelatihan', 'kelas', 'batch', 'tahun']);
  }
  if (!getSheetSafe(ss, SHEET_NAMES.INSTRUCTORS)) {
    const s = ss.insertSheet(SHEET_NAMES.INSTRUCTORS);
    s.appendRow(['nama_lengkap', 'kejuruan', 'no_whatsapp', 'nip']);
  }
}

function createJsonResponse(data) {
  return ContentService
    .createTextOutput(JSON.stringify(data))
    .setMimeType(ContentService.MimeType.JSON);
}
