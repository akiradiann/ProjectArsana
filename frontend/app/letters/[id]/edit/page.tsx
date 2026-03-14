'use client'

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import DashboardLayout from '@/components/DashboardLayout';
import IncomingLetterEditForm from '@/components/letters/IncomingLetterEditForm';
import OutgoingLetterEditForm from '@/components/letters/OutgoingLetterEditForm';
import { letterService, Letter } from '@/lib/letterService';
import { AlertTriangle } from 'lucide-react';

export default function EditLetterPage() {
  const params = useParams();
  const router = useRouter();
  const [letter, setLetter] = useState<Letter | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (params.id) {
      fetchLetter(Number(params.id));
    }
  }, [params.id]);

  const fetchLetter = async (id: number) => {
    try {
      const response = await letterService.getLetterById(id);
      setLetter(response.data.letter);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat surat');
    } finally {
      setLoading(false);
    }
  };

  const handleSuccess = () => {
    // Redirect handled within forms, or we can force it here if needed
    // But decoupling suggests forms handle their specific redirects
    // or we pass a callback. The forms accept onSuccess.
    
    // Fallback redirect if form calls this
    if (letter?.type === 'masuk') {
        router.push('/letters/incoming');
    } else {
        router.push('/letters/outgoing');
    }
  };

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center min-h-screen">
          <div className="text-center">
            <div className="w-12 h-12 border-3 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
            <p className="text-sm text-slate-600">Memuat data surat...</p>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  if (error || !letter) {
    return (
      <DashboardLayout>
        <div className="max-w-2xl mx-auto mt-8">
          <div className="bg-red-50 border-2 border-red-200 rounded-2xl p-8 text-center">
            <div className="w-14 h-14 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <AlertTriangle className="w-7 h-7 text-red-600" />
            </div>
            <h3 className="text-lg font-semibold text-slate-900 mb-2">Gagal Memuat Surat</h3>
            <p className="text-slate-600">{error || 'Surat tidak ditemukan'}</p>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      {letter.type === 'masuk' ? (
        <IncomingLetterEditForm 
          initialData={letter} 
          onSuccess={handleSuccess}
        />
      ) : (
        <OutgoingLetterEditForm 
          initialData={letter}
          onSuccess={handleSuccess}
        />
      )}
    </DashboardLayout>
  );
}
