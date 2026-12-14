// --- DATA PERALATAN UTAMA (Kosongkan agar memakai data murni dari Spreadsheet) ---
export const initialEquipment = [];

export const INITIAL_EQUIPMENT = initialEquipment;

export const KEJURUAN_LIST = [
  'Generative ai tools',
  'Optimalisasi pemasaran digital',
  'Social media marketing',
  'Visual content creation',
  'Web development node.js + react'
];

// Data awal Peserta Pelatihan (dari sheet DATA_USER)
export const INITIAL_USERS = [
  {
    nama: 'aditya',
    nama_lengkap: 'aditya',
    program_pelatihan: 'Generative ai tools',
    kejuruan: 'Generative ai tools',
    kelas: '1',
    batch: '2',
    tahun: '2023'
  },
  {
    nama: 'alya',
    nama_lengkap: 'alya',
    program_pelatihan: 'Optimalisasi pemasaran digital',
    kejuruan: 'Optimalisasi pemasaran digital',
    kelas: '1',
    batch: '4',
    tahun: '2025'
  }
];

// Data awal Instruktur (dari sheet DATA_INSTRUKTUR)
export const INITIAL_INSTRUCTORS = [
  {
    nama: 'BUDI SANTOSO',
    nama_lengkap: 'BUDI SANTOSO',
    kejuruan: 'Generative ai tools'
  }
];

export const INITIAL_LOANS = [];
export const INITIAL_MAINTENANCE = [];