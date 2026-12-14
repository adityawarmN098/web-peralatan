import React, { useState } from 'react';
import {
  Package, Search, Plus, Tag, CheckCircle, AlertTriangle, X, Trash2, Edit3,
  Image as ImageIcon, Upload, Camera, ZoomIn, Eye, ShieldAlert, CheckCircle2
} from 'lucide-react';
import EquipmentLabelModal from './EquipmentLabelModal';
import {
  getEquipmentImageUrl,
  getEquipmentConditionInfo,
  saveEquipmentImageToStorage,
  saveEquipmentConditionToStorage,
  compressImage
} from '../../utils/equipmentHelper';

export default function EquipmentList({ equipmentList = [], loans = [], maintenanceList = [], onAddEquipment, onUpdateEquipment, onDeleteEquipment }) {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Semua');
  const [labelEquipment, setLabelEquipment] = useState(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  
  // State untuk Modal Edit
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editEquipment, setEditEquipment] = useState(null);

  // State untuk Lightbox Zoom Foto
  const [adminZoomImage, setAdminZoomImage] = useState(null);

  // New Equipment Form State
  const [newEquipment, setNewEquipment] = useState({
    id: `L1-${String((equipmentList?.length || 0) + 1).padStart(2, '0')}`,
    name: '',
    category: 'Lantai 1',
    qty: 1,
    totalQty: 1,
    status: 'Tersedia',
    condition: 'Baik / Bagus',
    conditionNotes: '',
    imageUrl: '',
    note: ''
  });

  const categories = [
    'Semua', 
    ...Array.from(new Set((equipmentList || []).map((e) => e?.category).filter(Boolean)))
  ];

  const filteredEquipment = (equipmentList || []).filter((item) => {
    if (!item) return false;
    const nameStr = String(item.name || '').toLowerCase();
    const idStr = String(item.id || '').toLowerCase();
    const noteStr = String(item.note || item.description || '').toLowerCase();
    const search = String(searchTerm || '').toLowerCase();

    const matchesSearch =
      nameStr.includes(search) ||
      idStr.includes(search) ||
      noteStr.includes(search);

    const matchesCategory = selectedCategory === 'Semua' || item.category === selectedCategory;

    return matchesSearch && matchesCategory;
  });

  // Handler Upload Foto pada Form Tambah
  const handleAddPhotoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async (event) => {
      const rawData = event.target.result;
      const compressed = await compressImage(rawData, 600, 0.75);
      setNewEquipment((prev) => ({ ...prev, imageUrl: compressed }));
    };
    reader.readAsDataURL(file);
  };

  // Handler Upload Foto pada Form Edit
  const handleEditPhotoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async (event) => {
      const rawData = event.target.result;
      const compressed = await compressImage(rawData, 600, 0.75);
      setEditEquipment((prev) => ({ ...prev, imageUrl: compressed }));
    };
    reader.readAsDataURL(file);
  };

  const handleCreateSubmit = (e) => {
    e.preventDefault();
    if (!newEquipment.name.trim() || !newEquipment.id.trim()) return;

    if (onAddEquipment) {
      onAddEquipment({
        ...newEquipment,
        qty: Number(newEquipment.totalQty),
        totalQty: Number(newEquipment.totalQty),
        availableQty: Number(newEquipment.totalQty),
        condition: newEquipment.condition || 'Baik / Bagus',
        kondisi_barang: newEquipment.condition || 'Baik / Bagus',
        conditionNotes: newEquipment.conditionNotes || '',
        imageUrl: newEquipment.imageUrl || ''
      });
    }

    setIsAddModalOpen(false);
    setNewEquipment({
      id: `L1-${String((equipmentList?.length || 0) + 2).padStart(2, '0')}`,
      name: '',
      category: 'Lantai 1',
      qty: 1,
      totalQty: 1,
      status: 'Tersedia',
      condition: 'Baik / Bagus',
      conditionNotes: '',
      imageUrl: '',
      note: ''
    });
  };

  // Handler Buka Modal Edit
  const handleOpenEdit = (item) => {
    const avail = Number(item.availableQty ?? item.kuantitas_tersedia ?? item.qty ?? 1);
    const total = Number(item.totalQty ?? item.kuantitas_total ?? avail);
    
    setEditEquipment({
      ...item,
      totalQty: total,
      availableQty: avail,
      condition: item.condition || item.kondisi_barang || 'Baik / Bagus',
      conditionNotes: item.conditionNotes || item.catatan_kondisi || '',
      imageUrl: item.imageUrl || item.foto || item.gambar || ''
    });
    setIsEditModalOpen(true);
  };

  // Handler Submit Edit
  const handleEditSubmit = (e) => {
    e.preventDefault();
    if (!editEquipment || !editEquipment.name.trim()) return;

    if (onUpdateEquipment) {
      onUpdateEquipment({
        ...editEquipment,
        qty: Number(editEquipment.totalQty),
        totalQty: Number(editEquipment.totalQty),
        availableQty: Number(editEquipment.availableQty ?? editEquipment.totalQty),
        condition: editEquipment.condition || 'Baik / Bagus',
        kondisi_barang: editEquipment.condition || 'Baik / Bagus',
        conditionNotes: editEquipment.conditionNotes || '',
        imageUrl: editEquipment.imageUrl || ''
      });
    }

    setIsEditModalOpen(false);
    setEditEquipment(null);
  };


  const handleDelete = (item) => {
    if (window.confirm(`Apakah Anda yakin ingin menghapus peralatan "${item.name}" (${item.id})?`)) {
      if (onDeleteEquipment) {
        onDeleteEquipment(item.id);
      }
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Top Controls: Search, Filter, and Add Button */}
      <div className="flex flex-col md:flex-row gap-4 items-stretch md:items-center justify-between">
        
        {/* Search Input */}
        <div className="relative flex-1">
          <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
            <Search className="w-4 h-4" />
          </div>
          <input
            type="text"
            placeholder="Cari nomor barang, nama peralatan, atau keterangan..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-500 shadow-xs"
          />
        </div>

        {/* Filter Category & Add Button */}
        <div className="flex items-center gap-2">
          <div className="relative">
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="bg-white border border-slate-200 text-xs sm:text-sm text-slate-700 py-2.5 px-3 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-100 shadow-xs font-medium"
            >
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <button
            onClick={() => setIsAddModalOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs sm:text-sm font-bold shadow-md shadow-blue-600/20 transition shrink-0"
          >
            <Plus className="w-4 h-4" /> Tambah Peralatan
          </button>
        </div>

      </div>

      {/* Equipment Table */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider text-[10px] sm:text-xs font-bold border-b border-slate-200">
              <tr>
                <th className="py-3.5 px-4">No.</th>
                <th className="py-3.5 px-4">Foto</th>
                <th className="py-3.5 px-4">Nama Barang</th>
                <th className="py-3.5 px-4">Lantai</th>
                <th className="py-3.5 px-4">Kondisi Fisik</th>
                <th className="py-3.5 px-4 text-center">Jumlah Tersedia</th>
                <th className="py-3.5 px-4">Keterangan</th>
                <th className="py-3.5 px-4 text-right">Aksi & Label</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {filteredEquipment.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-400">
                    <Package className="w-10 h-10 mx-auto mb-2 opacity-40" />
                    Tidak ada peralatan yang sesuai kriteria pencarian.
                  </td>
                </tr>
              ) : (
                filteredEquipment.map((item, idx) => {
                  const avail = Number(item.availableQty ?? item.kuantitas_tersedia ?? item.qty ?? 0);
                  const total = Number(item.totalQty ?? item.kuantitas_total ?? avail);
                  const itemId = item.id || `EQ-${idx + 1}`;
                  const imgUrl = getEquipmentImageUrl(item);
                  const condInfo = getEquipmentConditionInfo(item, loans, maintenanceList);

                  return (
                    <tr key={itemId} className="hover:bg-slate-50/80 transition">
                      
                      {/* Nomor Barang (ID) */}
                      <td className="py-3.5 px-4 font-mono font-bold text-blue-700 whitespace-nowrap">
                        {itemId}
                      </td>

                      {/* Foto Thumbnail */}
                      <td className="py-3.5 px-4">
                        <div
                          onClick={() => setAdminZoomImage({
                            url: imgUrl,
                            name: item.name,
                            id: itemId,
                            condition: condInfo.condition,
                            notes: condInfo.notes
                          })}
                          className="w-11 h-11 rounded-xl overflow-hidden bg-slate-100 border border-slate-200 cursor-pointer relative group shrink-0 shadow-2xs"
                          title="Klik untuk melihat foto penuh"
                        >
                          <img
                            src={imgUrl}
                            alt={item.name}
                            className="w-full h-full object-cover group-hover:scale-110 transition duration-200"
                            loading="lazy"
                          />
                          <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition flex items-center justify-center text-white backdrop-blur-2xs">
                            <ZoomIn className="w-3.5 h-3.5" />
                          </div>
                        </div>
                      </td>

                      {/* Nama Peralatan */}
                      <td className="py-3.5 px-4 font-semibold text-slate-900">
                        <div>{item.name || 'Tanpa Nama'}</div>
                      </td>

                      {/* Kategori / Lantai */}
                      <td className="py-3.5 px-4">
                        <span className="inline-block bg-slate-100 text-slate-700 text-[11px] font-semibold px-2 py-0.5 rounded-md">
                          {item.category || 'Umum'}
                        </span>
                      </td>

                      {/* Status Kondisi Fisik */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span className={`inline-flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-1 rounded-full ${
                          condInfo.isFullyDamaged && condInfo.isHeavyDamaged
                            ? 'bg-rose-100 text-rose-800 border border-rose-200'
                            : condInfo.isFullyDamaged
                            ? 'bg-amber-100 text-amber-900 border border-amber-200'
                            : condInfo.hasPartialDamage
                            ? 'bg-amber-50 text-amber-900 border border-amber-300'
                            : 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                        }`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${
                            condInfo.isFullyDamaged && condInfo.isHeavyDamaged
                              ? 'bg-rose-600'
                              : condInfo.isFullyDamaged || condInfo.hasPartialDamage
                              ? 'bg-amber-600'
                              : 'bg-emerald-600'
                          }`} />
                          {condInfo.hasPartialDamage ? condInfo.shortLabel : condInfo.condition}
                        </span>
                        {condInfo.notes && (
                          <p className="text-[10px] text-slate-500 max-w-[140px] truncate mt-0.5" title={condInfo.notes}>
                            {condInfo.notes}
                          </p>
                        )}
                      </td>

                      {/* Jumlah */}
                      <td className="py-3.5 px-4 text-center whitespace-nowrap">
                        <span className={`font-black text-xs sm:text-sm ${avail === 0 ? 'text-red-500' : 'text-slate-900'}`}>
                          {avail} / {total} unit
                        </span>
                      </td>

                      {/* Keterangan / Note */}
                      <td className="py-3.5 px-4 text-slate-500 text-xs max-w-xs truncate">
                        {item.note || item.description || '-'}
                      </td>


                      {/* Aksi: Edit, Labeling & Hapus */}
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => handleOpenEdit(item)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-amber-50 hover:bg-amber-100 text-amber-700 rounded-lg text-xs font-bold border border-amber-200 transition"
                            title="Edit Peralatan"
                          >
                            <Edit3 className="w-3.5 h-3.5" /> Edit
                          </button>
                          <button
                            onClick={() => setLabelEquipment(item)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-lg text-xs font-bold border border-blue-200 transition"
                            title="Cetak Stiker Label QR Code"
                          >
                            <Tag className="w-3.5 h-3.5" /> Labeling
                          </button>
                          <button
                            onClick={() => handleDelete(item)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-red-50 hover:bg-red-100 text-red-600 rounded-lg text-xs font-bold border border-red-200 transition"
                            title="Hapus Peralatan"
                          >
                            <Trash2 className="w-3.5 h-3.5" /> Hapus
                          </button>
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

      {/* Modal Cetak Labeling Peralatan */}
      {labelEquipment && (
        <EquipmentLabelModal
          equipment={labelEquipment}
          onClose={() => setLabelEquipment(null)}
        />
      )}

      {/* Modal Tambah Peralatan Baru */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-lg w-full shadow-2xl border border-slate-200 p-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-4">
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-xl bg-blue-100 text-blue-600 flex items-center justify-center font-bold">
                  <Package className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-base">Tambah Inventaris Baru</h3>
                  <p className="text-xs text-slate-500">Masukkan data peralatan dan lokasi lantai</p>
                </div>
              </div>
              <button
                onClick={() => setIsAddModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} className="space-y-4 text-xs sm:text-sm">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">ID / Nomor Barang</label>
                  <input
                    type="text"
                    required
                    value={newEquipment.id}
                    onChange={(e) => setNewEquipment({ ...newEquipment, id: e.target.value.toUpperCase() })}
                    className="w-full px-3 py-2 border rounded-xl font-mono uppercase bg-slate-50"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Lantai / Kategori</label>
                  <select
                    value={newEquipment.category}
                    onChange={(e) => setNewEquipment({ ...newEquipment, category: e.target.value })}
                    className="w-full px-3 py-2 border rounded-xl bg-white"
                  >
                    <option value="Lantai 1">Lantai 1</option>
                    <option value="Lantai 2">Lantai 2</option>
                    <option value="Lantai 3">Lantai 3</option>
                    <option value="INVENTARIS LANTAI 1">INVENTARIS LANTAI 1</option>
                    <option value="INVENTARIS LANTAI 2">INVENTARIS LANTAI 2</option>
                    <option value="INVENTARIS LANTAI 3">INVENTARIS LANTAI 3</option>
                    <option value="DAFTAR PERALATAN DI LANTAI 2">DAFTAR PERALATAN DI LANTAI 2</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Nama Barang</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Komputer / Mouse / Keyboard"
                  value={newEquipment.name}
                  onChange={(e) => setNewEquipment({ ...newEquipment, name: e.target.value })}
                  className="w-full px-3 py-2 border rounded-xl"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Jumlah</label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={newEquipment.totalQty}
                    onChange={(e) => setNewEquipment({ ...newEquipment, totalQty: Number(e.target.value), qty: Number(e.target.value) })}
                    className="w-full px-3 py-2 border rounded-xl"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Status</label>
                  <select
                    value={newEquipment.status}
                    onChange={(e) => setNewEquipment({ ...newEquipment, status: e.target.value })}
                    className="w-full px-3 py-2 border rounded-xl bg-white"
                  >
                    <option value="Tersedia">Tersedia</option>
                    <option value="Belum Tercatat">Belum Tercatat</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Keterangan / Catatan</label>
                <input
                  type="text"
                  placeholder="e.g. Tercatat pada catatan Lantai 1"
                  value={newEquipment.note}
                  onChange={(e) => setNewEquipment({ ...newEquipment, note: e.target.value })}
                  className="w-full px-3 py-2 border rounded-xl"
                />
              </div>

              {/* Upload / URL Foto Peralatan */}
              <div>
                <label className="block font-bold text-slate-700 mb-1.5 flex items-center justify-between">
                  <span>Foto Peralatan (Gambar Barang)</span>
                  <span className="text-[10px] text-slate-400 font-normal">Opsional</span>
                </label>
                <div className="flex items-center gap-3 p-3 bg-slate-50 border border-slate-200 rounded-2xl">
                  {/* Preview Thumbnail */}
                  <div className="w-16 h-16 rounded-xl bg-white border border-slate-200 overflow-hidden shrink-0 flex items-center justify-center relative group">
                    {newEquipment.imageUrl ? (
                      <>
                        <img src={newEquipment.imageUrl} alt="Preview" className="w-full h-full object-cover" />
                        <button
                          type="button"
                          onClick={() => setNewEquipment({ ...newEquipment, imageUrl: '' })}
                          className="absolute inset-0 bg-red-600/80 text-white opacity-0 group-hover:opacity-100 transition flex items-center justify-center text-[10px] font-bold"
                          title="Hapus foto"
                        >
                          Hapus
                        </button>
                      </>
                    ) : (
                      <ImageIcon className="w-6 h-6 text-slate-300" />
                    )}
                  </div>
                  
                  {/* Tombol Upload & Input URL */}
                  <div className="flex-1 space-y-2">
                    <div className="flex items-center gap-2">
                      <label className="px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 font-bold rounded-xl text-xs cursor-pointer border border-blue-200 transition flex items-center gap-1.5">
                        <Upload className="w-3.5 h-3.5" /> Pilih File Foto
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleAddPhotoUpload}
                          className="hidden"
                        />
                      </label>
                      {newEquipment.imageUrl && (
                        <span className="text-[11px] text-emerald-600 font-bold flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3" /> Foto Terpilih
                        </span>
                      )}
                    </div>
                    <input
                      type="url"
                      placeholder="Atau tempel link URL foto online (https://...)"
                      value={newEquipment.imageUrl}
                      onChange={(e) => setNewEquipment({ ...newEquipment, imageUrl: e.target.value })}
                      className="w-full px-2.5 py-1.5 bg-white border rounded-lg text-xs text-slate-700"
                    />
                  </div>
                </div>
              </div>

              {/* Pilihan Kondisi Fisik Barang */}
              <div>
                <label className="block font-bold text-slate-700 mb-1.5">
                  Kondisi Fisik Peralatan <span className="text-red-500">*</span>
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
                      onClick={() => setNewEquipment({ ...newEquipment, condition: cond.label })}
                      className={`p-2 rounded-xl border text-xs font-bold transition text-center ${
                        newEquipment.condition === cond.label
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

              {/* Catatan Kondisi / Kerusakan */}
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Catatan Kondisi / Kerusakan (Opsional)
                </label>
                <input
                  type="text"
                  placeholder="e.g. Kaki meja agak goyang, tombol agak keras, dll."
                  value={newEquipment.conditionNotes}
                  onChange={(e) => setNewEquipment({ ...newEquipment, conditionNotes: e.target.value })}
                  className="w-full px-3 py-2 border rounded-xl"
                />
              </div>


              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-xl text-xs"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs shadow-md shadow-blue-500/20"
                >
                  Simpan Peralatan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Edit Peralatan (Dengan Tombol Tambah & Kurang Jumlah Unit) */}
      {isEditModalOpen && editEquipment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-lg w-full shadow-2xl border border-slate-200 p-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-4">
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center font-bold">
                  <Edit3 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-base">Edit Peralatan</h3>
                  <p className="text-xs text-slate-500">Ubah data atau sesuaikan jumlah unit barang</p>
                </div>
              </div>
              <button
                onClick={() => setIsEditModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleEditSubmit} className="space-y-4 text-xs sm:text-sm">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">ID / Nomor Barang</label>
                  <input
                    type="text"
                    disabled
                    value={editEquipment.id}
                    className="w-full px-3 py-2 border rounded-xl font-mono uppercase bg-slate-100 text-slate-500"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Lantai / Kategori</label>
                  <select
                    value={editEquipment.category}
                    onChange={(e) => setEditEquipment({ ...editEquipment, category: e.target.value })}
                    className="w-full px-3 py-2 border rounded-xl bg-white"
                  >
                    <option value="Lantai 1">Lantai 1</option>
                    <option value="Lantai 2">Lantai 2</option>
                    <option value="Lantai 3">Lantai 3</option>
                    <option value="INVENTARIS LANTAI 1">INVENTARIS LANTAI 1</option>
                    <option value="INVENTARIS LANTAI 2">INVENTARIS LANTAI 2</option>
                    <option value="INVENTARIS LANTAI 3">INVENTARIS LANTAI 3</option>
                    <option value="DAFTAR PERALATAN DI LANTAI 2">DAFTAR PERALATAN DI LANTAI 2</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Nama Barang</label>
                <input
                  type="text"
                  required
                  value={editEquipment.name}
                  onChange={(e) => setEditEquipment({ ...editEquipment, name: e.target.value })}
                  className="w-full px-3 py-2 border rounded-xl"
                />
              </div>

              {/* Pengatur Jumlah Unit (+ dan -) */}
              <div>
                <label className="block font-bold text-slate-700 mb-1">Jumlah Unit</label>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      const current = Number(editEquipment.totalQty || 1);
                      if (current > 1) {
                        setEditEquipment({ ...editEquipment, totalQty: current - 1 });
                      }
                    }}
                    className="w-10 h-10 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl border border-slate-200 transition flex items-center justify-center text-base"
                  >
                    -
                  </button>
                  <input
                    type="number"
                    min="1"
                    required
                    value={editEquipment.totalQty}
                    onChange={(e) => setEditEquipment({ ...editEquipment, totalQty: Math.max(1, Number(e.target.value)) })}
                    className="w-20 text-center px-3 py-2 border rounded-xl font-bold"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const current = Number(editEquipment.totalQty || 1);
                      setEditEquipment({ ...editEquipment, totalQty: current + 1 });
                    }}
                    className="w-10 h-10 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl border border-slate-200 transition flex items-center justify-center text-base"
                  >
                    +
                  </button>
                  <span className="text-slate-500 text-xs">Unit Total</span>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Keterangan / Catatan</label>
                <input
                  type="text"
                  value={editEquipment.note || ''}
                  onChange={(e) => setEditEquipment({ ...editEquipment, note: e.target.value })}
                  className="w-full px-3 py-2 border rounded-xl"
                />
              </div>

              {/* Upload / URL Foto Peralatan Edit */}
              <div>
                <label className="block font-bold text-slate-700 mb-1.5 flex items-center justify-between">
                  <span>Foto Peralatan (Gambar Barang)</span>
                  <span className="text-[10px] text-slate-400 font-normal">Opsional</span>
                </label>
                <div className="flex items-center gap-3 p-3 bg-slate-50 border border-slate-200 rounded-2xl">
                  {/* Preview Thumbnail */}
                  <div className="w-16 h-16 rounded-xl bg-white border border-slate-200 overflow-hidden shrink-0 flex items-center justify-center relative group">
                    {editEquipment.imageUrl ? (
                      <>
                        <img src={editEquipment.imageUrl} alt="Preview" className="w-full h-full object-cover" />
                        <button
                          type="button"
                          onClick={() => setEditEquipment({ ...editEquipment, imageUrl: '' })}
                          className="absolute inset-0 bg-red-600/80 text-white opacity-0 group-hover:opacity-100 transition flex items-center justify-center text-[10px] font-bold"
                          title="Hapus foto"
                        >
                          Hapus
                        </button>
                      </>
                    ) : (
                      <ImageIcon className="w-6 h-6 text-slate-300" />
                    )}
                  </div>
                  
                  {/* Tombol Upload & Input URL */}
                  <div className="flex-1 space-y-2">
                    <div className="flex items-center gap-2">
                      <label className="px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 font-bold rounded-xl text-xs cursor-pointer border border-blue-200 transition flex items-center gap-1.5">
                        <Upload className="w-3.5 h-3.5" /> Ganti / Upload Foto
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleEditPhotoUpload}
                          className="hidden"
                        />
                      </label>
                      {editEquipment.imageUrl && (
                        <span className="text-[11px] text-emerald-600 font-bold flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3" /> Foto Aktif
                        </span>
                      )}
                    </div>
                    <input
                      type="url"
                      placeholder="Atau tempel link URL foto online (https://...)"
                      value={editEquipment.imageUrl || ''}
                      onChange={(e) => setEditEquipment({ ...editEquipment, imageUrl: e.target.value })}
                      className="w-full px-2.5 py-1.5 bg-white border rounded-lg text-xs text-slate-700"
                    />
                  </div>
                </div>
              </div>

              {/* Pilihan Kondisi Fisik Barang Edit */}
              <div>
                <label className="block font-bold text-slate-700 mb-1.5">
                  Kondisi Fisik Peralatan <span className="text-red-500">*</span>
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
                      onClick={() => setEditEquipment({ ...editEquipment, condition: cond.label })}
                      className={`p-2 rounded-xl border text-xs font-bold transition text-center ${
                        editEquipment.condition === cond.label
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

              {/* Catatan Kondisi / Kerusakan Edit */}
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Catatan Kondisi / Kerusakan (Opsional)
                </label>
                <input
                  type="text"
                  placeholder="e.g. Kaki meja agak goyang, tombol agak keras, dll."
                  value={editEquipment.conditionNotes || ''}
                  onChange={(e) => setEditEquipment({ ...editEquipment, conditionNotes: e.target.value })}
                  className="w-full px-3 py-2 border rounded-xl"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsEditModalOpen(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-xl text-xs"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-xl text-xs shadow-md shadow-amber-500/20"
                >
                  Simpan Perubahan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Zoom Foto Peralatan di Admin */}
      {adminZoomImage && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-xs animate-fade-in"
          onClick={() => setAdminZoomImage(null)}
        >
          <div
            className="bg-white rounded-3xl max-w-lg w-full overflow-hidden shadow-2xl border border-slate-200 relative animate-modal-pop"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative bg-slate-900 aspect-video sm:aspect-4/3 flex items-center justify-center overflow-hidden">
              <img
                src={adminZoomImage.url}
                alt={adminZoomImage.name}
                className="w-full h-full object-contain"
              />
              <button
                type="button"
                onClick={() => setAdminZoomImage(null)}
                className="absolute top-3 right-3 p-2 rounded-full bg-black/60 hover:bg-black/80 text-white transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
              <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between pointer-events-none">
                <span className="px-3 py-1 rounded-full text-xs font-black shadow-md bg-blue-600 text-white">
                  Kondisi: {adminZoomImage.condition || 'Baik / Bagus'}
                </span>
              </div>
            </div>
            <div className="p-5 space-y-2">
              <div className="flex items-center justify-between">
                <h4 className="font-black text-slate-900 text-base">{adminZoomImage.name}</h4>
                <span className="font-mono text-xs font-bold text-blue-700 bg-blue-50 px-2.5 py-0.5 rounded-lg border border-blue-200">
                  ID: {adminZoomImage.id}
                </span>
              </div>
              {adminZoomImage.notes && (
                <div className="text-xs text-slate-700 bg-slate-50 p-3 rounded-xl border border-slate-200 mt-2">
                  <span className="font-bold block text-slate-800 mb-0.5">Catatan Fisik / Kerusakan:</span>
                  {adminZoomImage.notes}
                </div>
              )}
              <div className="pt-2 text-right">
                <button
                  type="button"
                  onClick={() => setAdminZoomImage(null)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl transition"
                >
                  Tutup
                </button>
              </div>
            </div>
          </div>
        </div>
      )}


    </div>
  );
}