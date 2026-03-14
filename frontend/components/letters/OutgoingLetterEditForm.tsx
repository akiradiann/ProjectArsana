'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useForm, useWatch, SubmitHandler } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { outgoingLetterSchema, OutgoingLetterFormData } from '@/lib/validation/letterSchema';
import { letterService, Letter, CreateLetterDTO } from '@/lib/letterService';
import FileUpload from '../FileUpload';
import PDFViewer from '../PDFViewer';
import {
  Calendar, Clock, MapPin, AlertCircle, CheckCircle2, ArrowRight, Save,
  Send, Building2, User, Hash, FileText, AlertTriangle, X
} from 'lucide-react';

const LABELS = {
  letterNumber: "Nomor Surat",
  letterDate: "Tanggal Surat",
  dateCreated: "Tanggal Dibuat",
  from: "Pengirim Internal (Dari)",
  to: "Kepada",
  nature: "Sifat Surat",
  note: "Keterangan",
  securityClass: "Klasifikasi Keamanan",
  classificationCode: "Kode Klasifikasi",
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
    title: "Perlu Tindakan",
    subtitle: "Atur tenggat waktu penyelesaian",
    detailsTitle: "Tenggat Waktu",
    dueDate: "Batas Waktu (Due Date)"
  },
  attachments: "Lampiran Dokumen",
  buttons: {
    back: "Batal",
    update: "Perbarui Surat Keluar",
  },
  placeholders: {
    letterNumber: "Contoh: 001/KEL/XII/2026",
    from: "Nama bagian atau personal pengirim...",
    to: "Ditujukan kepada bagian/instansi...",
    summary: "Tuliskan ringkasan singkat isi surat...",
    location: "Alamat atau nama tempat...",
    notes: "Catatan khusus untuk undangan ini...",
    securityClass: "Contoh: Terbatas, Rahasia...",
    classificationCode: "Contoh: 001, 100...",
  }
};

interface OutgoingLetterEditFormProps {
  initialData: Letter;
  onSuccess?: () => void;
}

export default function OutgoingLetterEditForm({ initialData, onSuccess }: OutgoingLetterEditFormProps) {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [files, setFiles] = useState<File[]>([]);
  const [previewAttachmentId, setPreviewAttachmentId] = useState<number | null>(null);

  const {
    register,
    handleSubmit,
    control,
    setValue,
    formState: { errors }
  } = useForm<OutgoingLetterFormData>({
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    resolver: zodResolver(outgoingLetterSchema) as any,
    defaultValues: {
      type: 'keluar',
      letterNumber: initialData.letterNumber,
      letterDate: initialData.letterDate.split('T')[0],
      nature: initialData.nature as OutgoingLetterFormData['nature'],
      summary: initialData.summary,
      from: initialData.from,
      to: initialData.to,
      note: initialData.note || '',
      dateCreated: initialData.dateCreated ? initialData.dateCreated.split('T')[0] : '',
      securityClass: initialData.securityClass || '',
      classificationCode: initialData.classificationCode || '',
      serialNumber: initialData.serialNumber || '',
      isInvitation: Boolean(initialData.invitation),
      isActionItem: Boolean(initialData.actionItem),
      invitation: initialData.invitation ? {
        eventDate: initialData.invitation.eventDate.split('T')[0],
        eventTime: initialData.invitation.eventTime || '',
        location: initialData.invitation.location,
        notes: initialData.invitation.notes || '',
      } : undefined,
      actionItem: initialData.actionItem ? {
        dueDate: initialData.actionItem.dueDate.split('T')[0],
      } : undefined,
    } as OutgoingLetterFormData
  });

  const isInvitation = useWatch({ control, name: 'isInvitation' });
  const isActionItem = useWatch({ control, name: 'isActionItem' });

   // Update nested fields defaults if toggled on
   useEffect(() => {
    if (isInvitation && !initialData.invitation) {
        // Set default values if needed
    }
  }, [isInvitation, initialData.invitation]);

  const onSubmit: SubmitHandler<OutgoingLetterFormData> = async (data) => {
    setIsLoading(true);
    setSubmitError(null);

    try {
      const letterPayload: CreateLetterDTO = {
        type: 'keluar',
        letterNumber: data.letterNumber,
        letterDate: new Date(data.letterDate).toISOString(),
        nature: data.nature,
        summary: data.summary,
        from: data.from,
        to: data.to,
        handler: 'Admin',
        note: data.note,
        dateCreated: new Date(data.dateCreated).toISOString(),
        securityClass: data.securityClass,
        classificationCode: data.classificationCode,
        serialNumber: data.serialNumber,

        isInvitation: data.isInvitation,
        isActionItem: data.isActionItem,
      };

      const invitationPayload = data.isInvitation && data.invitation ? {
        eventDate: new Date(data.invitation.eventDate).toISOString(),
        eventTime: data.invitation.eventTime,
        location: data.invitation.location,
        notes: data.invitation.notes,
      } : undefined;

      const actionItemPayload = data.isActionItem && data.actionItem ? {
        dueDate: new Date(data.actionItem.dueDate).toISOString(),
      } : undefined;

      await letterService.updateLetter(
        initialData.id,
        letterPayload,
        invitationPayload,
        actionItemPayload,
        files
      );

      if (onSuccess) {
        onSuccess();
      } else {
        router.push('/letters/outgoing');
      }
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Gagal memperbarui surat');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto py-6">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">

        {/* Navigation & Actions */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
           {/* No type switcher in edit mode */}
           <div className="flex items-center gap-2 px-4 py-2 bg-red-50 border border-red-100 rounded-lg text-red-700 font-medium text-sm">
             <Send className="w-4 h-4" />
             Mode Edit: Surat Keluar
           </div>

           <button
            type="button"
            onClick={() => router.back()}
            className="px-4 py-2.5 rounded-lg border border-slate-200 bg-white text-slate-600 font-semibold hover:bg-slate-50 hover:text-red-600 transition-colors text-sm"
          >
            {LABELS.buttons.back}
          </button>
        </div>

        {/* Main Information */}
          <div className="bg-white rounded-xl border border-red-200 shadow-sm p-6 md:p-8">
          <div className="flex items-center gap-3 mb-6 border-b border-slate-100 pb-4">
            <div className="w-10 h-10 rounded-lg bg-red-50 flex items-center justify-center">
              <Send className="w-5 h-5 text-red-600" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-900">Informasi Surat Keluar</h3>
              <p className="text-sm text-slate-500">Perbarui data surat yang dikirim internal</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="flex items-center gap-2 text-sm font-semibold text-slate-700">
                <Hash className="w-4 h-4 text-slate-400" />
                {LABELS.letterNumber}
              </label>
              <input
                {...register('letterNumber')}
                className="w-full px-4 py-3 bg-white border border-slate-300 rounded-lg text-sm text-slate-900 placeholder:text-slate-400 transition-all focus:ring-2 focus:ring-red-500/20 focus:border-red-500 font-mono"
                placeholder={LABELS.placeholders.letterNumber}
              />
              {errors.letterNumber && <p className="text-xs text-red-500">{errors.letterNumber.message}</p>}
            </div>

            <div className="space-y-2">
              <label className="flex items-center gap-2 text-sm font-semibold text-slate-700">
                <Calendar className="w-4 h-4 text-slate-400" />
                {LABELS.letterDate}
              </label>
              <input
                type="date"
                {...register('letterDate')}
                className="w-full px-4 py-3 bg-white border border-slate-300 rounded-lg text-sm text-slate-900 placeholder:text-slate-400 transition-all focus:ring-2 focus:ring-red-500/20 focus:border-red-500"
              />
              {errors.letterDate && <p className="text-xs text-red-500">{errors.letterDate.message}</p>}
            </div>

            <div className="space-y-2">
              <label className="flex items-center gap-2 text-sm font-semibold text-slate-700">
                <Calendar className="w-4 h-4 text-slate-400" />
                {LABELS.dateCreated}
              </label>
              <input
                type="date"
                {...register('dateCreated')}
                className="w-full px-4 py-3 bg-white border border-slate-300 rounded-lg text-sm text-slate-900 placeholder:text-slate-400 transition-all focus:ring-2 focus:ring-red-500/20 focus:border-red-500"
              />
              {errors.dateCreated && <p className="text-xs text-red-500">{errors.dateCreated.message}</p>}
            </div>

            <div className="space-y-2">
              <label className="flex items-center gap-2 text-sm font-semibold text-slate-700">
                <User className="w-4 h-4 text-slate-400" />
                {LABELS.from}
              </label>
              <input
                {...register('from')}
                className="w-full px-4 py-3 bg-white border border-slate-300 rounded-lg text-sm text-slate-900 placeholder:text-slate-400 transition-all focus:ring-2 focus:ring-red-500/20 focus:border-red-500"
                placeholder={LABELS.placeholders.from}
              />
              {errors.from && <p className="text-xs text-red-500">{errors.from.message}</p>}
            </div>

            <div className="space-y-2">
              <label className="flex items-center gap-2 text-sm font-semibold text-slate-700">
                <Building2 className="w-4 h-4 text-slate-400" />
                {LABELS.to}
              </label>
              <input
                {...register('to')}
                className="w-full px-4 py-3 bg-white border border-slate-300 rounded-lg text-sm text-slate-900 placeholder:text-slate-400 transition-all focus:ring-2 focus:ring-red-500/20 focus:border-red-500"
                placeholder={LABELS.placeholders.to}
              />
               {errors.to && <p className="text-xs text-red-500">{errors.to.message}</p>}
            </div>

            <div className="space-y-2">
              <label className="text-sm font-semibold text-slate-700">{LABELS.nature}</label>
              <select
                {...register('nature')}
                className="w-full px-4 py-3 bg-white border border-slate-300 rounded-lg text-sm text-slate-900 transition-all focus:ring-2 focus:ring-red-500/20 focus:border-red-500"
              >
                <option value="Biasa">Biasa</option>
                <option value="Segera">Segera</option>
                <option value="Penting">Penting</option>
                <option value="Rahasia">Rahasia</option>
              </select>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-semibold text-slate-700">{LABELS.note}</label>
              <select
                {...register('note')}
                className="w-full px-4 py-3 bg-white border border-slate-300 rounded-lg text-sm text-slate-900 transition-all focus:ring-2 focus:ring-red-500/20 focus:border-red-500"
              >
                <option value="Manual">Input Manual</option>
                <option value="Srikandi">Aplikasi Srikandi</option>
              </select>
            </div>

            <div className="space-y-2">
               <label className="text-sm font-semibold text-slate-700">{LABELS.securityClass}</label>
               <input
                 {...register('securityClass')}
                 className="w-full px-4 py-3 bg-white border border-slate-300 rounded-lg text-sm text-slate-900 placeholder:text-slate-400 transition-all focus:ring-2 focus:ring-red-500/20 focus:border-red-500"
                 placeholder={LABELS.placeholders.securityClass}
               />
            </div>

            <div className="space-y-2">
               <label className="text-sm font-semibold text-slate-700">{LABELS.classificationCode}</label>
               <input
                 {...register('classificationCode')}
                 className="w-full px-4 py-3 bg-white border border-slate-300 rounded-lg text-sm text-slate-900 placeholder:text-slate-400 transition-all focus:ring-2 focus:ring-red-500/20 focus:border-red-500"
                 placeholder={LABELS.placeholders.classificationCode}
               />
            </div>

          </div>

          <div className="mt-6 space-y-2">
            <label className="text-sm font-semibold text-slate-700">{LABELS.summary}</label>
            <textarea
              {...register('summary')}
              rows={4}
              className="w-full px-4 py-3 bg-white border border-slate-300 rounded-lg text-sm text-slate-900 placeholder:text-slate-400 transition-all focus:ring-2 focus:ring-red-500/20 focus:border-red-500 resize-y"
              placeholder={LABELS.placeholders.summary}
            />
             {errors.summary && <p className="text-xs text-red-500">{errors.summary.message}</p>}
          </div>
          </div>


        {/* Options Row */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Invitation Toggle */}
          <div
             onClick={() => setValue('isInvitation', !isInvitation)}
             className={`cursor-pointer border rounded-xl p-4 flex items-center gap-4 transition-all ${
               isInvitation
                 ? 'bg-blue-50 border-blue-200'
                 : 'bg-white border-slate-200 hover:border-slate-300'
             }`}
          >
             <div className={`p-2 rounded-lg ${isInvitation ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-500'}`}>
               <Calendar className="w-5 h-5" />
             </div>
             <div>
               <div className="flex items-center gap-2">
                 <span className={`font-semibold ${isInvitation ? 'text-blue-800' : 'text-slate-700'}`}>{LABELS.invitation.title}</span>
                 {isInvitation && <CheckCircle2 className="w-4 h-4 text-blue-600" />}
               </div>
               <p className="text-xs text-slate-500 mt-0.5">{LABELS.invitation.subtitle}</p>
             </div>
          </div>

          {/* Action Item Toggle */}
          <div
             onClick={() => setValue('isActionItem', !isActionItem)}
             className={`cursor-pointer border rounded-xl p-4 flex items-center gap-4 transition-all ${
               isActionItem
                 ? 'bg-red-50 border-red-200'
                 : 'bg-white border-slate-200 hover:border-slate-300'
             }`}
          >
             <div className={`p-2 rounded-lg ${isActionItem ? 'bg-red-600 text-white' : 'bg-slate-100 text-slate-500'}`}>
               <Clock className="w-5 h-5" />
             </div>
             <div>
               <div className="flex items-center gap-2">
                 <span className={`font-semibold ${isActionItem ? 'text-red-800' : 'text-slate-700'}`}>{LABELS.actionItem.title}</span>
                 {isActionItem && <CheckCircle2 className="w-4 h-4 text-red-600" />}
               </div>
               <p className="text-xs text-slate-500 mt-0.5">{LABELS.actionItem.subtitle}</p>
             </div>
          </div>
        </div>

        {/* Dynamic Details */}
        {isInvitation && (
          <div className="bg-white rounded-xl border border-blue-200 p-6 shadow-sm">
            <h4 className="font-bold text-slate-800 mb-4 flex items-center gap-2">
              <Calendar className="w-4 h-4 text-blue-600" />
              {LABELS.invitation.detailsTitle}
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700">{LABELS.invitation.date}</label>
                <input
                  type="date"
                  {...register('invitation.eventDate')}
                  className="w-full px-4 py-2.5 bg-white border border-slate-300 rounded-lg text-sm text-slate-900 placeholder:text-slate-500 transition-all focus:border-blue-500"
                />
                 {errors.invitation?.eventDate && <p className="text-xs text-red-500">{errors.invitation.eventDate.message}</p>}
              </div>
              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700">{LABELS.invitation.time}</label>
                <input
                  {...register('invitation.eventTime')}
                  placeholder={LABELS.invitation.timePlaceholder}
                  className="w-full px-4 py-2.5 bg-white border border-slate-300 rounded-lg text-sm text-slate-900 placeholder:text-slate-500 transition-all focus:border-blue-500"
                />
              </div>
              <div className="md:col-span-2 space-y-2">
                <label className="text-sm font-semibold text-slate-700">{LABELS.invitation.location}</label>
                <div className="relative">
                  <MapPin className="absolute left-3 top-3 w-4 h-4 text-slate-400" />
                  <input
                    {...register('invitation.location')}
                    className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-300 rounded-lg text-sm text-slate-900 placeholder:text-slate-500 transition-all focus:border-blue-500"
                    placeholder={LABELS.placeholders.location}
                  />
                  {errors.invitation?.location && <p className="text-xs text-red-500">{errors.invitation.location.message}</p>}
                </div>
              </div>
              <div className="md:col-span-2 space-y-2">
                <label className="text-sm font-semibold text-slate-700">{LABELS.invitation.notes}</label>
                <textarea
                  {...register('invitation.notes')}
                  rows={2}
                  className="w-full px-4 py-2.5 bg-white border border-slate-300 rounded-lg text-sm text-slate-900 placeholder:text-slate-500 transition-all focus:border-blue-500 resize-none"
                  placeholder={LABELS.placeholders.notes}
                />
              </div>
            </div>
          </div>
        )}

        {isActionItem && (
          <div className="bg-white rounded-xl border border-red-200 p-6 shadow-sm">
             <h4 className="font-bold text-slate-800 mb-4 flex items-center gap-2">
              <Clock className="w-4 h-4 text-red-600" />
              {LABELS.actionItem.detailsTitle}
            </h4>
            <div className="space-y-2">
              <label className="text-sm font-semibold text-slate-700">{LABELS.actionItem.dueDate}</label>
              <input
                type="date"
                {...register('actionItem.dueDate')}
                className="w-full px-4 py-2.5 bg-white border border-slate-300 rounded-lg text-sm text-slate-900 placeholder:text-slate-500 transition-all focus:border-red-500"
              />
               {errors.actionItem?.dueDate && <p className="text-xs text-red-500">{errors.actionItem.dueDate.message}</p>}
            </div>
          </div>
        )}

        {/* Attachments */}
        <div className="bg-white rounded-xl border border-red-200 shadow-sm p-6">
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2 mb-4">
            <Save className="w-4 h-4 text-red-600" />
            {LABELS.attachments}
          </h3>

          {/* Existing Attachments Preview */}
          {initialData.attachments && initialData.attachments.length > 0 && (
            <div className="mb-6 bg-slate-50 border border-slate-200 rounded-lg p-4">
              <div className="flex items-center gap-2 text-sm text-slate-700 font-medium mb-3">
                <FileText className="w-4 h-4 text-slate-500" />
                Lampiran saat ini:
              </div>
              <div className="space-y-2">
                {initialData.attachments.map((att) => (
                  <div key={att.id} className="flex items-center justify-between bg-white p-3 rounded border border-slate-200">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 bg-red-50 rounded flex items-center justify-center text-red-600 font-bold text-xs uppercase">
                        {att.mimeType.includes('pdf') ? 'PDF' : att.mimeType.split('/')[1]?.substring(0, 3)}
                      </div>
                      <span className="text-sm text-slate-700 font-medium">{att.originalName}</span>
                    </div>
                    <a
                      href="#"
                      onClick={(e) => {
                        e.preventDefault();
                        if (att.mimeType.includes('pdf')) {
                          setPreviewAttachmentId(att.id);
                        } else {
                          window.open(letterService.getAttachmentDownloadUrl(initialData.id, att.id), '_blank');
                        }
                      }}
                      className="text-xs text-blue-600 hover:text-blue-800 hover:underline cursor-pointer"
                    >
                      {att.mimeType.includes('pdf') ? 'Preview' : 'Lihat'}
                    </a>
                  </div>
                ))}
              </div>
              <div className="mt-3 flex items-start gap-2 text-xs text-amber-600 bg-amber-50 p-2 rounded border border-amber-100">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <p>Mengunggah file baru di bawah ini akan <strong>menggapus seluruh lampiran lama</strong> dan menggantinya dengan file yang baru.</p>
              </div>
            </div>
          )}

          <FileUpload onFilesChange={setFiles} />
        </div>

        {/* Submit Button */}
        <div className="pt-2">
          <button
            type="submit"
            disabled={isLoading}
            className="w-full bg-red-600 hover:bg-red-700 text-white font-bold py-3.5 px-8 rounded-xl shadow-lg hover:shadow-xl transition-all disabled:opacity-70 disabled:cursor-not-allowed flex items-center justify-center gap-2 transform active:scale-[0.99]"
          >
            {isLoading ? (
              'Memperbarui...'
            ) : (
              <>
                {LABELS.buttons.update}
                <ArrowRight className="w-5 h-5" />
              </>
            )}
          </button>
        </div>

        {submitError && (
          <div className="bg-red-50 border border-red-200 p-4 rounded-xl flex items-center gap-3 text-red-700">
            <AlertCircle className="w-5 h-5 shrink-0" />
            <p className="text-sm font-medium">{submitError}</p>
          </div>
        )}
      </form>

      {/* Preview Modal */}
      {previewAttachmentId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl w-full max-w-6xl max-h-[90vh] overflow-hidden shadow-2xl flex flex-col animate-in zoom-in-95 duration-200">
            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-white z-10">
              <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                <FileText className="w-5 h-5 text-blue-600" />
                Preview Dokumen
              </h3>
              <button 
                onClick={() => setPreviewAttachmentId(null)}
                className="p-2 rounded-full hover:bg-slate-100 text-slate-500 hover:text-red-500 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            
            {/* Modal Content - PDF Viewer */}
            <div className="flex-1 overflow-auto bg-slate-100 p-6">
              <PDFViewer
                pdfFiles={initialData.attachments?.filter(a => a.id === previewAttachmentId) || []}
                letterId={initialData.id}
                getDownloadUrl={(lid, aid) => letterService.getAttachmentDownloadUrl(lid, aid)}
                onDownload={(aid) => window.open(letterService.getAttachmentDownloadUrl(initialData.id, aid), '_blank')}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
