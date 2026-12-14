/**
 * Helper Utility untuk Manajemen Foto & Status Kondisi Fisik Peralatan
 * BBPVP Bandung - Sistem Peminjaman Peralatan & Manajemen Inventaris
 */

// Foto representatif default berkualitas tinggi berdasarkan kata kunci nama barang
const DEFAULT_EQUIPMENT_IMAGES = [
  {
    keywords: ['meja', 'desk', 'table'],
    url: 'https://images.unsplash.com/photo-1518455027359-f3f8164ba6bd?auto=format&fit=crop&w=600&q=80',
    label: 'Meja Praktik / Kerja'
  },
  {
    keywords: ['kursi', 'chair', 'seat'],
    url: 'https://images.unsplash.com/photo-1580481077195-c328ad4f4400?auto=format&fit=crop&w=600&q=80',
    label: 'Kursi Ergonomis'
  },
  {
    keywords: ['laptop', 'notebook', 'macbook', 'thinkpad'],
    url: 'https://images.unsplash.com/photo-1496181133206-80ce9b88a853?auto=format&fit=crop&w=600&q=80',
    label: 'Laptop / Komputer Portabel'
  },
  {
    keywords: ['pc', 'komputer', 'computer', 'cpu', 'desktop', 'all-in-one', 'aio'],
    url: 'https://images.unsplash.com/photo-1587831990711-23ca6441447b?auto=format&fit=crop&w=600&q=80',
    label: 'Perangkat PC Komputer'
  },
  {
    keywords: ['monitor', 'layar', 'lcd', 'display', 'screen'],
    url: 'https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?auto=format&fit=crop&w=600&q=80',
    label: 'Monitor Komputer'
  },
  {
    keywords: ['proyektor', 'projector', 'infocus'],
    url: 'https://images.unsplash.com/photo-1517604931442-7e0c8ed2963c?auto=format&fit=crop&w=600&q=80',
    label: 'Proyektor Presentasi'
  },
  {
    keywords: ['kabel', 'hdmi', 'vga', 'adaptor', 'adapter', 'charger', 'colokan', 'rol'],
    url: 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=600&q=80',
    label: 'Kabel & Aksesoris Daya'
  },
  {
    keywords: ['mouse', 'pointing device'],
    url: 'https://images.unsplash.com/photo-1615663245857-ac93bb7c39e7?auto=format&fit=crop&w=600&q=80',
    label: 'Mouse Komputer'
  },
  {
    keywords: ['keyboard', 'papan ketik'],
    url: 'https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&w=600&q=80',
    label: 'Keyboard Komputer'
  },
  {
    keywords: ['kamera', 'camera', 'dslr', 'mirrorless', 'tripod', 'lens', 'lensa'],
    url: 'https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=600&q=80',
    label: 'Kamera Multimedia'
  },
  {
    keywords: ['printer', 'scanner', 'cetak', 'fotokopi'],
    url: 'https://images.unsplash.com/photo-1612815154858-60aa4c59eaa6?auto=format&fit=crop&w=600&q=80',
    label: 'Printer / Mesin Cetak'
  },
  {
    keywords: ['sound', 'speaker', 'mic', 'microphone', 'audio', 'headset', 'headphone'],
    url: 'https://images.unsplash.com/photo-1590658268037-6bf12165a8df?auto=format&fit=crop&w=600&q=80',
    label: 'Peralatan Audio'
  },
  {
    keywords: ['router', 'switch', 'hub', 'mikrotik', 'access point', 'wifi', 'lan'],
    url: 'https://images.unsplash.com/photo-1544197150-b99a580bb7a8?auto=format&fit=crop&w=600&q=80',
    label: 'Perangkat Jaringan'
  },
  {
    keywords: ['obeng', 'tang', 'solder', 'toolkit', 'alat', 'tools', 'bor'],
    url: 'https://images.unsplash.com/photo-1581092335397-9583fe92d232?auto=format&fit=crop&w=600&q=80',
    label: 'Perangkat Toolkit & Perkakas'
  }
];

// Fallback gambar standar umum jika kata kunci tidak cocok
export const FALLBACK_EQUIPMENT_IMAGE = 'https://images.unsplash.com/photo-1581291518857-4e27b48ff24e?auto=format&fit=crop&w=600&q=80';

// Helper normalisasi ID peralatan (hilangkan spasi, lowercase)
export function normalizeEquipmentId(id) {
  if (!id) return '';
  return String(id).replace(/\s+/g, '').toLowerCase();
}

// Helper normalisasi Nama peralatan (trim, lowercase, hilangkan akhiran kuantitas)
export function normalizeEquipmentName(name) {
  if (!name) return '';
  return String(name).trim().toLowerCase().replace(/\(\d+\s*unit\)/gi, '').trim();
}

/**
 * Mendapatkan URL gambar peralatan:
 * 1. Gambar khusus yang tersimpan (custom image / photoUrl)
 * 2. Gambar yang disimpan di localStorage browser
 * 3. Gambar representatif sesuai nama barang
 * 4. Gambar fallback umum
 */
export function getEquipmentImageUrl(item) {
  if (!item) return FALLBACK_EQUIPMENT_IMAGE;

  // 1. Cek langsung dari object item
  const directImage = item.imageUrl || item.foto || item.gambar || item.photoUrl || item.link_foto || item.image;
  if (directImage && typeof directImage === 'string' && directImage.trim().length > 5) {
    return directImage.trim();
  }

  // 2. Cek penyimpanan lokal berdasarkan ID barang
  try {
    const itemId = String(item.id || item.nomor_barang || '').trim();
    if (itemId) {
      const storedImages = JSON.parse(localStorage.getItem('silentara_equipment_images') || '{}');
      if (storedImages[itemId]) {
        return storedImages[itemId];
      }
    }
  } catch (e) {
    // abaikan jika parsing error
  }

  // 3. Cari gambar default berdasarkan kecocokan nama atau kategori
  const searchStr = `${item.name || item.nama_barang || ''} ${item.category || item.kategori || ''}`.toLowerCase();
  for (const entry of DEFAULT_EQUIPMENT_IMAGES) {
    if (entry.keywords.some((kw) => searchStr.includes(kw))) {
      return entry.url;
    }
  }

  return FALLBACK_EQUIPMENT_IMAGE;
}

/**
 * Simpan gambar kustom peralatan ke localStorage
 */
export function saveEquipmentImageToStorage(itemId, imageDataUrl) {
  if (!itemId) return;
  try {
    const stored = JSON.parse(localStorage.getItem('silentara_equipment_images') || '{}');
    if (imageDataUrl) {
      stored[itemId] = imageDataUrl;
    } else {
      delete stored[itemId];
    }
    localStorage.setItem('silentara_equipment_images', JSON.stringify(stored));
  } catch (e) {
    console.warn('Gagal menyimpan gambar peralatan ke storage:', e);
  }
}

/**
 * Simpan catatan peminjaman yang telah dikembalikan ke localStorage
 */
export function saveReturnedLoanStatusToStorage(loanId, details = {}) {
  if (!loanId) return;
  try {
    const stored = JSON.parse(localStorage.getItem('silentara_returned_loans') || '{}');
    const key = String(loanId).trim();
    stored[key] = {
      id: key,
      status: 'Dikembalikan',
      actualReturnDate: details.actualReturnDate || new Date().toISOString().split('T')[0],
      condition: details.condition || details.kondisi_barang || 'Baik / Bagus',
      returnNotes: details.returnNotes || details.catatan_pengembalian || '',
      qty: Number(details.qty || details.jumlah || 1),
      equipmentId: details.equipmentId || details.nomor_barang || '',
      returnedAt: new Date().toISOString()
    };
    localStorage.setItem('silentara_returned_loans', JSON.stringify(stored));
  } catch (e) {
    console.warn('Gagal menyimpan status pengembalian tiket ke storage:', e);
  }
}

/**
 * Mendapatkan seluruh catatan peminjaman yang telah dikembalikan dari localStorage
 */
export function getStoredReturnedLoans() {
  try {
    return JSON.parse(localStorage.getItem('silentara_returned_loans') || '{}');
  } catch (e) {
    return {};
  }
}

/**
 * Simpan kondisi pengembalian tiket peminjaman ke localStorage
 */
export function saveLoanReturnConditionToStorage(loanId, condition, notes = '') {
  if (!loanId) return;
  try {
    const loanConditions = JSON.parse(localStorage.getItem('silentara_loan_return_conditions') || '{}');
    loanConditions[String(loanId).trim()] = {
      condition: condition || 'Baik / Bagus',
      kondisi_barang: condition || 'Baik / Bagus',
      returnNotes: notes || '',
      catatan_pengembalian: notes || '',
      updatedAt: new Date().toISOString()
    };
    localStorage.setItem('silentara_loan_return_conditions', JSON.stringify(loanConditions));
  } catch (e) {
    console.warn('Gagal menyimpan kondisi pengembalian tiket ke storage:', e);
  }
}

/**
 * Mendapatkan seluruh catatan kondisi pengembalian tiket peminjaman dari localStorage
 */
export function getStoredLoanReturnConditions() {
  try {
    return JSON.parse(localStorage.getItem('silentara_loan_return_conditions') || '{}');
  } catch (e) {
    return {};
  }
}

/**
 * Simpan kondisi peralatan ke localStorage (hanya saat diedit langsung oleh Admin)
 */
export function saveEquipmentConditionToStorage(itemId, condition, notes = '', isManualEdit = true) {
  if (!itemId) return;
  try {
    const conditions = JSON.parse(localStorage.getItem('silentara_equipment_conditions') || '{}');
    const isGood = condition === 'Baik / Bagus';
    conditions[itemId] = {
      condition: condition || 'Baik / Bagus',
      notes: notes || '',
      isManualEdit: Boolean(isManualEdit),
      resetAt: isGood ? new Date().toISOString() : null,
      updatedAt: new Date().toISOString()
    };
    localStorage.setItem('silentara_equipment_conditions', JSON.stringify(conditions));
  } catch (e) {
    console.warn('Gagal menyimpan kondisi peralatan ke storage:', e);
  }
}

/**
 * Mendapatkan kondisi fisik peralatan yang akurat:
 * Menggabungkan data dari item, localStorage, dan histori peminjaman/pemeliharaan.
 * Mendukung pembagian unit: jika dipinjam 1 unit dan dikembalikan rusak ringan dari total 10 unit,
 * maka 1 unit rusak ringan dan 9 unit sisanya tetap baik/bagus.
 */
export function getEquipmentConditionInfo(item, loans = [], maintenanceList = []) {
  if (!item) {
    return {
      condition: 'Baik / Bagus',
      rawCondition: 'Baik / Bagus',
      notes: '',
      goodUnits: 1,
      lightDamagedUnits: 0,
      heavyDamagedUnits: 0,
      damagedUnits: 0,
      totalUnits: 1,
      availableQty: 1,
      isDamaged: false,
      hasPartialDamage: false,
      isFullyDamaged: false,
      isHeavyDamaged: false,
      isLightDamaged: false,
      badgeColor: 'emerald',
      label: 'Baik / Bagus (Layak Pakai)',
      shortLabel: 'Baik / Bagus',
      breakdownText: '1 Unit Baik / Bagus'
    };
  }

  const itemId = String(item.id || item.nomor_barang || '').trim();
  const itemIdNorm = normalizeEquipmentId(itemId);
  const itemName = String(item.name || item.nama_barang || '').trim();
  const itemNameNorm = normalizeEquipmentName(itemName);

  const totalQty = Number(item.totalQty ?? item.kuantitas_total ?? item.qty ?? 1);
  const availableQty = Number(item.availableQty ?? item.kuantitas_tersedia ?? item.qty ?? totalQty);

  // 1. Cek penyimpanan kondisi manual lokal
  let storedCond = null;
  try {
    const conditions = JSON.parse(localStorage.getItem('silentara_equipment_conditions') || '{}');
    if (conditions[itemId]) {
      storedCond = conditions[itemId];
    } else if (itemIdNorm && conditions[itemIdNorm]) {
      storedCond = conditions[itemIdNorm];
    }
  } catch (e) {
    // ignore
  }

  // Waktu ketika Admin mereset kondisi menjadi "Baik / Bagus" (alat sudah selesai dibenarkan/diperbaiki)
  const resetTimestamp = storedCond?.resetAt ? new Date(storedCond.resetAt).getTime() : 0;

  // 2. Hitung unit dalam pemeliharaan aktif (belum selesai)
  let maintenanceUnits = 0;
  let maintenanceNotes = '';
  (maintenanceList || []).forEach((m) => {
    const mEqId = normalizeEquipmentId(m.equipmentId || m.nomor_barang);
    const mEqName = normalizeEquipmentName(m.equipmentName || m.nama_barang);
    const matchId = (mEqId && itemIdNorm && mEqId === itemIdNorm) || (itemNameNorm && mEqName && itemNameNorm === mEqName);
    const isOngoing = m.status !== 'Selesai' && !String(m.status).toLowerCase().includes('selesai');
    if (matchId && isOngoing) {
      const q = Number(m.qty || m.jumlah || m.jumlah_rusak || 1);
      maintenanceUnits += q;
      if (!maintenanceNotes && (m.notes || m.catatan_kerusakan)) {
        maintenanceNotes = m.notes || m.catatan_kerusakan;
      }
    }
  });

  // 3. Hitung unit yang dikembalikan rusak dari histori transaksi peminjaman ALAT INI SAJA
  let returnedLightDamagedUnits = 0;
  let returnedHeavyDamagedUnits = 0;
  const damageNotesList = [];

  (loans || []).forEach((l) => {
    const lEqId = normalizeEquipmentId(l.equipmentId || l.nomor_barang);
    const lEqName = normalizeEquipmentName(l.equipmentName || l.nama_barang || l.peralatan_dipinjam);

    // Cocokkan HANYA jika ID sama persis ATAU nama sama persis (Bukan substring yang bisa overlap ke alat lain)
    const matchId = (itemIdNorm && lEqId && itemIdNorm === lEqId) ||
                    (itemNameNorm && lEqName && itemNameNorm === lEqName);

    const isReturned = l.status === 'Dikembalikan' || String(l.status).toLowerCase().includes('kembali');

    if (matchId && isReturned) {
      // Jika admin sempat mereset kondisi alat menjadi "Baik / Bagus",
      // hanya transaksi pengembalian rusak yang terjadi SETELAH reset admin yang dihitung sebagai rusak aktif.
      if (resetTimestamp > 0) {
        const loanDateStr = l.actualReturnDate || l.returnDate || l.tanggal_pengembalian || l.timestamp || '';
        let loanTime = 0;
        if (loanDateStr) {
          const parsed = new Date(loanDateStr).getTime();
          if (!isNaN(parsed)) loanTime = parsed;
        }
        if (loanTime > 0 && loanTime <= resetTimestamp) {
          return; // Kerusakan lama sudah dibenarkan oleh admin
        }
      }

      const condStr = String(l.condition || l.kondisi_barang || '').toLowerCase();
      const lQty = Number(l.qty || l.jumlah || 1);
      const lNote = l.returnNotes || l.catatan_pengembalian || '';

      if (condStr.includes('rusak berat')) {
        returnedHeavyDamagedUnits += lQty;
        if (lNote && !damageNotesList.includes(lNote)) damageNotesList.push(lNote);
      } else if (condStr.includes('rusak ringan') || (condStr.includes('rusak') && !condStr.includes('tidak rusak') && !condStr.includes('baik') && !condStr.includes('bagus'))) {
        returnedLightDamagedUnits += lQty;
        if (lNote && !damageNotesList.includes(lNote)) damageNotesList.push(lNote);
      }
    }
  });

  // 4. Hitung unit yang telah diperbaiki / selesai servis dari tab pemeliharaan
  let repairedUnits = 0;
  (maintenanceList || []).forEach((m) => {
    const mEqId = normalizeEquipmentId(m.equipmentId || m.nomor_barang);
    const mEqName = normalizeEquipmentName(m.equipmentName || m.nama_barang);
    const matchId = (mEqId && itemIdNorm && mEqId === itemIdNorm) || (itemNameNorm && mEqName && itemNameNorm === mEqName);
    const isCompleted = m.status === 'Selesai' || String(m.status).toLowerCase().includes('selesai');
    if (matchId && isCompleted) {
      repairedUnits += Number(m.qty || m.jumlah || m.jumlah_rusak || 1);
    }
  });

  if (repairedUnits > 0) {
    const fixHeavy = Math.min(returnedHeavyDamagedUnits, repairedUnits);
    returnedHeavyDamagedUnits -= fixHeavy;
    repairedUnits -= fixHeavy;
    const fixLight = Math.min(returnedLightDamagedUnits, repairedUnits);
    returnedLightDamagedUnits -= fixLight;
  }

  // Batasi agar jumlah unit rusak tidak melebihi kuantitas total
  let totalHeavyDamaged = Math.min(totalQty, Math.max(0, returnedHeavyDamagedUnits));
  let totalLightDamaged = Math.min(totalQty - totalHeavyDamaged, Math.max(0, returnedLightDamagedUnits));

  // Jika belum ada peminjaman rusak tapi alat diset rusak secara global/inventaris
  if (totalHeavyDamaged === 0 && totalLightDamaged === 0 && maintenanceUnits === 0 && resetTimestamp === 0) {
    const manualCond = storedCond?.isManualEdit 
      ? String(storedCond.condition || '').toLowerCase()
      : String(item.condition || item.kondisi_barang || '').toLowerCase();
    if (manualCond.includes('rusak berat')) {
      totalHeavyDamaged = totalQty;
    } else if (manualCond.includes('rusak ringan')) {
      totalLightDamaged = totalQty;
    }
  }

  const totalDamaged = totalHeavyDamaged + totalLightDamaged;
  const goodUnits = Math.max(0, totalQty - totalDamaged);

  const hasPartialDamage = totalDamaged > 0 && goodUnits > 0;
  const isFullyDamaged = totalDamaged >= totalQty && totalQty > 0;
  const isDamaged = totalDamaged > 0;
  const isHeavyDamaged = totalHeavyDamaged > 0;
  const isLightDamaged = totalLightDamaged > 0;

  // Catatan kendala / keluhan fisik
  const notes = damageNotesList.join('; ') || maintenanceNotes || item.conditionNotes || item.catatan_kondisi || (storedCond?.notes || '') || '';

  let condition = 'Baik / Bagus';
  let badgeColor = 'emerald';
  let label = 'Baik / Bagus (Layak Pakai)';
  let shortLabel = 'Baik / Bagus';
  let breakdownText = `${totalQty} Unit Baik / Bagus`;

  if (isFullyDamaged) {
    if (totalHeavyDamaged > 0) {
      condition = 'Rusak Berat';
      badgeColor = 'rose';
      label = totalQty > 1 ? `Rusak Berat (${totalQty} Unit)` : 'Rusak Berat';
      shortLabel = 'Rusak Berat';
      breakdownText = `${totalQty} Unit Rusak Berat`;
    } else {
      condition = 'Rusak Ringan';
      badgeColor = 'amber';
      label = totalQty > 1 ? `Rusak Ringan (${totalQty} Unit)` : 'Rusak Ringan';
      shortLabel = 'Rusak Ringan';
      breakdownText = `${totalQty} Unit Rusak Ringan`;
    }
  } else if (hasPartialDamage) {
    condition = 'Baik / Bagus';
    badgeColor = isHeavyDamaged ? 'rose' : 'amber';
    if (totalHeavyDamaged > 0 && totalLightDamaged > 0) {
      label = `${goodUnits} Baik • ${totalLightDamaged} Rusak Ringan • ${totalHeavyDamaged} Rusak Berat`;
      shortLabel = `${goodUnits} Baik, ${totalDamaged} Rusak`;
      breakdownText = `${goodUnits} Unit Baik, ${totalLightDamaged} Unit Rusak Ringan, ${totalHeavyDamaged} Unit Rusak Berat`;
    } else if (totalHeavyDamaged > 0) {
      label = `${goodUnits} Baik / Bagus • ${totalHeavyDamaged} Rusak Berat`;
      shortLabel = `${goodUnits} Baik, ${totalHeavyDamaged} Rusak Berat`;
      breakdownText = `${goodUnits} Unit Baik, ${totalHeavyDamaged} Unit Rusak Berat`;
    } else {
      label = `${goodUnits} Baik / Bagus • ${totalLightDamaged} Rusak Ringan`;
      shortLabel = `${goodUnits} Baik, ${totalLightDamaged} Rusak Ringan`;
      breakdownText = `${goodUnits} Unit Baik, ${totalLightDamaged} Unit Rusak Ringan`;
    }
  } else {
    condition = 'Baik / Bagus';
    badgeColor = 'emerald';
    label = 'Baik / Bagus (Layak Pakai)';
    shortLabel = 'Baik / Bagus';
    breakdownText = `${totalQty} Unit Baik / Bagus (Siap Pakai)`;
  }

  return {
    condition,
    rawCondition: condition,
    notes,
    goodUnits,
    lightDamagedUnits: totalLightDamaged,
    heavyDamagedUnits: totalHeavyDamaged,
    damagedUnits: totalDamaged,
    totalUnits: totalQty,
    availableQty,
    isDamaged,
    hasPartialDamage,
    isFullyDamaged,
    isHeavyDamaged,
    isLightDamaged,
    badgeColor,
    label,
    shortLabel,
    breakdownText
  };
}

/**
 * Mengompres gambar DataURL agar berukuran ringan sebelum disimpan
 */
export function compressImage(dataUrl, maxWidth = 500, quality = 0.75) {
  return new Promise((resolve) => {
    if (!dataUrl || !dataUrl.startsWith('data:image')) {
      return resolve(dataUrl);
    }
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
}

