import React, { useState } from 'react';
import { Wrench, Plus, CheckCircle, Clock, Calendar, X, ShieldCheck, AlertOctagon, Search, AlertTriangle, BellRing, Send, Truck } from 'lucide-react';
import { getMaintenanceStatusCategory, MAINTENANCE_STATUS } from '../../utils/maintenanceHelper';

function checkIsPreventiveDue(dateStr, category, status) {
  if (getMaintenanceStatusCategory(status) === MAINTENANCE_STATUS.SELESAI) return false;
  if (category !== 'Pemeliharaan Preventif') return false;
  if (!dateStr) return false;

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const targetDate = new Date(dateStr);
  targetDate.setHours(0, 0, 0, 0);

  return targetDate <= today;
}

export default function MaintenanceManager({
  maintenanceList = [],
  equipmentList = [],
  onAddMaintenance,
  onUpdateStatus,
  onCompleteMaintenance
}) {
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [filterStatus, setFilterStatus] = useState('Semua');
  const [filterType, setFilterType] = useState('Semua');
  const [searchTerm, setSearchTerm] = useState('');

  const todayStr = new Date().toISOString().split('T')[0];

  const [formData, setFormData] = useState({
    equipmentId: '',
    qty: 1,
    maintenanceDate: todayStr,
    category: 'Pemeliharaan Preventif',
    type: 'Perawatan Rutin & Bersih',
    notes: '',
    technician: '',
    cost: '',
    status: 'Belum Dikirim'
  });

  const safeEquipmentList = Array.isArray(equipmentList) ? equipmentList : [];
  const safeMaintenanceList = Array.isArray(maintenanceList) ? maintenanceList : [];

  const preventiveWarnings = safeMaintenanceList.filter((m) => {
    if (!m) return false;
    const dateVal = m.maintenanceDate || m.tanggal || '';
    const catVal = m.category || m.jenis || 'Pemeliharaan Preventif';
    const statusVal = m.status || MAINTENANCE_STATUS.BELUM_DIKIRIM;
    return checkIsPreventiveDue(dateVal, catVal, statusVal);
  });

  const selectedEq = safeEquipmentList.find(
    (eq) => eq && String(eq.id || eq.id_peralatan) === String(formData.equipmentId)
  );
  const selectedEqStock = Number(
    selectedEq?.availableQty ?? selectedEq?.kuantitas_tersedia ?? selectedEq?.totalQty ?? selectedEq?.kuantitas_total ?? 1
  );

  const handleEquipmentSelect = (e) => {
    const eqId = e.target.value;
    const eq = safeEquipmentList.find((item) => item && String(item.id || item.id_peralatan) === String(eqId));
    const maxStock = Number(eq?.availableQty ?? eq?.kuantitas_tersedia ?? eq?.totalQty ?? eq?.kuantitas_total ?? 1);

    setFormData({
      ...formData,
      equipmentId: eqId,
      qty: Math.min(formData.qty || 1, Math.max(1, maxStock))
    });
  };

  const handleCategoryChange = (newCategory) => {
    const defaultType = newCategory === 'Pemeliharaan Preventif' ? 'Perawatan Rutin & Bersih' : 'Perbaikan Kerusakan';
    setFormData({
      ...formData,
      category: newCategory,
      type: defaultType
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!formData.equipmentId) return;

    const selected = safeEquipmentList.find(
      (eq) => String(eq.id || eq.id_peralatan) === String(formData.equipmentId)
    );
    const qty = Number(formData.qty) || 1;
    const finalStatus = getMaintenanceStatusCategory(formData.status);

    onAddMaintenance({
      id: `MT-${new Date().getFullYear()}${String(new Date().getMonth() + 1).padStart(2, '0')}-${Math.floor(
        10 + Math.random() * 90
      )}`,
      equipmentId: formData.equipmentId,
      equipmentName: selected ? (selected.name || selected.nama || selected.nama_peralatan) : '',
      nama_peralatan: selected ? (selected.name || selected.nama || selected.nama_peralatan) : '',
      qty: qty,
      jumlah: qty,
      jumlah_rusak: qty,
      maintenanceDate: formData.maintenanceDate,
      tanggal: formData.maintenanceDate,
      category: formData.category,
      jenis: formData.category,
      type: formData.type,
      notes: formData.notes,
      keterangan: formData.notes,
      technician: formData.technician,
      teknisi: formData.technician,
      status: finalStatus,
      cost: formData.cost ? Number(formData.cost) : 0,
      biaya: formData.cost ? Number(formData.cost) : 0
    });

    setIsAddModalOpen(false);
    setFormData({
      equipmentId: '',
      qty: 1,
      maintenanceDate: todayStr,
      category: 'Pemeliharaan Preventif',
      type: 'Perawatan Rutin & Bersih',
      notes: '',
      technician: '',
      cost: '',
      status: MAINTENANCE_STATUS.BELUM_DIKIRIM
    });
  };

  const filteredList = safeMaintenanceList.filter((m) => {
    if (!m) return false;

    const eqName = (m.equipmentName || m.nama_peralatan || '').toLowerCase();
    const serviceId = (m.id || m.id_servis || '').toLowerCase();
    const notes = (m.notes || m.keterangan || m.diagnosa || '').toLowerCase();
    const search = searchTerm.toLowerCase();

    const matchesSearch = eqName.includes(search) || serviceId.includes(search) || notes.includes(search);

    const statusCategory = getMaintenanceStatusCategory(m.status);
    const matchesStatus = filterStatus === 'Semua' || statusCategory === filterStatus;

    const categoryVal = m.category || m.jenis || 'Pemeliharaan Preventif';
    const matchesType = filterType === 'Semua' || categoryVal === filterType;

    return matchesSearch && matchesStatus && matchesType;
  });

  const handleSendToService = (item) => {
    if (onUpdateStatus) {
      onUpdateStatus(item.id, MAINTENANCE_STATUS.DIKIRIM);
    }
  };

  const handleFinishService = (item, unitCount) => {
    if (onCompleteMaintenance) {
      onCompleteMaintenance(item.id, item.equipmentId, unitCount);
    } else if (onUpdateStatus) {
      onUpdateStatus(item.id, MAINTENANCE_STATUS.SELESAI);
    }
  };

  return (
    <div className="space-y-6">
      
      {preventiveWarnings.length > 0 && (
        <div className="bg-amber-50 border-l-4 border-amber-500 p-4 rounded-2xl shadow-xs flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-amber-100 rounded-xl text-amber-700">
              <BellRing className="w-5 h-5 animate-bounce" />
            </div>
            <div>
              <h4 className="font-extrabold text-sm text-amber-950">
                Peringatan Jadwal Pemeliharaan Preventif Rutin!
              </h4>
              <p className="text-xs text-amber-800">
                Terdapat <strong className="font-black underline">{preventiveWarnings.length} peralatan</strong> yang telah memasuki atau melewati jadwal servis berkala rutin.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setFilterType('Pemeliharaan Preventif');
              setFilterStatus('Belum Dikirim');
            }}
            className="px-3.5 py-2 bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs rounded-xl transition shadow-2xs whitespace-nowrap cursor-pointer"
          >
            Tampilkan Jadwal Servis
          </button>
        </div>
      )}

      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h3 className="font-extrabold text-base sm:text-lg text-slate-900">
            Jadwal & Catatan Pemeliharaan Peralatan
          </h3>
          <p className="text-xs text-slate-500">
            Pantau status perbaikan, pengiriman ke vendor/teknisi, dan kesiapan operasional alat inventaris.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsAddModalOpen(true)}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs sm:text-sm font-bold shadow-md shadow-blue-600/20 transition shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" /> Catat Pemeliharaan
        </button>
      </div>

      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between bg-white p-3 rounded-2xl border border-slate-200">
        
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3.5 top-2.5 text-slate-400" />
          <input
            type="text"
            placeholder="Cari ID servis, nama peralatan, atau keterangan..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-100"
          />
        </div>

        <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
          {[
            { key: 'Semua', label: 'Semua Jenis' },
            { key: 'Pemeliharaan Preventif', label: '🛡️ Preventif' },
            { key: 'Perbaikan Kerusakan', label: '🔧 Perbaikan' }
          ].map((cat) => (
            <button
              key={cat.key}
              type="button"
              onClick={() => setFilterType(cat.key)}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition whitespace-nowrap flex items-center gap-1.5 cursor-pointer ${
                filterType === cat.key
                  ? 'bg-white text-blue-700 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <span>{cat.label}</span>
              {cat.key === 'Pemeliharaan Preventif' && preventiveWarnings.length > 0 && (
                <span className="bg-amber-200 text-amber-900 text-[10px] px-1.5 py-0.2 rounded-full font-black animate-pulse">
                  {preventiveWarnings.length}
                </span>
              )}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1 overflow-x-auto">
          {['Semua', 'Belum Dikirim', 'Dikirim / Dalam Servis', 'Selesai'].map((st) => {
            const count = st === 'Semua'
              ? safeMaintenanceList.length
              : safeMaintenanceList.filter((m) => getMaintenanceStatusCategory(m?.status) === st).length;

            return (
              <button
                key={st}
                type="button"
                onClick={() => setFilterStatus(st)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition whitespace-nowrap cursor-pointer flex items-center gap-1.5 ${
                  filterStatus === st
                    ? 'bg-blue-600 text-white shadow-2xs'
                    : 'bg-slate-50 text-slate-600 hover:bg-slate-100 border border-slate-200'
                }`}
              >
                <span>{st}</span>
                {count > 0 && (
                  <span
                    className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
                      filterStatus === st
                        ? 'bg-white/25 text-white'
                        : 'bg-slate-200 text-slate-700'
                    }`}
                  >
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

      </div>

      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider text-[10px] sm:text-xs font-bold border-b border-slate-200">
              <tr>
                <th className="py-3.5 px-4">ID Servis</th>
                <th className="py-3.5 px-4">Peralatan & Unit</th>
                <th className="py-3.5 px-4">Tanggal & Jenis</th>
                <th className="py-3.5 px-4">Keterangan / Diagnosa</th>
                <th className="py-3.5 px-4">Teknisi & Biaya</th>
                <th className="py-3.5 px-4">Status Perbaikan</th>
                <th className="py-3.5 px-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {filteredList.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400">
                    <Wrench className="w-10 h-10 mx-auto mb-2 opacity-40" />
                    Belum ada data pemeliharaan peralatan.
                  </td>
                </tr>
              ) : (
                filteredList.map((item, idx) => {
                  const unitCount = item.qty || item.jumlah || item.jumlah_rusak || 1;
                  const categoryVal = item.category || item.jenis || 'Pemeliharaan Preventif';
                  const dateVal = item.maintenanceDate || item.tanggal || '';
                  const statusCat = getMaintenanceStatusCategory(item.status);

                  const isPreventif = categoryVal === 'Pemeliharaan Preventif';
                  const isPreventiveDue = checkIsPreventiveDue(dateVal, categoryVal, statusCat);

                  const isBelumDikirim = statusCat === MAINTENANCE_STATUS.BELUM_DIKIRIM;
                  const isDalamServis = statusCat === MAINTENANCE_STATUS.DIKIRIM;
                  const isSelesai = statusCat === MAINTENANCE_STATUS.SELESAI;

                  return (
                    <tr 
                      key={item.id || idx} 
                      className={`transition ${
                        isPreventiveDue 
                          ? 'bg-amber-50/60 hover:bg-amber-100/60 border-l-4 border-l-amber-500' 
                          : 'hover:bg-slate-50/80'
                      }`}
                    >
                      
                      <td className="py-3.5 px-4 font-mono font-bold text-blue-700 whitespace-nowrap">
                        {item.id}
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-slate-900 flex items-center gap-1">
                            {item.equipmentName || item.nama_peralatan || 'Peralatan'}
                            {isPreventiveDue && (
                              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 animate-bounce" title="Waktunya Pemeliharaan Rutin!" />
                            )}
                          </span>
                          <span className="inline-block bg-rose-100 text-rose-800 font-extrabold text-[11px] px-2 py-0.5 rounded-md border border-rose-200">
                            {unitCount} Unit
                          </span>
                        </div>
                        <span className="font-mono text-xs text-slate-400">
                          {item.equipmentId}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="font-semibold text-slate-800">
                          {item.type}
                        </div>
                        <div className={`text-[11px] flex items-center gap-1 mt-0.5 ${isPreventiveDue ? 'font-bold text-amber-700 underline' : 'text-slate-400'}`}>
                          <Calendar className="w-3 h-3" /> {dateVal}
                        </div>
                        {isPreventif ? (
                          <div className="flex items-center gap-1 mt-1">
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded-md border border-blue-200">
                              <ShieldCheck className="w-3 h-3" /> Preventif
                            </span>
                            {isPreventiveDue && (
                              <span className="inline-flex items-center gap-1 text-[10px] font-black text-amber-900 bg-amber-200 px-2 py-0.5 rounded-md border border-amber-300 animate-pulse">
                                ⚠️ Perlu Servis Rutin
                              </span>
                            )}
                          </div>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-rose-700 bg-rose-50 px-2 py-0.5 rounded-md mt-1 border border-rose-200">
                            <AlertOctagon className="w-3 h-3" /> Perbaikan Kerusakan
                          </span>
                        )}
                      </td>

                      <td className="py-3.5 px-4 max-w-xs">
                        <p className="text-xs text-slate-600 line-clamp-2">
                          {item.notes || item.keterangan || '-'}
                        </p>
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="font-medium text-slate-800">
                          {item.technician || item.teknisi || 'Petugas Lab'}
                        </div>
                        <div className="text-[11px] text-emerald-700 font-bold">
                          Rp {Number(item.cost || item.biaya || 0).toLocaleString('id-ID')}
                        </div>
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap">
                        {isSelesai ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                            <CheckCircle className="w-3.5 h-3.5 text-emerald-600" /> Selesai
                          </span>
                        ) : isDalamServis ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-blue-100 text-blue-800 border border-blue-200">
                            <Truck className="w-3.5 h-3.5 text-blue-600" /> Dikirim / Dalam Servis
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-800 border border-amber-200">
                            <Clock className="w-3.5 h-3.5 text-amber-600" /> Belum Dikirim
                          </span>
                        )}
                      </td>

                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        {isBelumDikirim ? (
                          <button
                            type="button"
                            onClick={() => handleSendToService(item)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-xs hover:shadow transition cursor-pointer active:scale-95 relative z-10"
                            title="Tandai peralatan Sedang Dikirim ke teknisi/vendor"
                          >
                            <Truck className="w-3.5 h-3.5" /> Sedang Dikirim
                          </button>
                        ) : isDalamServis ? (
                          <button
                            type="button"
                            onClick={() => handleFinishService(item, unitCount)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-xs hover:shadow transition cursor-pointer active:scale-95 relative z-10"
                            title="Selesaikan servis dan kembalikan unit ke stok siap pakai"
                          >
                            <CheckCircle className="w-3.5 h-3.5" /> Selesai Servis ({unitCount} Unit)
                          </button>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-emerald-50 text-emerald-700 rounded-xl text-xs font-bold border border-emerald-200">
                            <CheckCircle className="w-3.5 h-3.5 text-emerald-600" /> Selesai Servis
                          </span>
                        )}
                      </td>

                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-lg w-full shadow-2xl border border-slate-200 p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-4">
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center font-bold">
                  <Wrench className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-base">Catat Servis / Pemeliharaan</h3>
                  <p className="text-xs text-slate-500">Pilih jenis pemeliharaan, peralatan, dan unit yang diservis</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsAddModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 text-xs sm:text-sm">
              
              <div>
                <label className="block font-bold text-slate-700 mb-1.5">
                  Kategori Pemeliharaan <span className="text-red-500">*</span>
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <label
                    className={`flex items-center gap-2 p-2.5 rounded-xl border cursor-pointer transition ${
                      formData.category === 'Pemeliharaan Preventif'
                        ? 'border-blue-500 bg-blue-50/60 text-blue-900 font-bold shadow-2xs'
                        : 'border-slate-200 bg-slate-50/50 text-slate-600'
                    }`}
                  >
                    <input
                      type="radio"
                      name="category"
                      value="Pemeliharaan Preventif"
                      checked={formData.category === 'Pemeliharaan Preventif'}
                      onChange={() => handleCategoryChange('Pemeliharaan Preventif')}
                      className="text-blue-600 cursor-pointer"
                    />
                    <span>🛡️ Preventif (Servis)</span>
                  </label>

                  <label
                    className={`flex items-center gap-2 p-2.5 rounded-xl border cursor-pointer transition ${
                      formData.category === 'Perbaikan Kerusakan'
                        ? 'border-rose-500 bg-rose-50/60 text-rose-900 font-bold shadow-2xs'
                        : 'border-slate-200 bg-slate-50/50 text-slate-600'
                    }`}
                  >
                    <input
                      type="radio"
                      name="category"
                      value="Perbaikan Kerusakan"
                      checked={formData.category === 'Perbaikan Kerusakan'}
                      onChange={() => handleCategoryChange('Perbaikan Kerusakan')}
                      className="text-rose-600 cursor-pointer"
                    />
                    <span>🔧 Perbaikan (Rusak)</span>
                  </label>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Status Posisi Alat <span className="text-red-500">*</span>
                </label>
                <select
                  value={formData.status}
                  onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                  className="w-full px-3 py-2 border rounded-xl bg-white text-slate-900 font-semibold cursor-pointer"
                >
                  <option value={MAINTENANCE_STATUS.BELUM_DIKIRIM}>Belum Dikirim (Baru Didaftarkan)</option>
                  <option value={MAINTENANCE_STATUS.DIKIRIM}>Dikirim / Dalam Servis (Sudah di Teknisi/Vendor)</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Peralatan yang Diservis <span className="text-red-500">*</span>
                </label>
                <select
                  required
                  value={formData.equipmentId}
                  onChange={handleEquipmentSelect}
                  className="w-full px-3 py-2 border rounded-xl bg-slate-50 font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-100 cursor-pointer"
                >
                  <option value="">-- Pilih Peralatan --</option>
                  {safeEquipmentList.map((eq) => {
                    const eqId = eq.id || eq.id_peralatan;
                    const eqName = eq.name || eq.nama || eq.nama_peralatan;
                    const avail = Number(eq.availableQty ?? eq.kuantitas_tersedia ?? eq.qty ?? 0);
                    const total = Number(eq.totalQty ?? eq.kuantitas_total ?? avail);
                    return (
                      <option key={eqId} value={eqId}>
                        [{eqId}] {eqName} (Tersedia: {avail}/{total} Unit)
                      </option>
                    );
                  })}
                </select>
              </div>

              {formData.equipmentId && (
                <div className="p-3.5 bg-amber-50/70 border border-amber-200/80 rounded-2xl">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <label className="block font-bold text-amber-950 mb-0.5">
                        Berapa Jumlah Unit yang Diservis? <span className="text-red-500">*</span>
                      </label>
                      <p className="text-[11px] text-amber-800">
                        Stok siap dipinjam saat ini: <b>{selectedEqStock} Unit</b>
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <input
                        type="number"
                        min="1"
                        max={Math.max(1, selectedEqStock)}
                        required
                        value={formData.qty}
                        onChange={(e) => {
                          const val = parseInt(e.target.value) || 1;
                          setFormData({
                            ...formData,
                            qty: Math.max(1, Math.min(selectedEqStock > 0 ? selectedEqStock : 999, val))
                          });
                        }}
                        className="w-20 px-3 py-2 border border-amber-300 rounded-xl font-black text-center text-amber-900 bg-white shadow-xs text-sm focus:outline-none focus:ring-2 focus:ring-amber-300"
                      />
                      <span className="font-bold text-amber-900 text-xs">Unit</span>
                    </div>
                  </div>
                  <p className="text-[11px] text-amber-700/90 mt-2 italic">
                    ℹ️ Stok di Portal Peminjaman otomatis berkurang sebanyak <b>{formData.qty || 1} unit</b> selama proses servis berjalan.
                  </p>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Tanggal Mulai Servis</label>
                  <input
                    type="date"
                    required
                    value={formData.maintenanceDate}
                    onChange={(e) => setFormData({ ...formData, maintenanceDate: e.target.value })}
                    className="w-full px-3 py-2 border rounded-xl"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Jenis Tindakan Spesifik</label>
                  <select
                    value={formData.type}
                    onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                    className="w-full px-3 py-2 border rounded-xl bg-white cursor-pointer"
                  >
                    {formData.category === 'Pemeliharaan Preventif' ? (
                      <>
                        <option value="Perawatan Rutin & Bersih">Perawatan Rutin & Bersih</option>
                        <option value="Kalibrasi & Pengujian">Kalibrasi & Pengujian</option>
                        <option value="Pemeriksaan Berkala">Pemeriksaan Berkala</option>
                      </>
                    ) : (
                      <>
                        <option value="Perbaikan Kerusakan">Perbaikan Kerusakan</option>
                        <option value="Penggantian Sparepart">Penggantian Sparepart</option>
                        <option value="Overhaul Hardware">Overhaul Hardware</option>
                      </>
                    )}
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Diagnosa / Catatan Pemeliharaan</label>
                <textarea
                  rows={2}
                  required
                  placeholder="Jelaskan kondisi kerusakan atau rencana tindakan perawatan berkala..."
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  className="w-full px-3 py-2 border rounded-xl"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Nama Petugas / Teknisi / Vendor</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Hendra / Bengkel Servis A"
                    value={formData.technician}
                    onChange={(e) => setFormData({ ...formData, technician: e.target.value })}
                    className="w-full px-3 py-2 border rounded-xl"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Estimasi Biaya (Rp)</label>
                  <input
                    type="number"
                    min="0"
                    placeholder="0"
                    value={formData.cost}
                    onChange={(e) => setFormData({ ...formData, cost: e.target.value })}
                    className="w-full px-3 py-2 border rounded-xl"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-xl text-xs cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-xl text-xs shadow-md shadow-amber-600/20 cursor-pointer"
                >
                  Simpan Catatan Servis ({formData.qty || 1} Unit)
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

    </div>
  );
}