'use client';

import DashboardLayout from '@/components/DashboardLayout';
import Image from 'next/image';
import { Users, Code2, Layout, Database, ShieldCheck } from 'lucide-react';

export default function AboutPage() {
  const teamMembers = [
    {
      name: 'Dinda Cilvy Puspita',
      role: 'Project Manager',
      icon: ShieldCheck,
      color: 'bg-emerald-100 text-emerald-600',
      nim: 'V3423011'
    },
    {
      name: 'Akira Dian Maharani',
      role: 'UI/UX Designer',
      icon: Layout,
      color: 'bg-purple-100 text-purple-600',
      nim: 'V3423011'
    },
    {
      name: 'Alifa Miftakhul Khasanah',
      role: 'Frontend Developer',
      icon: Code2,
      color: 'bg-blue-100 text-blue-600',
      nim: 'V3423014'
    },
    {
      name: 'Muhammad Khairul Anam Al Bahri',
      role: 'Backend & DevOps',
      icon: Database,
      color: 'bg-orange-100 text-orange-600',
      nim: 'V3423058'
    }
  ];

  return (
    <DashboardLayout>
      <div className="max-w-6xl mx-auto space-y-12 pb-12">
        
        {/* Hero Section */}
        <div className="relative rounded-3xl overflow-hidden bg-slate-900 shadow-2xl min-h-125 group">
          <div className="absolute inset-0">
            <Image
              src="/firstmeet.jpg"
              alt="Team First Meet"
              fill
              className="object-cover transition-transform duration-700 group-hover:scale-105"
              priority
            />
          </div>
          
          {/* Gradient Overlay for Text Readability */}
          <div className="absolute inset-x-0 bottom-0 top-1/2 bg-linear-to-t from-slate-900 via-slate-900/90 to-transparent"></div>

          <div className="absolute bottom-0 left-0 right-0 p-8 md:p-12">
            <div className="max-w-3xl">
              <h1 className="text-4xl md:text-6xl font-extrabold text-white tracking-tight mb-4 drop-shadow-lg">
                
              </h1>
              <p className="text-xl md:text-2xl font-medium leading-relaxed drop-shadow-md text-slate-200">
                Sistem Arsana dikembangkan dengan dedikasi tinggi oleh tim magang KMI D3 Teknik Informatika UNS 2025 untuk Disdukcapil Klaten.
              </p>
            </div>
          </div>
        </div>

        {/* Team Section */}
        <div>
          <div className="text-center mb-10">
            <h2 className="text-sm font-bold text-blue-600 uppercase tracking-widest mb-2">
              Kelompok Klaten Ceria
            </h2>
            <h3 className="text-3xl font-bold text-slate-800">
              Tim Pengembang
            </h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {teamMembers.map((member) => (
              <div key={member.name} className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm hover:shadow-md transition-all hover:border-blue-200 group text-center">
                <div className={`w-16 h-16 mx-auto rounded-full flex items-center justify-center mb-4 ${member.color} group-hover:scale-110 transition-transform`}>
                  <member.icon className="w-8 h-8" />
                </div>
                <h4 className="font-bold text-slate-800 text-lg mb-1">{member.name}</h4>
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-3">{member.role}</p>
                <div className="h-px w-10 bg-slate-100 mx-auto mb-3"></div>
                <div className="flex flex-col items-center gap-1">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter">NIM</span>
                  <p className="text-sm font-mono font-bold text-slate-700 bg-slate-50 px-3 py-1 rounded-lg border border-slate-100">
                    {member.nim}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Mentor Section */}
        <div className="bg-linear-to-br from-slate-800 to-slate-900 rounded-2xl p-8 md:p-12 text-white shadow-xl flex flex-col md:flex-row items-center gap-8 md:gap-16">
           <div className="shrink-0 relative">
             <div className="w-24 h-24 rounded-full bg-white/10 flex items-center justify-center backdrop-blur-sm border-2 border-white/20">
               <Users className="w-10 h-10 text-white" />
             </div>
           </div>
           <div className="text-center md:text-left">
             <h3 className="text-2xl font-bold mb-2">Pembimbing Lapangan</h3>
             <p className="text-slate-300 mb-6 max-w-xl">
               Terima kasih kepada pembimbing lapangan kami yang telah memberikan dukungan yang sangat berharga selama proses Magang KMI.
             </p>
             <div className="inline-flex items-center gap-4 bg-white/10 rounded-xl px-6 py-4 backdrop-blur-sm border border-white/10">
               <div className="text-left">
                 <p className="text-sm text-slate-400 uppercase tracking-wider font-semibold">Nama Pembimbing</p>
                 <p className="text-xl font-bold">Mas Qomar</p>
               </div>
             </div>
           </div>
        </div>

        {/* Footer info */}
        <div className="text-center pt-8 border-t border-slate-200 space-y-2">
           <p className="text-slate-500 font-medium">
             &copy; 2025 Magang KMI UNS - Disdukcapil Klaten
           </p>

        </div>

      </div>
    </DashboardLayout>
  );
}
