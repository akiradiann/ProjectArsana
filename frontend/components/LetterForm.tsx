'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { letterService, CreateLetterDTO, CreateInvitationDTO, CreateActionItemDTO, Letter } from '../lib/letterService';
import FileUpload from './FileUpload';
import { 
  Calendar, Clock, MapPin, AlertCircle, CheckCircle2, ArrowRight, Save, 
  Mail, Send, FileText, Building2, User, Hash 
} from 'lucide-react';

interface LetterFormProps {
  mode?: 'create' | 'edit';
  initialData?: Letter;
  onSuccess?: () => void;
}

export default function LetterForm({ mode = 'create', initialData, onSuccess }: LetterFormProps) {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Form State
  const [type, setType] = useState<'masuk' | 'keluar'>('masuk');
  const [formData, setFormData] = useState<Partial<CreateLetterDTO>>({
    nature: 'Biasa',
    note: 'Manual',
    dateReceived: new Date().toISOString().split('T')[0],
    dateCreated: new Date().toISOString().split('T')[0],
    letterDate: new Date().toISOString().split('T')[0],
  });

  // Dynamic Sections
  const [isInvitation, setIsInvitation] = useState(false);
  const [invitationData, setInvitationData] = useState<Partial<CreateInvitationDTO>>({
    eventDate: new Date().toISOString().split('T')[0],
  });

  const [isActionItem, setIsActionItem] = useState(false);
  const [actionItemData, setActionItemData] = useState<Partial<CreateActionItemDTO>>({
    dueDate: new Date().toISOString().split('T')[0],
  });

  const [files, setFiles] = useState<File[]>([]);

  // Pre-populate form when in edit mode
  useEffect(() => {
    if (mode === 'edit' && initialData) {
      setType(initialData.type);
      setFormData({
        letterNumber: initialData.letterNumber,
        letterDate: initialData.letterDate.split('T')[0],
        nature: initialData.nature,
        summary: initialData.summary,
        from: initialData.from,
        to: initialData.to,
        handler: initialData.handler,
        note: initialData.note || 'Manual',
        dateReceived: initialData.dateReceived?.split('T')[0],
        dateCreated: initialData.dateCreated?.split('T')[0],
        disposition: initialData.disposition || undefined,
        securityClass: initialData.securityClass || undefined,
        classificationCode: initialData.classificationCode || undefined,
        serialNumber: initialData.serialNumber || undefined,
      });

      // Set invitation if exists
      if (initialData.invitation) {
        setIsInvitation(true);
        setInvitationData({
          eventDate: initialData.invitation.eventDate.split('T')[0],
          eventTime: initialData.invitation.eventTime || undefined,
          location: initialData.invitation.location,
          notes: initialData.invitation.notes || undefined,
        });
      }

      // Set action item if exists
      if (initialData.actionItem) {
        setIsActionItem(true);
        setActionItemData({
          dueDate: initialData.actionItem.dueDate.split('T')[0],
        });
      }
    }
  }, [mode, initialData]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    try {
      const letterPayload: CreateLetterDTO = {
        type,
        letterNumber: formData.letterNumber!,
        letterDate: new Date(formData.letterDate!).toISOString(),
        nature: formData.nature!,
        summary: formData.summary!,
        from: formData.from!,
        to: formData.to!,
        handler: formData.handler || 'Admin',
        note: formData.note,
        
        ...(type === 'masuk' ? {
          dateReceived: new Date(formData.dateReceived!).toISOString(),
          disposition: formData.disposition,
        } : {
          dateCreated: new Date(formData.dateCreated!).toISOString(),
          securityClass: formData.securityClass,
          classificationCode: formData.classificationCode,
          serialNumber: formData.serialNumber,
        }),

        isInvitation,
        isActionItem,
      };

      const invitationPayload = isInvitation ? {
        eventDate: new Date(invitationData.eventDate!).toISOString(),
        eventTime: invitationData.eventTime,
        location: invitationData.location!,
        notes: invitationData.notes,
      } : undefined;

      const actionItemPayload = isActionItem ? {
        dueDate: new Date(actionItemData.dueDate!).toISOString(),
      } : undefined;

      if (mode === 'edit' && initialData) {
        // Update existing letter
        await letterService.updateLetter(
          initialData.id,
          letterPayload,
          invitationPayload,
          actionItemPayload,
          files
        );
      } else {
        // Create new letter
        await letterService.createLetter(
          letterPayload,
          invitationPayload,
          actionItemPayload,
          files
        );
      }

      // Call success callback or redirect
      if (onSuccess) {
        onSuccess();
      } else {
        router.push('/letters');
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan surat');
    } finally {
      setIsLoading(false);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  return (
    <div className="max-w-5xl mx-auto py-6">
      <form onSubmit={handleSubmit} className="space-y-6">
        
        {/* Type Selector (Simple Tabs) */}
        <div className="bg-white p-1.5 rounded-xl border border-gray-200 shadow-sm inline-flex w-full md:w-auto">
          <button
            type="button"
            onClick={() => setType('masuk')}
            className={`flex-1 md:flex-none px-6 py-2.5 rounded-lg text-sm font-semibold flex items-center justify-center gap-2 transition-all ${
              type === 'masuk'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-gray-500 hover:bg-gray-50'
            }`}
          >
            <Mail className="w-4 h-4" />
            Surat Masuk
          </button>
          <button
            type="button"
            onClick={() => setType('keluar')}
            className={`flex-1 md:flex-none px-6 py-2.5 rounded-lg text-sm font-semibold flex items-center justify-center gap-2 transition-all ${
              type === 'keluar'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-gray-500 hover:bg-gray-50'
            }`}
          >
            <Send className="w-4 h-4" />
            Surat Keluar
          </button>
        </div>

        {/* Main Information - Clean Single Card */}
          <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6 md:p-8">
          <div className="flex items-center gap-3 mb-6 border-b border-gray-100 pb-4">
            <div className="w-10 h-10 rounded-lg bg-blue-50 flex items-center justify-center">
              <FileText className="w-5 h-5 text-blue-600" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-gray-900">Informasi Surat</h3>
              <p className="text-sm text-gray-500">Isi detail utama surat dengan lengkap</p>
            </div>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="flex items-center gap-2 text-sm font-semibold text-gray-700">
                <Hash className="w-4 h-4 text-gray-400" />
                Nomor Surat
              </label>
              <input
                required
                name="letterNumber"
                value={formData.letterNumber || ''}
                onChange={handleInputChange}
                className="w-full px-4 py-3 bg-white border border-gray-300 rounded-lg text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all font-mono"
                placeholder="Contoh: 001/DIR/XII/2025"
              />
            </div>
            
            <div className="space-y-2">
              <label className="flex items-center gap-2 text-sm font-semibold text-gray-700">
                <Calendar className="w-4 h-4 text-gray-400" />
                Tanggal Surat
              </label>
              <input
                required
                type="date"
                name="letterDate"
                value={formData.letterDate || ''}
                onChange={handleInputChange}
                className="w-full px-4 py-3 bg-white border border-gray-300 rounded-lg text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
              />
            </div>

            <div className="space-y-2">
              <label className="flex items-center gap-2 text-sm font-semibold text-gray-700">
                <Building2 className="w-4 h-4 text-gray-400" />
                {type === 'masuk' ? 'Instansi Pengirim' : 'Instansi Tujuan'}
              </label>
              <input
                required
                name={type === 'masuk' ? 'from' : 'to'}
                value={type === 'masuk' ? formData.from : formData.to || ''}
                onChange={(e) => setFormData(prev => ({ ...prev, [type === 'masuk' ? 'from' : 'to']: e.target.value }))}
                className="w-full px-4 py-3 bg-white border border-gray-300 rounded-lg text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                placeholder="Nama instansi..."
              />
            </div>

            <div className="space-y-2">
              <label className="flex items-center gap-2 text-sm font-semibold text-gray-700">
                <User className="w-4 h-4 text-gray-400" />
                {type === 'masuk' ? 'Penerima Internal' : 'Pengirim Internal'}
              </label>
              <input
                required
                name={type === 'masuk' ? 'to' : 'from'}
                value={type === 'masuk' ? formData.to : formData.from || ''}
                onChange={(e) => setFormData(prev => ({ ...prev, [type === 'masuk' ? 'to' : 'from']: e.target.value }))}
                className="w-full px-4 py-3 bg-white border border-gray-300 rounded-lg text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                placeholder="Nama bagian atau personal..."
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-semibold text-gray-700">Sifat Surat</label>
              <select
                name="nature"
                value={formData.nature}
                onChange={handleInputChange}
                className="w-full px-4 py-3 bg-white border border-gray-300 rounded-lg text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
              >
                <option value="Biasa">Biasa</option>
                <option value="Segera">Segera</option>
                <option value="Penting">Penting</option>
                <option value="Rahasia">Rahasia</option>
              </select>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-semibold text-gray-700">Keterangan / Sumber</label>
              <select
                name="note"
                value={formData.note || 'Manual'}
                onChange={handleInputChange}
                className="w-full px-4 py-3 bg-white border border-gray-300 rounded-lg text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
              >
                <option value="Manual">Input Manual</option>
                <option value="Srikandi">Srikandi</option>
              </select>
            </div>

            {type === 'masuk' ? (
              <>
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-gray-700">Tanggal Diterima</label>
                  <input
                    required
                    type="date"
                    name="dateReceived"
                    value={formData.dateReceived || ''}
                    onChange={handleInputChange}
                    className="w-full px-4 py-3 bg-white border border-gray-300 rounded-lg text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-gray-700">Disposisi</label>
                  <input
                    name="disposition"
                    value={formData.disposition || ''}
                    onChange={handleInputChange}
                    className="w-full px-4 py-3 bg-white border border-gray-300 rounded-lg text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                    placeholder="Isi instruksi disposisi jika ada..."
                  />
                </div>
              </>
            ) : (
              <div className="space-y-2">
                <label className="text-sm font-semibold text-gray-700">Klasifikasi Keamanan</label>
                <input
                  name="securityClass"
                  value={formData.securityClass || ''}
                  onChange={handleInputChange}
                  className="w-full px-4 py-3 bg-white border border-gray-300 rounded-lg text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                  placeholder="Contoh: Terbatas, Rahasia..."
                />
              </div>
            )}
          </div>
          </div>
          <div className="mt-6 space-y-2">
            <label className="text-sm font-semibold text-gray-700">Perihal / Ringkasan Isi</label>
            <textarea
              required
              name="summary"
              value={formData.summary || ''}
              onChange={handleInputChange}
              rows={4}
              className="w-full px-4 py-3 bg-white border border-gray-300 rounded-lg text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all resize-y"
              placeholder="Tuliskan ringkasan singkat isi surat..."
            />
          </div>


        {/* Options Row */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Invitation Toggle */}
          <div 
             onClick={() => setIsInvitation(!isInvitation)}
             className={`cursor-pointer border rounded-xl p-4 flex items-center gap-4 transition-all ${
               isInvitation 
                 ? 'bg-blue-50 border-blue-200' 
                 : 'bg-white border-gray-200 hover:border-gray-300'
             }`}
          >
             <div className={`p-2 rounded-lg ${isInvitation ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-500'}`}>
               <Calendar className="w-5 h-5" />
             </div>
             <div>
               <div className="flex items-center gap-2">
                 <span className={`font-semibold ${isInvitation ? 'text-blue-800' : 'text-gray-700'}`}>Undangan Acara</span>
                 {isInvitation && <CheckCircle2 className="w-4 h-4 text-blue-600" />}
               </div>
               <p className="text-xs text-gray-500 mt-0.5">Sertakan detail tanggal dan lokasi acara</p>
             </div>
          </div>

          {/* Action Item Toggle */}
          <div 
             onClick={() => setIsActionItem(!isActionItem)}
             className={`cursor-pointer border rounded-xl p-4 flex items-center gap-4 transition-all ${
               isActionItem 
                 ? 'bg-red-50 border-red-200' 
                 : 'bg-white border-gray-200 hover:border-gray-300'
             }`}
          >
             <div className={`p-2 rounded-lg ${isActionItem ? 'bg-red-600 text-white' : 'bg-gray-100 text-gray-500'}`}>
               <Clock className="w-5 h-5" />
             </div>
             <div>
               <div className="flex items-center gap-2">
                 <span className={`font-semibold ${isActionItem ? 'text-red-800' : 'text-gray-700'}`}>Perlu Tindakan / Batas Waktu</span>
                 {isActionItem && <CheckCircle2 className="w-4 h-4 text-red-600" />}
               </div>
               <p className="text-xs text-gray-500 mt-0.5">Atur tenggat waktu penyelesaian</p>
             </div>
          </div>
        </div>

        {/* Dynamic Details */}
        {isInvitation && (
          <div className="bg-white rounded-xl border border-blue-200 p-6 shadow-sm">
            <h4 className="font-bold text-gray-800 mb-4 flex items-center gap-2">
              <Calendar className="w-4 h-4 text-blue-600" />
              Detail Undangan
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-semibold text-gray-700">Tanggal Acara</label>
                <input
                  required
                  type="date"
                  value={invitationData.eventDate || ''}
                  onChange={(e) => setInvitationData(prev => ({ ...prev, eventDate: e.target.value }))}
                  className="w-full px-4 py-2.5 bg-white border border-gray-300 rounded-lg text-sm focus:outline-none focus:border-blue-500 transition-all"
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-semibold text-gray-700">Waktu</label>
                <input
                  type="text"
                  placeholder="Contoh: 09:00 WIB"
                  value={invitationData.eventTime || ''}
                  onChange={(e) => setInvitationData(prev => ({ ...prev, eventTime: e.target.value }))}
                  className="w-full px-4 py-2.5 bg-white border border-gray-300 rounded-lg text-sm focus:outline-none focus:border-blue-500 transition-all"
                />
              </div>
              <div className="md:col-span-2 space-y-2">
                <label className="text-sm font-semibold text-gray-700">Lokasi</label>
                <div className="relative">
                  <MapPin className="absolute left-3 top-3 w-4 h-4 text-gray-400" />
                  <input
                    required
                    value={invitationData.location || ''}
                    onChange={(e) => setInvitationData(prev => ({ ...prev, location: e.target.value }))}
                    className="w-full pl-10 pr-4 py-2.5 bg-white border border-gray-300 rounded-lg text-sm focus:outline-none focus:border-blue-500 transition-all"
                    placeholder="Alamat atau nama tempat..."
                  />
                </div>
              </div>
              <div className="md:col-span-2 space-y-2">
                <label className="text-sm font-semibold text-gray-700">Catatan Tambahan</label>
                <textarea
                  value={invitationData.notes || ''}
                  onChange={(e) => setInvitationData(prev => ({ ...prev, notes: e.target.value }))}
                  rows={2}
                  className="w-full px-4 py-2.5 bg-white border border-gray-300 rounded-lg text-sm focus:outline-none focus:border-blue-500 transition-all resize-none"
                  placeholder="Catatan khusus untuk undangan ini..."
                />
              </div>
            </div>
          </div>
        )}

        {isActionItem && (
          <div className="bg-white rounded-xl border border-red-200 p-6 shadow-sm">
             <h4 className="font-bold text-gray-800 mb-4 flex items-center gap-2">
              <Clock className="w-4 h-4 text-red-600" />
              Tenggat Waktu
            </h4>
            <div className="space-y-2">
              <label className="text-sm font-semibold text-gray-700">Batas Waktu (Due Date)</label>
              <input
                required
                type="date"
                value={actionItemData.dueDate || ''}
                onChange={(e) => setActionItemData(prev => ({ ...prev, dueDate: e.target.value }))}
                className="w-full px-4 py-2.5 bg-white border border-gray-300 rounded-lg text-sm focus:outline-none focus:border-red-500 transition-all"
              />
            </div>
          </div>
        )}

        {/* Attachments */}
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6">
          <h3 className="text-sm font-bold text-gray-900 flex items-center gap-2 mb-4">
            <Save className="w-4 h-4 text-blue-600" />
            Lampiran Dokumen
          </h3>
          <FileUpload onFilesChange={setFiles} />
        </div>

        {/* Actions */}
        <div className="flex gap-4 pt-4">
          <button
            type="button"
            onClick={() => router.back()}
            className="px-6 py-3 rounded-xl border border-gray-300 bg-white text-gray-700 font-semibold hover:bg-gray-50 transition-colors w-full md:w-auto"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={isLoading}
            className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-8 rounded-xl shadow-sm hover:shadow-md transition-all disabled:opacity-70 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {isLoading ? (
              mode === 'edit' ? 'Memperbarui...' : 'Menyimpan...'
            ) : (
              <>
                {mode === 'edit' ? 'Perbarui Surat' : 'Simpan Surat'}
                <ArrowRight className="w-5 h-5" />
              </>
            )}
          </button>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 p-4 rounded-xl flex items-center gap-3 text-red-700">
            <AlertCircle className="w-5 h-5 flex-shrink-0" />
            <p className="text-sm font-medium">{error}</p>
          </div>
        )}
      </form>
    </div>
  );
}