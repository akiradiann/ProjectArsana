'use client';

import OutgoingLetterForm from '@/components/letters/OutgoingLetterForm';
import DashboardLayout from '@/components/DashboardLayout';
import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';

export default function CreateOutgoingLetterPage() {
  return (
    <DashboardLayout>
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="flex items-center gap-4">
          <Link 
            href="/letters/outgoing"
            className="p-2 rounded-lg bg-white border border-gray-200 hover:bg-gray-50 transition-colors"
          >
            <ArrowLeft className="w-5 h-5 text-gray-600" />
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-slate-800">Buat Surat Keluar</h1>
            <p className="text-slate-500 text-sm">Buat draft surat baru untuk dikirim</p>
          </div>
        </div>
        
        <OutgoingLetterForm mode="create" />
      </div>
    </DashboardLayout>
  );
}
