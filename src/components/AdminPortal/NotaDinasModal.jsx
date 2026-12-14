import React, { useState } from 'react';
import { X, FileText, Download } from 'lucide-react';
import PizZip from 'pizzip';
import Docxtemplater from 'docxtemplater';
import { saveAs } from 'file-saver';

export default function NotaDinasModal({ isOpen, onClose }) {
  const [formData, setFormData] = useState({
    nomorNota: '2.11/769/UM.01.00/VI/2026',
    yth: 'Kepala Bagian Umum',
    dari: 'Ketua Jurusan TIK',
    hal: 'Permohonan Pemeliharaan Fasilitas Gedung (AC)',
    tanggal: '29 Juni 2026',
    lokasi: 'ruang instruktur Gedung WDC Lantai 1',
    namaPengirim: 'Aditya Pratama Kusuma',
    jabatanPengirim: 'Ketua Jurusan TIK',
    imageFile: null,
    imagePreview: null
  });

  if (!isOpen) return null;

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setFormData((prev) => ({
          ...prev,
          imageFile: file,
          imagePreview: reader.result
        }));
      };
      reader.readAsDataURL(file);
    }
  };

  const generateWordFromTemplate = async () => {
    try {
      // 1. Ambil file template dari folder public
      const response = await fetch('/template-nota-dinas.docx');
      if (!response.ok) {
        throw new Error("File 'template-nota-dinas.docx' tidak ditemukan di folder public!");
      }
      const arrayBuffer = await response.arrayBuffer();

      // 2. Load template dengan PizZip & Docxtemplater
      const zip = new PizZip(arrayBuffer);
      const doc = new Docxtemplater(zip, {
        paragraphLoop: true,
        linebreaks: true,
      });

      // 3. Masukkan data form ke dalam variabel di dalam template Word
      doc.setData({
        nomorNota: formData.nomorNota,
        yth: formData.yth,
        dari: formData.dari,
        hal: formData.hal,
        tanggal: formData.tanggal,
        lokasi: formData.lokasi,
        jabatan_pengirim: formData.jabatanPengirim,
        ttd_pengirim: '', // Kosongkan untuk area tanda tangan fisik/basah
        nama_pengirim: formData.namaPengirim,
      });

      // 4. Render dokumen
      doc.render();

      // 5. Generate blob dan download file Word
      const out = doc.getZip().generate({
        type: 'blob',
        mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      });

      saveAs(out, `Nota_Dinas_${formData.nomorNota.replace(/\//g, '_')}.docx`);
    } catch (error) {
      console.error('Gagal membuat dokumen dari template:', error);
      alert(`Terjadi kesalahan: ${error.message}\nPastikan file 'template-nota-dinas.docx' sudah diletakkan di dalam folder public.`);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-xs">
      <div className="bg-white rounded-3xl max-w-lg w-full shadow-2xl border border-slate-200 p-6 relative max-h-[90vh] overflow-y-auto">
        <button onClick={onClose} className="absolute top-4 right-4 text-slate-400 hover:text-slate-700 p-1">
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2 mb-4">
          <FileText className="w-6 h-6 text-blue-600" />
          <h3 className="font-bold text-slate-900 text-lg">Buat Nota Dinas (Template Resmi)</h3>
        </div>

        <div className="space-y-3 text-xs">
          <div>
            <label className="font-semibold text-slate-700">Nomor Nota Dinas</label>
            <input
              type="text"
              value={formData.nomorNota}
              onChange={(e) => setFormData({ ...formData, nomorNota: e.target.value })}
              className="w-full p-2 border rounded-lg mt-1"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="font-semibold text-slate-700">Yth (Tujuan)</label>
              <input
                type="text"
                value={formData.yth}
                onChange={(e) => setFormData({ ...formData, yth: e.target.value })}
                className="w-full p-2 border rounded-lg mt-1"
              />
            </div>
            <div>
              <label className="font-semibold text-slate-700">Dari (Pengirim)</label>
              <input
                type="text"
                value={formData.dari}
                onChange={(e) => setFormData({ ...formData, dari: e.target.value })}
                className="w-full p-2 border rounded-lg mt-1"
              />
            </div>
          </div>

          <div>
            <label className="font-semibold text-slate-700">Hal / Subjek Perbaikan</label>
            <input
              type="text"
              value={formData.hal}
              onChange={(e) => setFormData({ ...formData, hal: e.target.value })}
              className="w-full p-2 border rounded-lg mt-1"
            />
          </div>

          <div>
            <label className="font-semibold text-slate-700">Lokasi Titik Pemeliharaan</label>
            <input
              type="text"
              value={formData.lokasi}
              onChange={(e) => setFormData({ ...formData, lokasi: e.target.value })}
              className="w-full p-2 border rounded-lg mt-1"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="font-semibold text-slate-700">Nama Penandatangan</label>
              <input
                type="text"
                value={formData.namaPengirim}
                onChange={(e) => setFormData({ ...formData, namaPengirim: e.target.value })}
                className="w-full p-2 border rounded-lg mt-1"
              />
            </div>
            <div>
              <label className="font-semibold text-slate-700">Jabatan Penandatangan</label>
              <input
                type="text"
                value={formData.jabatanPengirim}
                onChange={(e) => setFormData({ ...formData, jabatanPengirim: e.target.value })}
                className="w-full p-2 border rounded-lg mt-1"
              />
            </div>
          </div>

          <div>
            <label className="font-semibold text-slate-700">Upload Foto Lampiran Kerusakan</label>
            <input type="file" accept="image/*" onChange={handleImageChange} className="w-full p-2 border rounded-lg mt-1" />
            {formData.imagePreview && (
              <img src={formData.imagePreview} alt="Preview" className="w-32 h-24 object-cover mt-2 rounded-lg border" />
            )}
          </div>
        </div>

        <div className="mt-6 flex justify-end gap-2">
          <button onClick={onClose} className="px-4 py-2 bg-slate-100 text-slate-600 rounded-xl font-bold text-xs">
            Batal
          </button>
          <button
            onClick={generateWordFromTemplate}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold text-xs flex items-center gap-1.5 shadow-xs"
          >
            <Download className="w-4 h-4" /> Download File Word
          </button>
        </div>
      </div>
    </div>
  );
}