'use client';

import { useState } from 'react';
import Link from 'next/link';
import { letterService, LetterQueryParams } from '@/lib/letterService';
import DashboardLayout from '@/components/DashboardLayout';
import { 
  Plus, Search, Calendar, ArrowDownLeft, 
  Filter, X
} from 'lucide-react';
import { useAuth } from '@/components/AuthProvider';
import { useLetters } from '@/lib/swr-hooks';
import LetterList from '@/components/letters/LetterList';

export default function IncomingLettersPage() {
  const { isStaf, canEditLetters } = useAuth();
  const [selectedMonth, setSelectedMonth] = useState<string>('');
  
  const [params, setParams] = useState<LetterQueryParams>({
    page: 1,
    limit: 10,
    search: '',
    type: 'masuk',
    nature: '',
  });

  const { letters, pagination, isLoading, isError, mutate } = useLetters(params);

  // Removed manual fetchLetters and useEffect - handled by SWR

  const handleDelete = async (id: number) => {
    if (!confirm('Apakah Anda yakin ingin menghapus surat masuk ini?')) return;
    try {
      await letterService.deleteLetter(id);
      mutate(); // Re-fetch data
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Gagal menghapus surat');
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setParams(prev => ({ ...prev, page: 1 }));
  };

  const handleMonthChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setSelectedMonth(value);
    
    if (value) {
      const [year, month] = value.split('-');
      const startDate = new Date(parseInt(year), parseInt(month) - 1, 1);
      const endDate = new Date(parseInt(year), parseInt(month), 0);
      
      setParams(prev => ({
        ...prev,
        page: 1,
        dateFrom: startDate.toISOString(),
        dateTo: endDate.toISOString()
      }));
    } else {
      setParams(prev => {
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        const { dateFrom: _, dateTo: __, ...rest } = prev;
        return { ...rest, page: 1 };
      });
    }
  };





  return (
    <DashboardLayout>
      <div className="space-y-8 font-sans pb-12">
        {/* Modern Header with Gradient Accent */}
        <div className="relative overflow-hidden rounded-2xl bg-linear-to-br from-blue-600 to-blue-800 text-white shadow-lg p-8">
           <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div className="space-y-1">
                 <div className="flex items-center gap-3 mb-2">
                    <div className="p-2 bg-white/20 backdrop-blur-sm rounded-lg">
                      <ArrowDownLeft className="w-6 h-6 text-white" />
                    </div>
                    <span className="px-3 py-1 bg-blue-500/30 backdrop-blur-md rounded-full text-xs font-semibold border border-blue-400/30">
                      Arsip Digital
                    </span>
                 </div>
                 <h1 className="text-3xl font-bold tracking-tight text-white">Surat Masuk</h1>

              </div>

              {!isStaf && (
                <Link
                  href="/letters/incoming/create"
                  className="group flex items-center gap-3 px-6 py-3.5 bg-white text-blue-700 text-sm font-bold rounded-xl shadow-lg hover:shadow-xl hover:bg-blue-50 transition-all transform hover:-translate-y-0.5 active:translate-y-0"
                >
                  <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center group-hover:scale-110 transition-transform">
                    <Plus className="w-4 h-4 text-blue-600" />
                  </div>
                  <span>Input Surat Baru</span>
                </Link>
              )}
           </div>
           
           {/* Decorative circles */}
           <div className="absolute top-0 right-0 -translate-y-1/2 translate-x-1/4 w-64 h-64 bg-white/5 rounded-full blur-3xl pointer-events-none" />
           <div className="absolute bottom-0 left-0 translate-y-1/2 -translate-x-1/4 w-64 h-64 bg-blue-400/20 rounded-full blur-3xl pointer-events-none" />
        </div>

        {/* Action Toolbar */}
        <div className="flex flex-col xl:flex-row gap-4 items-start xl:items-center bg-white p-2 rounded-xl border border-gray-200 shadow-sm sticky top-4 z-20">
          <form onSubmit={handleSearch} className="flex-1 w-full relative group min-w-75">
            <Search className="absolute left-4 top-3.5 w-5 h-5 text-slate-400 group-focus-within:text-blue-500 transition-colors" />
            <input
              type="text"
              placeholder="Cari berdasarkan nomor surat, perihal, atau pengirim..."
              value={params.search}
              onChange={(e) => setParams(prev => ({ ...prev, search: e.target.value }))}
              className="w-full pl-12 pr-4 py-3 bg-transparent rounded-lg text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:bg-slate-50 transition-all font-medium"
            />
          </form>
          
          <div className="h-8 w-px bg-gray-200 hidden xl:block" />
          
          <div className="flex flex-wrap items-center gap-3 w-full xl:w-auto px-2">
             <div className="flex items-center gap-2 bg-slate-50 rounded-lg p-1 border border-slate-200 flex-1 xl:flex-none">
                <div className="pl-2 pr-1 text-slate-400">
                  <Filter className="w-4 h-4" />
                </div>
                <select 
                  value={params.nature || ''}
                  onChange={(e) => setParams(prev => ({ ...prev, page: 1, nature: e.target.value }))}
                  className="bg-transparent text-sm font-medium text-slate-700 py-2 pr-8 focus:outline-none cursor-pointer"
                >
                  <option value="">Semua Sifat</option>
                  <option value="Biasa">Biasa</option>
                  <option value="Penting">Penting</option>
                  <option value="Segera">Segera</option>
                  <option value="Rahasia">Rahasia</option>
                </select>
             </div>

             <div className="flex items-center gap-2 bg-slate-50 rounded-lg p-1 border border-slate-200 flex-1 xl:flex-none">
                <div className="pl-2 pr-1 text-slate-400">
                  <Calendar className="w-4 h-4" />
                </div>
                <input 
                  type="month"
                  value={selectedMonth}
                  onChange={handleMonthChange}
                  className="bg-transparent text-sm font-medium text-slate-700 py-2 focus:outline-none cursor-pointer"
                />
                 {selectedMonth && (
                    <button 
                      onClick={() => {
                        setSelectedMonth('');
                        setParams(prev => {
                          // eslint-disable-next-line @typescript-eslint/no-unused-vars
                          const { dateFrom: _, dateTo: __, ...rest } = prev;
                          return { ...rest, page: 1 };
                        });
                      }}
                      className="p-1 hover:bg-slate-200 rounded-full text-slate-400 hover:text-slate-600 transition-colors"
                    >
                      <X className="w-3 h-3" />
                    </button>
                 )}
             </div>

             <div className="hidden md:flex flex-col items-end gap-0.5 px-2 text-xs text-slate-500 font-medium border-l border-gray-200 pl-4">
               <span className="text-slate-400 text-[10px] uppercase tracking-wider font-bold">Data Tampil</span>
               <span className="text-slate-800 font-bold text-sm">{letters.length}</span>
            </div>
          </div>
        </div>

        {/* Data List View */}
        <LetterList
          letters={letters}
          isLoading={isLoading}
          isError={isError}
          pagination={{
            page: params.page || 1,
            totalPages: pagination?.totalPages || 1
          }}
          onPageChange={(page) => setParams(prev => ({ ...prev, page }))}
          onDelete={handleDelete}
          canEdit={canEditLetters}
        />
      </div>  
    </DashboardLayout>
  );
}
