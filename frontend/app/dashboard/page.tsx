'use client';

import { useAuth } from '@/components/AuthProvider';
import DashboardLayout from '@/components/DashboardLayout';
import Link from 'next/link';
import { Mail, ArrowUpRight, ArrowDownLeft, Clock, Calendar } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useDashboardStats } from '@/lib/swr-hooks';

export default function DashboardPage() {
  const { user, isLoading: isAuthLoading } = useAuth();
  const [currentTime, setCurrentTime] = useState(new Date());
  
  const { stats, isLoading: isLoadingStats } = useDashboardStats();

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  if (isAuthLoading || (isLoadingStats && !stats)) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-slate-800"></div>
      </div>
    );
  }

  // Format date and time
  const formattedTime = currentTime.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
  const formattedDate = currentTime.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

  return (
    <DashboardLayout>
      <div className="space-y-8 font-sans max-w-[1600px] mx-auto">
        {/* Header Section with Time */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-200 pb-6">
          <div>
            <h1 className="text-3xl font-bold text-slate-800 tracking-tight">
              Dashboard
            </h1>
            <p className="text-slate-500 mt-1 text-sm">
              Selamat Datang, 
              <span className="font-semibold text-slate-700 ml-1">{user?.name}</span>
            </p>
          </div>
          <div className="text-right">
            <div className="text-4xl font-light text-slate-800 tabular-nums tracking-tighter">
              {formattedTime}
            </div>
            <div className="text-sm font-medium text-slate-500 uppercase tracking-wide mt-1">
              {formattedDate}
            </div>
          </div>
        </div>

        {/* Stats Content */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
           {/* Surat Masuk Card */}
           <div className="bg-white p-6 rounded-lg border border-slate-200 shadow-sm hover:border-blue-300 transition-colors">
             <div className="flex items-center justify-between mb-4">
               <p className="text-sm font-semibold text-slate-500 uppercase tracking-wider">Surat Masuk</p>
               <div className="p-2 bg-blue-50 rounded-lg text-blue-600">
                 <ArrowDownLeft className="w-5 h-5" />
               </div>
             </div>
             <div className="flex items-baseline gap-3">
                <h3 className="text-5xl font-bold text-slate-800 tracking-tight">{stats?.counts.incoming || 0}</h3>
                {stats?.counts.incomingToday ? (
                   <span className="text-sm font-medium text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full">
                    +{stats.counts.incomingToday} hari ini
                  </span>
                ) : null}
             </div>
           </div>

           {/* Surat Keluar Card */}
           <div className="bg-white p-6 rounded-lg border border-slate-200 shadow-sm hover:border-red-300 transition-colors">
             <div className="flex items-center justify-between mb-4">
               <p className="text-sm font-semibold text-slate-500 uppercase tracking-wider">Surat Keluar</p>
               <div className="p-2 bg-red-50 rounded-lg text-red-600">
                 <ArrowUpRight className="w-5 h-5" />
               </div>
             </div>
             <div className="flex items-baseline gap-3">
                <h3 className="text-5xl font-bold text-slate-800 tracking-tight">{stats?.counts.outgoing || 0}</h3>
                {stats?.counts.outgoingToday ? (
                   <span className="text-sm font-medium text-red-600 bg-red-50 px-2 py-0.5 rounded-full">
                    +{stats.counts.outgoingToday} hari ini
                  </span>
                ) : null}
             </div>
           </div>

           {/* Pending Actions */}
           <div className="bg-white p-6 rounded-lg border border-slate-200 shadow-sm hover:border-amber-300 transition-colors">
             <div className="flex items-center justify-between mb-4">
               <p className="text-sm font-semibold text-slate-500 uppercase tracking-wider">Perlu Tindakan</p>
               <div className="p-2 bg-amber-50 rounded-lg text-amber-600">
                 <Clock className="w-5 h-5" />
               </div>
             </div>
             <div className="flex items-baseline gap-3">
                <h3 className="text-5xl font-bold text-slate-800 tracking-tight">{stats?.counts.pendingActions || 0}</h3>

             </div>
           </div>
        </div>

        {/* Quick Actions / Modules */}
        <div>
          <h2 className="text-lg font-bold text-slate-800 mb-4 border-l-4 border-slate-800 pl-3">
            Aplikasi & Modul
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <Link 
              href="/letters/incoming/create"
              className="group bg-white p-6 rounded-lg border border-slate-200 shadow-sm hover:border-blue-600 transition-all duration-200"
            >
              <div className="flex items-start gap-4">
                <div className="p-3 bg-blue-50 rounded-lg group-hover:bg-blue-600 group-hover:text-white transition-colors text-blue-600">
                  <ArrowDownLeft className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-800 text-lg group-hover:text-blue-600 transition-colors">Input Surat Masuk</h3>
                  <p className="text-sm text-slate-500 mt-2 leading-relaxed">
                    Arsip penerimaan surat dari eksternal instansi.
                  </p>
                </div>
              </div>
            </Link>

            <Link 
              href="/letters/outgoing/create"
              className="group bg-white p-6 rounded-lg border border-slate-200 shadow-sm hover:border-red-600 transition-all duration-200"
            >
              <div className="flex items-start gap-4">
                <div className="p-3 bg-red-50 rounded-lg group-hover:bg-red-600 group-hover:text-white transition-colors text-red-600">
                  <ArrowUpRight className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-800 text-lg group-hover:text-red-600 transition-colors">Input Surat Keluar</h3>
                  <p className="text-sm text-slate-500 mt-2 leading-relaxed">
                    Arsip pengiriman surat ke internal/eksternal.
                  </p>
                </div>
              </div>
            </Link>

            <Link 
              href="/calendar"
              className="group bg-white p-6 rounded-lg border border-slate-200 shadow-sm hover:border-slate-800 transition-all duration-200"
            >
              <div className="flex items-start gap-4">
                <div className="p-3 bg-slate-50 rounded-lg group-hover:bg-slate-900 group-hover:text-white transition-colors text-slate-700">
                  <Calendar className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-800 text-lg">Agenda Kegiatan</h3>
                  <p className="text-sm text-slate-500 mt-2 leading-relaxed">
                    Jadwal kegiatan dan agenda Dinas.
                  </p>
                </div>
              </div>
            </Link>
          </div>
        </div>

        {/* Main Content Grid: Recent Letters & Agenda */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          
          {/* Recent Letters Panel */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden flex flex-col h-full">
            <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/50 flex items-center justify-between">
              <h3 className="font-bold text-slate-800 flex items-center gap-2">
                <Mail className="w-4 h-4 text-purple-600" />
                Surat Terbaru
              </h3>
              <Link href="/letters/incoming" className="text-xs font-semibold text-purple-600 hover:text-purple-700 hover:underline">
                Lihat Semua
              </Link>
            </div>
            <div className="divide-y divide-slate-100">
              {stats?.recentLetters && stats.recentLetters.length > 0 ? (
                stats.recentLetters.map((letter) => (
                  <div key={letter.id} className="p-4 hover:bg-slate-50 transition-colors group">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex gap-3">
                        <div className={`shrink-0 w-10 h-10 rounded-lg flex items-center justify-center ${
                          letter.type === 'masuk' ? 'bg-blue-50 text-blue-600' : 'bg-red-50 text-red-600'
                        }`}>
                          {letter.type === 'masuk' ? <ArrowDownLeft className="w-5 h-5" /> : <ArrowUpRight className="w-5 h-5" />}
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-slate-900 line-clamp-1 group-hover:text-purple-700 transition-colors">
                            {letter.summary}
                          </p>
                          <div className="flex items-center gap-2 mt-1">
                            <span className="text-xs font-mono text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded">
                              {letter.letterNumber}
                            </span>
                            <span className="text-xs text-slate-400">
                              • {new Date(letter.letterDate).toLocaleDateString('id-ID')}
                            </span>
                          </div>
                        </div>
                      </div>
                      <Link 
                        href={`/letters/${letter.id}`} 
                        className="opacity-0 group-hover:opacity-100 transition-opacity p-2 hover:bg-white rounded-full border border-transparent hover:border-slate-200 shadow-sm"
                      >
                         <ArrowUpRight className="w-4 h-4 text-slate-400" />
                      </Link>
                    </div>
                  </div>
                ))
              ) : (
                <div className="p-8 text-center text-slate-400 italic">
                  Belum ada data surat terbaru
                </div>
              )}
            </div>
          </div>

          {/* Agenda / Invitations Panel */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden flex flex-col h-full">
            <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/50 flex items-center justify-between">
              <h3 className="font-bold text-slate-800 flex items-center gap-2">
                <Calendar className="w-4 h-4 text-orange-600" />
                Agenda Minggu Ini
              </h3>
              <Link href="/calendar" className="text-xs font-semibold text-orange-600 hover:text-orange-700 hover:underline">
                Buka Kalender
              </Link>
            </div>
            <div className="divide-y divide-slate-100">
              {stats?.upcomingAgenda && stats.upcomingAgenda.length > 0 ? (
                stats.upcomingAgenda.map((agenda) => (
                  <div key={`agenda-${agenda.id}`} className="p-4 hover:bg-orange-50/30 transition-colors">
                    <div className="flex items-start gap-4">
                      {/* Date Box */}
                      <div className="shrink-0 flex flex-col items-center bg-white border border-slate-200 rounded-lg p-2 min-w-[60px] shadow-sm">
                        <span className="text-xs font-bold text-orange-600 uppercase">
                          {new Date(agenda.eventDate).toLocaleDateString('id-ID', { month: 'short' })}
                        </span>
                        <span className="text-xl font-bold text-slate-800 leading-none mt-1">
                          {new Date(agenda.eventDate).getDate()}
                        </span>
                      </div>
                      
                      <div className="flex-1 min-w-0">
                         <div className="flex items-center gap-2 mb-1">
                           <span className="text-xs font-medium text-slate-500 flex items-center gap-1">
                             <Clock className="w-3 h-3" />
                             {agenda.eventTime || 'Waktu belum ditentukan'}
                           </span>
                           {agenda.location && (
                             <span className="text-xs font-medium text-slate-500 border-l border-slate-300 pl-2">
                               {agenda.location}
                             </span>
                           )}
                         </div>
                         <p className="text-sm font-semibold text-slate-800 line-clamp-2">
                           {agenda.letter.summary}
                         </p>
                         <Link href={`/letters/${agenda.letter.id}`} className="text-xs text-orange-600 hover:underline mt-1 inline-block">
                           Lihat Undangan &rarr;
                         </Link>
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <div className="p-8 text-center text-slate-400 italic">
                  Tidak ada agenda dalam 7 hari ke depan
                </div>
              )}
            </div>
          </div>

        </div>

      </div>
    </DashboardLayout>
  );
}
