'use client';

import { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { letterService } from '@/lib/letterService';
import DashboardLayout from '@/components/DashboardLayout';
import ConfirmDialog from '@/components/ConfirmDialog';
import { 
  ArrowLeft, 
  Clock, 
  Download, 
  User, 
  Building2,
  CheckCircle,
  AlertTriangle,
  Edit,
  Trash2,
  Inbox,
  Send
} from 'lucide-react';
import { format } from 'date-fns';
import { id } from 'date-fns/locale';
import { useLetter } from '@/lib/swr-hooks';

// Dynamic import to avoid SSR issues with PDF.js
const PDFViewer = dynamic(() => import('@/components/PDFViewer'), {
  ssr: false,
  loading: () => (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-8">
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <div className="w-12 h-12 border-3 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-sm text-slate-600">Memuat PDF viewer...</p>
        </div>
      </div>
    </div>
  ),
});

export default function LetterDetailPage() {
  const params = useParams();
  const router = useRouter();
  const letterId = Number(params.id);
  
  const { letter, isLoading, isError, mutate } = useLetter(letterId);
  
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [completing, setCompleting] = useState(false);

  // Removed useEffect and fetchLetter - handled by SWR

  const handleDownload = (attachmentId: number) => {
    if (letter) {
      window.open(letterService.getAttachmentDownloadUrl(letter.id, attachmentId), '_blank');
    }
  };

  const handleCompleteAction = async () => {
    if (!letter) return;
    setCompleting(true);
    try {
        await letterService.completeActionItem(letter.id);
        // Refresh letter data
        mutate();
    } catch (err) {
        alert('Gagal menandai tindakan selesai');
    } finally {
        setCompleting(false);
    }
  };

  const handleDelete = async () => {
    if (!letter) return;
    
    setDeleting(true);
    try {
      await letterService.deleteLetter(letter.id);
      // Redirect to list after successful delete
      router.push('/letters');
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Gagal menghapus surat');
      setDeleteDialogOpen(false);
    } finally {
      setDeleting(false);
    }
  };

  if (isLoading) {
    return (
      <DashboardLayout>
        <div className="min-h-screen flex items-center justify-center bg-slate-50">
          <div className="text-center space-y-4">
            <div className="w-12 h-12 border-3 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto"></div>
            <p className="text-sm font-medium text-slate-600">Memuat dokumen...</p>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  if (isError || !letter) {
    return (
      <DashboardLayout>
        <div className="min-h-screen flex items-center justify-center bg-slate-50 p-6">
          <div className="max-w-md w-full bg-white rounded-2xl shadow-sm border border-slate-200 p-8 text-center">
            <div className="w-14 h-14 bg-red-50 rounded-full flex items-center justify-center mx-auto mb-4">
              <AlertTriangle className="w-7 h-7 text-red-600" />
            </div>
            <h3 className="text-lg font-semibold text-slate-900 mb-2">Dokumen Tidak Ditemukan</h3>
            <p className="text-sm text-slate-600 mb-6">{isError ? 'Gagal memuat surat' : 'Surat yang Anda cari tidak tersedia'}</p>
            <Link
              href="/letters"
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-sm font-medium rounded-lg transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              Kembali
            </Link>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const pdfFiles = letter.attachments?.filter((att: any) => att.mimeType === 'application/pdf') || [];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const otherFiles = letter.attachments?.filter((att: any) => att.mimeType !== 'application/pdf') || [];



  return (
    <DashboardLayout>
      <style jsx global>{`
        @import url('https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700;800&display=swap');
        
        .letter-page {
          font-family: 'Manrope', -apple-system, BlinkMacSystemFont, sans-serif;
        }
      `}</style>

      <div className="letter-page min-h-screen bg-slate-50/50">
        {/* Top navigation - Compact */}
        <div className="bg-white border-b border-slate-200 sticky top-0 z-50 px-6 py-3 flex items-center justify-between shadow-sm">
           <div className="flex items-center gap-4">
             <Link 
               href={letter.type === 'masuk' ? '/letters/incoming' : '/letters/outgoing'}
               className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900 transition-colors bg-slate-100/50 hover:bg-slate-100 px-3 py-1.5 rounded-lg"
             >
               <ArrowLeft className="w-4 h-4" />
               Kembali
             </Link>
             <div className="h-5 w-px bg-slate-200"></div>
             <span className="text-sm font-bold text-slate-800">{letter.letterNumber}</span>
           </div>

           <div className="flex items-center gap-2">
             <Link
               href={`/letters/${letter.id}/edit`}
               className="inline-flex items-center gap-2 px-3 py-1.5 text-sm font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors border border-blue-200/50"
             >
               <Edit className="w-3.5 h-3.5" />
               Edit
             </Link>
             <button 
               onClick={() => setDeleteDialogOpen(true)}
               className="inline-flex items-center gap-2 px-3 py-1.5 text-sm font-medium text-red-700 bg-red-50 hover:bg-red-100 rounded-lg transition-colors border border-red-200/50"
             >
               <Trash2 className="w-3.5 h-3.5" />
               Hapus
             </button>
           </div>
        </div>

        {/* Dense Content Grid */}
        <div className="max-w-[1920px] mx-auto p-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            
            {/* LEFT SIDEBAR: Metadata & Context (Compact) */}
            <div className="lg:col-span-4 space-y-4">
              
              {/* Core Info Card */}
              <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden group">
                {/* Header Strip */}
                <div className="px-5 py-4 border-b border-slate-100 bg-gradient-to-r from-slate-50 to-white">
                  <div className="flex flex-wrap gap-2 mb-3">
                     <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-bold uppercase tracking-wider rounded-md ${
                        letter.type === 'masuk' 
                          ? 'bg-emerald-100/50 text-emerald-700 border border-emerald-200' 
                          : 'bg-blue-100/50 text-blue-700 border border-blue-200'
                      }`}>
                        {letter.type === 'masuk' ? <Inbox className="w-3 h-3" /> : <Send className="w-3 h-3" />}
                        {letter.type === 'masuk' ? 'Surat Masuk' : 'Surat Keluar'}
                      </span>
                      <span className={`inline-flex items-center px-2.5 py-1 text-xs font-bold uppercase tracking-wider rounded-md ${
                        letter.nature === 'Penting' || letter.nature === 'Segera'
                          ? 'bg-amber-100/50 text-amber-700 border border-amber-200' 
                          : 'bg-slate-100/50 text-slate-600 border border-slate-200'
                      }`}>
                        {letter.nature}
                      </span>
                  </div>
                  <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">Nomor Surat</p>
                  <h1 className="text-xl font-bold text-slate-900 font-mono mt-1 select-all">{letter.letterNumber}</h1>
                </div>

                <div className="p-5 space-y-5">
                   {/* Primary Metadata */}
                   <div className="grid grid-cols-2 gap-x-4 gap-y-4">
                      <DetailField label="Tanggal Surat" value={format(new Date(letter.letterDate), 'dd MMM yyyy', { locale: id })} />
                      <DetailField 
                        label={letter.type === 'masuk' ? 'Diterima' : 'Dibuat'} 
                        value={format(new Date(letter.type === 'masuk' ? letter.dateReceived! : letter.dateCreated!), 'dd MMM yyyy', { locale: id })} 
                      />
                   </div>
                   
                   <div className="pt-4 border-t border-slate-100 space-y-4">
                      <div className="grid grid-cols-1 gap-4">
                        <InfoItem 
                          icon={<Building2 className="w-4 h-4" />}
                          label={letter.type === 'masuk' ? 'Dari' : 'Kepada'}
                          value={letter.type === 'masuk' ? letter.from : letter.to}
                        />
                        <InfoItem 
                          icon={<User className="w-4 h-4" />}
                          label={letter.type === 'masuk' ? 'Kepada' : 'Dari'}
                          value={letter.type === 'masuk' ? letter.to : letter.from}
                        />
                      </div>
                   </div>

                   {/* Secondary Details */}
                   <div className="pt-4 border-t border-slate-100 grid grid-cols-2 gap-4">
                      <DetailField label="Pengolah" value={letter.handler} />
                      <DetailField label="Keterangan" value={letter.note || 'Manual'} />
                      
                      {letter.type === 'keluar' && (
                        <>
                           <DetailField label="Klasifikasi Keamanan" value={letter.securityClass || '-'} />
                           <DetailField label="Kode Klasifikasi" value={letter.classificationCode || '-'} />
                        </>
                      )}
                   </div>
                </div>
              </div>

              {/* Special Flags (Invitation / Action) */}
              {(letter.invitation || letter.actionItem) && (
                <div className="grid grid-cols-1 gap-3">
                  {letter.invitation && (
                    <div className="bg-amber-50 rounded-xl border border-amber-200 p-4">
                        <div className="flex items-center gap-2 mb-2">
                           <CheckCircle className="w-4 h-4 text-amber-600" />
                           <h3 className="text-sm font-bold text-amber-900">Undangan Acara</h3>
                        </div>
                        <div className="text-sm text-amber-800 space-y-1 ml-6">
                            <p><span className="font-semibold">{format(new Date(letter.invitation.eventDate), 'EEEE, dd MMM yyyy', { locale: id })}</span></p>
                            <p>{letter.invitation.eventTime && `Pukul ${letter.invitation.eventTime} • `}{letter.invitation.location}</p>
                            {letter.invitation.notes && <p className="text-xs italic mt-1 opacity-80">&quot;{letter.invitation.notes}&quot;</p>}
                        </div>
                    </div>
                  )}

                  {letter.actionItem && (
                    <div className={`rounded-xl border p-4 ${letter.actionItem.isCompleted ? 'bg-emerald-50 border-emerald-200' : 'bg-red-50 border-red-200'}`}>
                        <div className="flex items-center gap-2 mb-2">
                           {letter.actionItem.isCompleted ? (
                               <CheckCircle className="w-4 h-4 text-emerald-600" />
                           ) : (
                               <Clock className="w-4 h-4 text-red-600" />
                           )}
                           <h3 className={`text-sm font-bold ${letter.actionItem.isCompleted ? 'text-emerald-900' : 'text-red-900'}`}>
                               {letter.actionItem.isCompleted ? 'Tindakan Selesai' : 'Tenggat Waktu'}
                           </h3>
                        </div>
                        <div className="ml-6 space-y-2">
                           <div>
                               <p className={`text-lg font-bold ${letter.actionItem.isCompleted ? 'text-emerald-700' : 'text-red-700'}`}>
                                   {format(new Date(letter.actionItem.dueDate), 'dd MMM yyyy', { locale: id })}
                               </p>
                               {!letter.actionItem.isCompleted && (
                                   <p className="text-xs text-red-600 mt-1">Selesaikan sebelum batas waktu</p>
                               )}
                           </div>
                           
                           {!letter.actionItem.isCompleted && (
                               <button 
                                   onClick={handleCompleteAction}
                                   disabled={completing}
                                   className="inline-flex items-center gap-2 px-3 py-1.5 bg-white border border-red-200 shadow-sm rounded-lg text-xs font-bold text-red-700 hover:bg-red-50 transition-colors disabled:opacity-50"
                               >
                                   {completing ? (
                                       <span className="w-3 h-3 border-2 border-red-600 border-t-transparent rounded-full animate-spin" />
                                   ) : (
                                       <CheckCircle className="w-3.5 h-3.5" />
                                   )}
                                   Tandai Selesai
                               </button>
                           )}
                        </div>
                    </div>
                  )}
                </div>
              )}

              {/* Disposition (Incoming Only) */}
              {letter.type === 'masuk' && letter.disposition && (
                 <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
                    <p className="text-xs font-bold text-slate-400 uppercase tracking-wide mb-2">Disposisi</p>
                    <div className="bg-slate-50 p-3 rounded-lg border border-slate-100">
                      <p className="text-sm text-slate-700">{letter.disposition}</p>
                    </div>
                 </div>
              )}

              {/* Attachments List (Non-PDF) */}
              {otherFiles.length > 0 && (
                <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm">
                   <div className="px-5 py-3 bg-slate-50 border-b border-slate-100 flex justify-between items-center">
                      <h3 className="text-sm font-bold text-slate-700">Lampiran Lain</h3>
                      <span className="text-xs bg-slate-200 px-2 py-0.5 rounded-full text-slate-600">{otherFiles.length}</span>
                   </div>
                   <div className="divide-y divide-slate-100">
                      {otherFiles.map((file) => (
                        <div key={file.id} className="p-3 flex items-center justify-between hover:bg-slate-50 transition-colors group">
                           <div className="flex items-center gap-3 overflow-hidden">
                              <div className="w-8 h-8 rounded bg-indigo-100 text-indigo-600 flex items-center justify-center text-[10px] font-bold shrink-0">
                                {file.mimeType.split('/')[1]?.substring(0, 3).toUpperCase()}
                              </div>
                              <div className="min-w-0">
                                <p className="text-sm font-medium text-slate-700 truncate">{file.originalName}</p>
                                <p className="text-[10px] text-slate-500">{(file.size / 1024).toFixed(1)} KB</p>
                              </div>
                           </div>
                           <button onClick={() => handleDownload(file.id)} className="text-slate-400 hover:text-indigo-600 p-1.5 opacity-0 group-hover:opacity-100 transition-all">
                              <Download className="w-4 h-4" />
                           </button>
                        </div>
                      ))}
                   </div>
                </div>
              )}

            </div>

            {/* RIGHT MAIN CONTENT: Summary & Viewer */}
            <div className="lg:col-span-8 space-y-4">
              
              {/* Summary Card */}
              <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
                 <h2 className="text-sm font-bold text-slate-400 uppercase tracking-wide mb-2">Perihal / Ringkasan Isi</h2>
                 <p className="text-lg text-slate-800 leading-relaxed font-medium">
                   {letter.summary}
                 </p>
              </div>

              {/* PDF Viewer */}
              {pdfFiles.length > 0 ? (
                <div className="rounded-xl border border-slate-200 shadow-sm overflow-hidden bg-slate-100 min-h-[600px]">
                   <PDFViewer
                      pdfFiles={pdfFiles}
                      letterId={letter.id}
                      getDownloadUrl={(letterId, attachmentId) => 
                        letterService.getAttachmentDownloadUrl(letterId, attachmentId)
                      }
                      onDownload={handleDownload}
                    />
                </div>
              ) : (
                <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-12 text-center">
                   <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4">
                      <Download className="w-8 h-8 text-slate-400" />
                   </div>
                   <h3 className="text-slate-900 font-medium">Tidak ada pratinjau dokumen</h3>
                   <p className="text-slate-500 text-sm mt-1">Dokumen fisik belum diunggah atau format tidak didukung.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={deleteDialogOpen}
        title="Hapus Surat"
        message={`Apa Anda yakin ingin menghapus surat "${letter.letterNumber}"?`}
        confirmLabel="Hapus"
        cancelLabel="Batal"
        variant="danger"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteDialogOpen(false)}
      />
    </DashboardLayout>
  );
}

// Compact Helpers
function InfoItem({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-start gap-3">
      <div className="mt-0.5 text-slate-400 shrink-0">{icon}</div>
      <div>
        <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">{label}</p>
        <p className="text-sm font-semibold text-slate-900 leading-tight mt-0.5">{value}</p>
      </div>
    </div>
  );
}

function DetailField({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs text-slate-500 mb-0.5">{label}</p>
      <p className="text-sm font-semibold text-slate-900">{value}</p>
    </div>
  );
}
