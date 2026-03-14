import Link from 'next/link';
import { 
  Trash2, ArrowDownLeft, Eye, Pencil,
  ChevronLeft, ChevronRight,
  Calendar, Clock, CheckCircle,
  Hash, Shield
} from 'lucide-react';
import { Letter } from '@/lib/letterService';

interface LetterListProps {
  letters: Letter[];
  isLoading: boolean;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  isError: any;
  pagination: {
    page: number;
    totalPages: number;
  };
  onPageChange: (page: number) => void;
  onDelete: (id: number) => void;
  canEdit: boolean;
}

export default function LetterList({
  letters,
  isLoading,
  isError,
  pagination,
  onPageChange,
  onDelete,
  canEdit
}: LetterListProps) {
  const getNatureColor = (nature: string) => {
    switch (nature) {
      case 'Penting': return 'bg-rose-50 text-rose-700 border-rose-200';
      case 'Segera': return 'bg-amber-50 text-amber-700 border-amber-200';
      case 'Rahasia': return 'bg-purple-50 text-purple-700 border-purple-200';
      default: return 'bg-slate-100 text-slate-700 border-slate-200';
    }
  };

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
      {isLoading ? (
         <div className="flex flex-col items-center justify-center py-20 space-y-4">
           <div className="w-10 h-10 border-4 border-blue-100 border-t-blue-600 rounded-full animate-spin" />
           <p className="text-slate-500 text-sm font-medium animate-pulse">Sedang memuat data...</p>
         </div>
      ) : isError ? (
        <div className="p-12 text-center">
          <div className="w-16 h-16 bg-red-50 rounded-full flex items-center justify-center mx-auto mb-4">
            <Trash2 className="w-8 h-8 text-red-500" />
          </div>
          <h3 className="text-lg font-bold text-slate-800 mb-1">Terjadi Kesalahan</h3>
          <p className="text-slate-500 text-sm mb-4">Gagal memuat data surat</p>
          <button 
            onClick={() => window.location.reload()} 
            className="px-4 py-2 bg-white border border-gray-300 rounded-lg text-sm font-semibold hover:bg-gray-50 transition-colors"
          >
            Refresh Halaman
          </button>
        </div>
      ) : letters.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mb-4">
            <ArrowDownLeft className="w-10 h-10 text-slate-300" />
          </div>
          <h3 className="text-lg font-bold text-slate-800">Belum ada surat masuk</h3>
          <p className="text-slate-500 text-sm max-w-xs mx-auto mt-2">
            Surat yang Anda input akan muncul di sini. Mulai dengan menambahkan surat baru.
          </p>
        </div>
      ) : (
        <div>
          <table className="w-full text-left border-collapse">
            <thead className="bg-slate-50 border-b border-gray-200">
              <tr>
                <th className="px-6 py-4 font-bold text-xs text-slate-500 uppercase tracking-wider w-[15%]">Tanggal</th>
                <th className="px-6 py-4 font-bold text-xs text-slate-500 uppercase tracking-wider w-[40%]">Perihal & Nomor Surat</th>
                <th className="px-6 py-4 font-bold text-xs text-slate-500 uppercase tracking-wider w-[25%]">Korespondensi</th>
                <th className="px-6 py-4 font-bold text-xs text-slate-500 uppercase tracking-wider text-right w-[20%]">Status & Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {letters.map((letter) => {
                const isIncoming = letter.type === 'masuk';
                
                return (
                  <tr key={letter.id} className="group hover:bg-slate-50 transition-colors duration-200">
                    
                    {/* Column 1: Date */}
                    <td className="px-6 py-4 align-top">
                       <div className="flex flex-col">
                          <span className="text-sm font-bold text-slate-700">
                            {new Date(letter.letterDate).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}
                          </span>
                          <span className="text-xs text-slate-400 mt-1">
                            {isIncoming ? 'Terima: ' : 'Buat: '}
                            {isIncoming 
                              ? (letter.dateReceived ? new Date(letter.dateReceived).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' }) : '-')
                              : (letter.createdAt ? new Date(letter.createdAt).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' }) : '-')
                            }
                          </span>
                       </div>
                    </td>

                    {/* Column 2: Subject & Number */}
                    <td className="px-6 py-4 align-top">
                      <div className="space-y-1.5">
                         <div className="flex flex-wrap items-center gap-2">
                            <span className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-mono font-medium bg-slate-100 text-slate-600 border border-slate-200 border-l-4 ${isIncoming ? 'border-l-blue-500' : 'border-l-red-500'}`}>
                              {letter.letterNumber}
                            </span>
                            {!isIncoming && letter.classificationCode && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono font-medium bg-slate-50 text-slate-500 border border-slate-200">
                                <Hash className="w-3 h-3" />
                                {letter.classificationCode}
                              </span>
                            )}
                         </div>
                         <h3 className={`text-base font-bold text-slate-800 leading-snug ${isIncoming ? 'group-hover:text-blue-600' : 'group-hover:text-red-600'} transition-colors line-clamp-2`}>
                           {letter.summary}
                         </h3>
                         
                         <div className="flex flex-wrap gap-2 pt-1">
                            {letter.invitation && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 text-[10px] font-bold border border-indigo-100">
                                <Calendar className="w-3 h-3" /> {isIncoming ? 'Undangan Masuk' : 'Agenda'}
                              </span>
                            )}
                            {letter.actionItem && (
                              <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold border ${letter.actionItem.isCompleted ? 'bg-green-50 text-green-700 border-green-100' : 'bg-rose-50 text-rose-700 border-rose-100'}`}>
                                {letter.actionItem.isCompleted ? <CheckCircle className="w-3 h-3" /> : <Clock className="w-3 h-3" />}
                                {letter.actionItem.isCompleted ? 'Tindak Lanjut Selesai' : 'Tindak Lanjut'}
                              </span>
                            )}
                         </div>
                      </div>
                    </td>

                    {/* Column 3: Correspondence */}
                    <td className="px-6 py-4 align-top">
                       <div className="relative pl-4 border-l-2 border-slate-200 space-y-3">
                          <div className="relative">
                             {/* Dot indicator */}
                             <div className="absolute -left-5.25 top-1.5 w-2 h-2 rounded-full bg-slate-300 ring-2 ring-white"></div>
                             <p className="text-[10px] uppercase tracking-wide text-slate-400 font-bold leading-none mb-1">Dari</p>
                             <p className="text-sm font-semibold text-slate-700 leading-tight">
                               {letter.from}
                             </p>
                          </div>
                          <div className="relative">
                             <div className={`absolute -left-5.25 top-1.5 w-2 h-2 rounded-full ring-2 ring-white ${isIncoming ? 'bg-blue-300' : 'bg-red-300'}`}></div>
                             <p className="text-[10px] uppercase tracking-wide text-slate-400 font-bold leading-none mb-1">Kepada</p>
                             <p className="text-sm font-medium text-slate-600 leading-tight">
                               {letter.to}
                             </p>
                          </div>
                       </div>
                    </td>

                    {/* Column 4: Sifat & Actions */}
                    <td className="px-6 py-4 align-top text-right">
                      <div className="flex flex-col items-end gap-3">
                         {!isIncoming && letter.securityClass && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wide border bg-slate-100 text-slate-600 border-slate-200">
                               <Shield className="w-3 h-3" />
                               {letter.securityClass}
                            </span>
                         )}
                         <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wide border ${getNatureColor(letter.nature)}`}>
                            {letter.nature}
                         </span>

                         <div className="flex items-center justify-end gap-1">
                            <Link
                              href={`/letters/${letter.id}`} 
                              className={`p-2 text-slate-400 ${isIncoming ? 'hover:text-blue-600 hover:bg-blue-50' : 'hover:text-red-600 hover:bg-red-50'} rounded-lg transition-colors`}
                              title="Lihat Detail"
                            >
                              <Eye className="w-4 h-4" />
                            </Link>
                            {canEdit && (
                              <>
                                <Link
                                  href={`/letters/${letter.id}/edit`}
                                  className="p-2 text-slate-400 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-colors"
                                  title="Edit Surat"
                                >
                                  <Pencil className="w-4 h-4" />
                                </Link>
                                <button
                                  onClick={() => onDelete(letter.id)}
                                  className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                                  title="Hapus Surat"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </>
                            )}
                         </div>
                      </div>
                    </td>

                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      
      {/* Pagination */}
      {!isLoading && letters.length > 0 && pagination && (
        <div className="px-6 py-4 border-t border-gray-200 flex items-center justify-between bg-slate-50/50">
          <span className="text-xs text-slate-500 font-medium">
            Halaman <span className="font-bold text-slate-900">{pagination.page}</span> dari {pagination.totalPages || 1}
          </span>
          <div className="flex gap-2">
            <button
              disabled={pagination.page === 1}
              onClick={() => onPageChange(pagination.page - 1)}
              className="p-2 rounded-lg border border-gray-200 bg-white hover:bg-gray-50 hover:border-gray-300 disabled:opacity-50 disabled:cursor-not-allowed text-slate-600 transition-all shadow-sm"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              disabled={pagination.page === (pagination.totalPages || 1)}
              onClick={() => onPageChange(pagination.page + 1)}
              className="p-2 rounded-lg border border-gray-200 bg-white hover:bg-gray-50 hover:border-gray-300 disabled:opacity-50 disabled:cursor-not-allowed text-slate-600 transition-all shadow-sm"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
