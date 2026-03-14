import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { letterService, CreateLetterDTO, CreateInvitationDTO, CreateActionItemDTO, Letter } from '@/lib/letterService';
import FileUpload from '../FileUpload';
import { 
  Calendar, Clock, MapPin, AlertCircle, CheckCircle2, ArrowRight, Save, 
  Building2, User, Hash, Inbox
} from 'lucide-react';
import CreatableSelect from 'react-select/creatable';

const dispositionOptions = [
  {
    label: 'Unit/Bidang',
    options: [
      { value: 'Capil', label: 'Capil (Pencatatan Sipil)' },
      { value: 'Dafduk', label: 'Dafduk (Pendaftaran Penduduk)' },
      { value: 'Inovasi', label: 'Inovasi' },
      { value: 'Keu', label: 'Keu / Keuangan' },
      { value: 'PDIP', label: 'PDIP (Pemanfaatan Data & Inovasi Pelayanan)' },
      { value: 'PIAK', label: 'PIAK (Pengelolaan Informasi Administrasi Kependudukan)' },
      { value: 'PP', label: 'PP' },
      { value: 'PPS', label: 'PPS' },
      { value: 'Umpeg', label: 'Umpeg (Umum & Kepegawaian)' },
      { value: 'PPP', label: 'PPP' },
    ],
  },
  {
    label: 'Jabatan/Pimpinan',
    options: [
      { value: 'Pak Kepala Dinas', label: 'Pak Kepala Dinas' },
      { value: 'Sekretaris Dinas', label: 'Sekretaris Dinas' },
      { value: 'Kabid-Kabid', label: 'Kabid-Kabid' },
      { value: 'Bp/Ibu Kabid', label: 'Bp/Ibu Kabid' },
      { value: 'Kasubag', label: 'Kasubag' },
      { value: 'Arsiparis', label: 'Arsiparis' },
      { value: 'Semua ASN', label: 'Semua ASN' },
    ],
  },
];

const LABELS = {
  letterNumber: "Nomor Surat",
  letterDate: "Tanggal Surat",
  from: "Instansi Pengirim",
  to: "Penerima Internal",
  nature: "Sifat Surat",
  note: "Keterangan",
  dateReceived: "Tanggal Diterima",
  disposition: "Disposisi",
  summary: "Perihal / Ringkasan Isi",
  invitation: {
    title: "Undangan Acara",
    subtitle: "Sertakan detail tanggal dan lokasi acara",
    detailsTitle: "Detail Undangan",
    date: "Tanggal Acara",
    time: "Waktu",
    timePlaceholder: "Contoh: 09:00 WIB",
    location: "Lokasi",
    notes: "Catatan Tambahan"
  },
  actionItem: {
    title: "Perlu Tindakan / Batas Waktu",
    subtitle: "Atur tenggat waktu penyelesaian",
    detailsTitle: "Tenggat Waktu",
    dueDate: "Batas Waktu (Due Date)"
  },
  attachments: "Lampiran Dokumen",
  buttons: {
    back: "Batal",
    save: "Simpan Surat Masuk",
    update: "Perbarui Surat Masuk",
  },
  placeholders: {
    letterNumber: "Contoh: 001/DIR/XII/2026",
    from: "Nama instansi pengirim...",
    to: "Ditujukan kepada bagian/personal...",
    summary: "Tuliskan ringkasan singkat isi surat...",
    location: "Alamat atau nama tempat...",
    notes: "Catatan khusus untuk undangan ini...",
    disposition: "Pilih atau ketik disposisi..."
  }
};

interface IncomingLetterFormProps {
  mode?: 'create' | 'edit';
  initialData?: Letter;
  onSuccess?: () => void;
}

export default function IncomingLetterForm({ mode = 'create', initialData, onSuccess }: IncomingLetterFormProps) {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Form State
  const [formData, setFormData] = useState<Partial<CreateLetterDTO>>({
    nature: 'Biasa',
    note: 'Srikandi',
    dateReceived: new Date().toISOString().split('T')[0],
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
        disposition: initialData.disposition || undefined,
      });

      if (initialData.invitation) {
        setIsInvitation(true);
        setInvitationData({
          eventDate: initialData.invitation.eventDate.split('T')[0],
          eventTime: initialData.invitation.eventTime || undefined,
          location: initialData.invitation.location,
          notes: initialData.invitation.notes || undefined,
        });
      }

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
        type: 'masuk',
        letterNumber: formData.letterNumber!,
        letterDate: new Date(formData.letterDate!).toISOString(),
        nature: formData.nature!,
        summary: formData.summary!,
        from: formData.from!,
        to: formData.to!,
        handler: formData.handler || 'Admin',
        note: formData.note,
        dateReceived: new Date(formData.dateReceived!).toISOString(),
        disposition: formData.disposition,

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
        await letterService.updateLetter(
          initialData.id,
          letterPayload,
          invitationPayload,
          actionItemPayload,
          files
        );
      } else {
        await letterService.createLetter(
          letterPayload,
          invitationPayload,
          actionItemPayload,
          files
        );
      }

      if (onSuccess) {
        onSuccess();
      } else {
        router.push('/letters/incoming');
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan surat masuk');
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
        
        {/* Navigation Switcher & Top Actions */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
           <div className="flex bg-gray-100 p-1 rounded-xl w-full md:w-auto">
              <button
                type="button"
                className="flex-1 md:flex-none px-6 py-2.5 rounded-lg bg-white text-blue-700 shadow-sm font-bold text-sm transition-all flex items-center justify-center gap-2"
              >
                <Inbox className="w-4 h-4" />
                Surat Masuk
              </button>
              <button
                type="button"
                onClick={() => router.push('/letters/outgoing/create')}
                className="flex-1 md:flex-none px-6 py-2.5 rounded-lg text-gray-500 font-medium text-sm hover:text-gray-700 hover:bg-gray-200/50 transition-all flex items-center justify-center gap-2"
              >
                Surat Keluar
              </button>
           </div>
           
           <button
            type="button"
            onClick={() => router.back()}
            className="px-4 py-2.5 rounded-lg border border-gray-200 bg-white text-gray-600 font-semibold hover:bg-gray-50 hover:text-red-600 transition-colors text-sm"
          >
            {LABELS.buttons.back}
          </button>
        </div>

        {/* Main Information - Clean Single Card */}
          <div className="bg-white rounded-xl border border-blue-200 shadow-sm p-6 md:p-8">
          <div className="flex items-center gap-3 mb-6 border-b border-gray-100 pb-4">
            <div className="w-10 h-10 rounded-lg bg-blue-50 flex items-center justify-center">
              <Inbox className="w-5 h-5 text-blue-600" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-gray-900">Informasi Surat Masuk</h3>
              <p className="text-sm text-gray-500">Lengkapi data surat yang diterima instansi</p>
            </div>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="flex items-center gap-2 text-sm font-semibold text-gray-700">
                <Hash className="w-4 h-4 text-gray-400" />
                {LABELS.letterNumber}
              </label>
              <input
                required
                name="letterNumber"
                value={formData.letterNumber || ''}
                onChange={handleInputChange}
                className="w-full px-4 py-3 bg-white border border-gray-300 rounded-lg text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all font-mono"
                placeholder={LABELS.placeholders.letterNumber}
              />
            </div>
            
            <div className="space-y-2">
              <label className="flex items-center gap-2 text-sm font-semibold text-gray-700">
                <Calendar className="w-4 h-4 text-gray-400" />
                {LABELS.letterDate}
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
                {LABELS.from}
              </label>
              <input
                required
                name="from"
                value={formData.from || ''}
                onChange={handleInputChange}
                className="w-full px-4 py-3 bg-white border border-gray-300 rounded-lg text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                placeholder={LABELS.placeholders.from}
              />
            </div>

            <div className="space-y-2">
              <label className="flex items-center gap-2 text-sm font-semibold text-gray-700">
                <User className="w-4 h-4 text-gray-400" />
                {LABELS.to}
              </label>
              <input
                required
                name="to"
                value={formData.to || ''}
                onChange={handleInputChange}
                className="w-full px-4 py-3 bg-white border border-gray-300 rounded-lg text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                placeholder={LABELS.placeholders.to}
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-semibold text-gray-700">{LABELS.nature}</label>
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
              <label className="text-sm font-semibold text-gray-700">{LABELS.note}</label>
              <div className="flex bg-gray-100 p-1 rounded-lg">
                <button
                  type="button"
                  onClick={() => setFormData(prev => ({ ...prev, note: 'Srikandi' }))}
                  className={`flex-1 py-2 text-sm font-medium rounded-md transition-all ${
                    (formData.note || 'Srikandi') === 'Srikandi'
                      ? 'bg-white text-blue-600 shadow-sm'
                      : 'text-gray-500 hover:text-gray-700'
                  }`}
                >
                  Aplikasi Srikandi
                </button>
                <button
                  type="button"
                  onClick={() => setFormData(prev => ({ ...prev, note: 'Manual' }))}
                  className={`flex-1 py-2 text-sm font-medium rounded-md transition-all ${
                    formData.note === 'Manual'
                      ? 'bg-white text-blue-600 shadow-sm'
                      : 'text-gray-500 hover:text-gray-700'
                  }`}
                >
                  Input Manual
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-semibold text-gray-700">{LABELS.dateReceived}</label>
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
              <label className="text-sm font-semibold text-gray-700">{LABELS.disposition}</label>
              <CreatableSelect
                isMulti
                name="disposition"
                options={dispositionOptions}
                className="text-sm"
                classNamePrefix="select"
                placeholder={LABELS.placeholders.disposition}
                value={formData.disposition ? formData.disposition.split(', ').map(val => ({ label: val, value: val })) : []}
                onChange={(newValue) => {
                  const values = newValue ? newValue.map((v) => v.value).join(', ') : '';
                  setFormData(prev => ({ ...prev, disposition: values }));
                }}
                styles={{
                  control: (base) => ({
                    ...base,
                    padding: '0.3rem',
                    borderRadius: '0.5rem',
                    borderColor: '#d1d5db',
                    boxShadow: 'none',
                    '&:hover': {
                      borderColor: '#9ca3af'
                    }
                  }),
                  multiValue: (base) => ({
                    ...base,
                    backgroundColor: '#eff6ff', // blue-50
                    borderRadius: '0.375rem',
                  }),
                  multiValueLabel: (base) => ({
                    ...base,
                    color: '#1e40af', // blue-800
                    fontWeight: 600,
                  }),
                  multiValueRemove: (base) => ({
                    ...base,
                    color: '#1e40af', // blue-800
                    '&:hover': {
                      backgroundColor: '#dbeafe', // blue-100
                      color: '#1e3a8a', // blue-900
                    },
                  }),
                  option: (base, state) => ({
                   ...base,
                   backgroundColor: state.isSelected ? '#2563eb' : state.isFocused ? '#f3f4f6' : 'white',
                   color: state.isSelected ? 'white' : '#1f2937',
                   ':active': {
                     backgroundColor: '#2563eb', // blue-600
                   },
                  }),
                  menu: (base) => ({
                    ...base,
                    zIndex: 9999, // Ensure dropdown is on top
                  }),
                }}
              />
            </div>
          </div>
          
          <div className="mt-6 space-y-2">
            <label className="text-sm font-semibold text-gray-700">{LABELS.summary}</label>
            <textarea
              required
              name="summary"
              value={formData.summary || ''}
              onChange={handleInputChange}
              rows={4}
              className="w-full px-4 py-3 bg-white border border-gray-300 rounded-lg text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all resize-y"
              placeholder={LABELS.placeholders.summary}
            />
          </div>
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
                 <span className={`font-semibold ${isInvitation ? 'text-blue-800' : 'text-gray-700'}`}>{LABELS.invitation.title}</span>
                 {isInvitation && <CheckCircle2 className="w-4 h-4 text-blue-600" />}
               </div>
               <p className="text-xs text-gray-500 mt-0.5">{LABELS.invitation.subtitle}</p>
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
                 <span className={`font-semibold ${isActionItem ? 'text-red-800' : 'text-gray-700'}`}>{LABELS.actionItem.title}</span>
                 {isActionItem && <CheckCircle2 className="w-4 h-4 text-red-600" />}
               </div>
               <p className="text-xs text-gray-500 mt-0.5">{LABELS.actionItem.subtitle}</p>
             </div>
          </div>
        </div>

        {/* Dynamic Details */}
        {isInvitation && (
          <div className="bg-white rounded-xl border border-blue-200 p-6 shadow-sm">
            <h4 className="font-bold text-gray-800 mb-4 flex items-center gap-2">
              <Calendar className="w-4 h-4 text-blue-600" />
              {LABELS.invitation.detailsTitle}
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-semibold text-gray-700">{LABELS.invitation.date}</label>
                <input
                  required
                  type="date"
                  value={invitationData.eventDate || ''}
                  onChange={(e) => setInvitationData(prev => ({ ...prev, eventDate: e.target.value }))}
                  className="w-full px-4 py-2.5 bg-white border border-gray-300 rounded-lg text-sm text-slate-900 placeholder:text-slate-500 focus:outline-none focus:border-blue-500 transition-all"
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-semibold text-gray-700">{LABELS.invitation.time}</label>
                <input
                  type="time"
                  value={invitationData.eventTime || ''}
                  onChange={(e) => setInvitationData(prev => ({ ...prev, eventTime: e.target.value }))}
                  className="w-full px-4 py-2.5 bg-white border border-gray-300 rounded-lg text-sm text-slate-900 placeholder:text-slate-500 focus:outline-none focus:border-blue-500 transition-all"
                />
              </div>
              <div className="md:col-span-2 space-y-2">
                <label className="text-sm font-semibold text-gray-700">{LABELS.invitation.location}</label>
                <div className="relative">
                  <MapPin className="absolute left-3 top-3 w-4 h-4 text-gray-400" />
                  <input
                    required
                    value={invitationData.location || ''}
                    onChange={(e) => setInvitationData(prev => ({ ...prev, location: e.target.value }))}
                    className="w-full pl-10 pr-4 py-2.5 bg-white border border-gray-300 rounded-lg text-sm text-slate-900 placeholder:text-slate-500 focus:outline-none focus:border-blue-500 transition-all"
                    placeholder={LABELS.placeholders.location}
                  />
                </div>
              </div>
              <div className="md:col-span-2 space-y-2">
                <label className="text-sm font-semibold text-gray-700">{LABELS.invitation.notes}</label>
                <textarea
                  value={invitationData.notes || ''}
                  onChange={(e) => setInvitationData(prev => ({ ...prev, notes: e.target.value }))}
                  rows={2}
                  className="w-full px-4 py-2.5 bg-white border border-gray-300 rounded-lg text-sm text-slate-900 placeholder:text-slate-500 focus:outline-none focus:border-blue-500 transition-all resize-none"
                  placeholder={LABELS.placeholders.notes}
                />
              </div>
            </div>
          </div>
        )}

        {isActionItem && (
          <div className="bg-white rounded-xl border border-red-200 p-6 shadow-sm">
             <h4 className="font-bold text-gray-800 mb-4 flex items-center gap-2">
              <Clock className="w-4 h-4 text-red-600" />
              {LABELS.actionItem.detailsTitle}
            </h4>
            <div className="space-y-2">
              <label className="text-sm font-semibold text-gray-700">{LABELS.actionItem.dueDate}</label>
              <input
                required
                type="date"
                value={actionItemData.dueDate || ''}
                onChange={(e) => setActionItemData(prev => ({ ...prev, dueDate: e.target.value }))}
                className="w-full px-4 py-2.5 bg-white border border-gray-300 rounded-lg text-sm text-slate-900 placeholder:text-slate-500 focus:outline-none focus:border-red-500 transition-all"
              />
            </div>
          </div>
        )}

        {/* Attachments */}
        <div className="bg-white rounded-xl border border-blue-200 shadow-sm p-6">
          <h3 className="text-sm font-bold text-gray-900 flex items-center gap-2 mb-4">
            <Save className="w-4 h-4 text-blue-600" />
            {LABELS.attachments}
          </h3>
          <FileUpload onFilesChange={setFiles} />
        </div>

        {/* Actions - Save Button Only */}
        <div className="pt-2">
          <button
            type="submit"
            disabled={isLoading}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3.5 px-8 rounded-xl shadow-lg hover:shadow-xl transition-all disabled:opacity-70 disabled:cursor-not-allowed flex items-center justify-center gap-2 transform active:scale-[0.99]"
          >
            {isLoading ? (
              mode === 'edit' ? 'Memperbarui...' : 'Menyimpan...'
            ) : (
              <>
                {mode === 'edit' ? LABELS.buttons.update : LABELS.buttons.save}
                <ArrowRight className="w-5 h-5" />
              </>
            )}
          </button>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 p-4 rounded-xl flex items-center gap-3 text-red-700">
            <AlertCircle className="w-5 h-5 shrink-0" />
            <p className="text-sm font-medium">{error}</p>
          </div>
        )}
      </form>
    </div>
  );
}
