'use client';

import IncomingLetterForm from '@/components/letters/IncomingLetterForm';
import DashboardLayout from '@/components/DashboardLayout';
import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';

export default function CreateIncomingLetterPage() {
  return (
    <DashboardLayout>
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="flex items-center gap-4">
          <Link 
            href="/letters/incoming"
            className="p-2 rounded-lg bg-white border border-gray-200 hover:bg-gray-50 transition-colors"
          >
            <ArrowLeft className="w-5 h-5 text-gray-600" />
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-slate-800">Input Surat Masuk</h1>
            <p className="text-slate-500 text-sm">Tambahkan data surat yang baru diterima</p>
          </div>
        </div>
        
        <IncomingLetterForm mode="create" />
      </div>
    </DashboardLayout>
  );
}
