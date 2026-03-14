'use client';

import { useEffect, useState } from 'react';
import DashboardLayout from '@/components/DashboardLayout';
import MonthlyChart from '@/components/reports/MonthlyChart';
import { letterService } from '@/lib/letterService';
import { PieChart, Download } from 'lucide-react';

export default function ReportsPage() {
  const [data, setData] = useState<{ month: string; masuk: number; undangan: number; keluar: number }[]>([]);
  const [year, setYear] = useState(new Date().getFullYear());
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [year]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const response = await letterService.getMonthlyStats(year);
      if (response.success) {
        setData(response.data);
      }
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const downloadPDF = async () => {
    // Dynamic import to reduce initial bundle size
    const jsPDF = (await import('jspdf')).default;
    const autoTable = (await import('jspdf-autotable')).default;

    const doc = new jsPDF();
    
    // Header
    doc.setFontSize(18);
    doc.text('Laporan Statistik Surat', 14, 20);
    doc.setFontSize(12);
    doc.text(`Tahun: ${year}`, 14, 30);
    doc.text(`Dicetak pada: ${new Date().toLocaleDateString('id-ID')}`, 14, 36);

    // Table
    autoTable(doc, {
      startY: 45,
      head: [['Bulan', 'Surat Masuk', 'Undangan Masuk', 'Surat Keluar', 'Total']],
      body: data.map(row => [
        row.month,
        row.masuk,
        row.undangan,
        row.keluar,
        row.masuk + row.undangan + row.keluar
      ]),
      foot: [[
        'Total Setahun', 
        data.reduce((a, b) => a + b.masuk, 0),
        data.reduce((a, b) => a + b.undangan, 0),
        data.reduce((a, b) => a + b.keluar, 0),
        data.reduce((a, b) => a + b.masuk + b.undangan + b.keluar, 0)
      ]],
    });

    doc.save(`Laporan-Statistik-${year}.pdf`);
  };

  const years = Array.from({ length: 5 }, (_, i) => new Date().getFullYear() - 2 + i);

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
               <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
                 <PieChart className="w-6 h-6 text-blue-600" />
                 Laporan Statistik
               </h1>
               <p className="text-slate-500 text-sm">Visualisasi data surat masuk dan keluar</p>
            </div>
            
            <div className="flex items-center gap-2">
               <select 
                 value={year} 
                 onChange={(e) => setYear(Number(e.target.value))}
                 className="bg-white border border-gray-300 text-slate-700 text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 block p-2.5"
               >
                 {years.map(y => (
                   <option key={y} value={y}>{y}</option>
                 ))}
               </select>
               
               <button 
                 onClick={downloadPDF}
                 className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-lg transition-colors shadow-sm"
               >
                 <Download className="w-4 h-4" />
                 Unduh Laporan
               </button>
            </div>
        </div>

        {/* Chart Card */}
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6">
           <h3 className="text-lg font-bold text-slate-800 mb-6">Penambahan Data Surat Tahun {year}</h3>
           {loading ? (
             <div className="h-100 flex items-center justify-center">
               <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
             </div>
           ) : (
             <MonthlyChart data={data} />
           )}
        </div>

        {/* Summary Cards */}
        {!loading && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
           <div className="bg-blue-50 rounded-xl p-6 border border-blue-100">
              <h4 className="text-sm font-semibold text-blue-700 uppercase">Surat Masuk</h4>
              <p className="text-3xl font-bold text-blue-900 mt-2">
                {data.reduce((acc, curr) => acc + curr.masuk, 0)}
              </p>
           </div>
           <div className="bg-amber-50 rounded-xl p-6 border border-amber-100">
              <h4 className="text-sm font-semibold text-amber-700 uppercase">Undangan Masuk</h4>
              <p className="text-3xl font-bold text-amber-900 mt-2">
                {data.reduce((acc, curr) => acc + curr.undangan, 0)}
              </p>
           </div>
           <div className="bg-red-50 rounded-xl p-6 border border-red-100">
              <h4 className="text-sm font-semibold text-red-700 uppercase">Surat Keluar</h4>
              <p className="text-3xl font-bold text-red-900 mt-2">
                {data.reduce((acc, curr) => acc + curr.keluar, 0)}
              </p>
           </div>
           <div className="bg-indigo-50 rounded-xl p-6 border border-indigo-100">
              <h4 className="text-sm font-semibold text-indigo-700 uppercase">Total Keseluruhan</h4>
              <p className="text-3xl font-bold text-indigo-900 mt-2">
                {data.reduce((acc, curr) => acc + curr.masuk + curr.undangan + curr.keluar, 0)}
              </p>
           </div>
        </div>
        )}
      </div>
    </DashboardLayout>
  );
}
