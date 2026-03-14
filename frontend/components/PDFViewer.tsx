'use client';

import { useState, useMemo } from 'react';
import { Document, Page, pdfjs } from 'react-pdf';
import { AlertCircle, Download, FileText, ChevronLeft, ChevronRight } from 'lucide-react';

// Configure PDF.js worker
if (typeof window !== 'undefined') {
  pdfjs.GlobalWorkerOptions.workerSrc = `//unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;
}

interface Attachment {
  id: number;
  originalName: string;
  mimeType: string;
  size: number;
}

interface PDFViewerProps {
  pdfFiles: Attachment[];
  letterId: number;
  getDownloadUrl: (letterId: number, attachmentId: number) => string;
  onDownload: (attachmentId: number) => void;
}

export default function PDFViewer({ pdfFiles, letterId, getDownloadUrl, onDownload }: PDFViewerProps) {
  const [selectedPdf, setSelectedPdf] = useState<Attachment | null>(pdfFiles[0] || null);
  const [numPages, setNumPages] = useState<number>(0);
  const [pageNumber, setPageNumber] = useState(1);
  const [scale, setScale] = useState(1.0);

  const onDocumentLoadSuccess = ({ numPages }: { numPages: number }) => {
    setNumPages(numPages);
    setPageNumber(1);
  };

  // Memoize options to prevent unnecessary reloads
  const pdfOptions = useMemo(() => ({
    httpHeaders: {},
    withCredentials: true,
  }), []);

  if (pdfFiles.length === 0) {
    return (
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-8">
        <div className="text-center text-gray-500">
          <FileText className="w-16 h-16 mx-auto mb-4 opacity-30" />
          <p className="font-medium">Tidak ada file PDF</p>
          <p className="text-sm mt-1">Surat ini tidak memiliki lampiran PDF</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-gradient-to-r from-blue-500 to-blue-600 rounded-xl shadow-lg overflow-hidden">
      {/* Header */}
      <div className="bg-white/10 backdrop-blur-sm px-6 py-4 flex items-center justify-between border-b border-white/20">
        <h2 className="font-bold text-white flex items-center gap-2">
          <FileText className="w-5 h-5" />
          Preview Dokumen PDF
        </h2>
        {selectedPdf && (
          <button
            onClick={() => onDownload(selectedPdf.id)}
            className="px-4 py-2 bg-white text-blue-600 rounded-lg text-sm font-semibold hover:bg-blue-50 transition-colors flex items-center gap-2"
          >
            <Download className="w-4 h-4" />
            Unduh PDF
          </button>
        )}
      </div>

      {/* PDF Tabs if multiple files */}
      {pdfFiles.length > 1 && (
        <div className="bg-white/10 backdrop-blur-sm px-4 py-2 flex gap-2 overflow-x-auto border-b border-white/20">
          {pdfFiles.map((pdf) => (
            <button
              key={pdf.id}
              onClick={() => {
                setSelectedPdf(pdf);
                setPageNumber(1);
              }}
              className={`px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-all ${
                selectedPdf?.id === pdf.id
                  ? 'bg-white text-blue-600 shadow-md'
                  : 'text-white hover:bg-white/20'
              }`}
            >
              <FileText className="w-4 h-4 inline mr-2" />
              {pdf.originalName}
            </button>
          ))}
        </div>
      )}

      {/* PDF Viewer Container */}
      <div className="bg-gray-900 p-4 min-h-[600px] flex flex-col items-center">
        {selectedPdf ? (
          <>
            <div className="bg-white rounded-lg shadow-2xl overflow-auto max-w-full max-h-[700px]">
              <Document
                file={getDownloadUrl(letterId, selectedPdf.id)}
                options={pdfOptions}
                onLoadSuccess={onDocumentLoadSuccess}
                loading={
                  <div className="flex items-center justify-center h-96 bg-gray-100 w-full min-w-[400px]">
                    <div className="text-center p-8">
                      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
                      <p className="text-sm text-gray-500">Memuat PDF...</p>
                    </div>
                  </div>
                }
                error={
                  <div className="flex items-center justify-center h-96 bg-red-50 text-red-600 p-8 min-w-[400px]">
                    <div className="text-center">
                      <AlertCircle className="w-12 h-12 mx-auto mb-4" />
                      <p className="font-semibold">Gagal memuat PDF</p>
                      <p className="text-sm mt-2">Silakan unduh file untuk melihat</p>
                      <button
                        onClick={() => onDownload(selectedPdf.id)}
                        className="mt-4 px-4 py-2 bg-red-600 text-white rounded-lg text-sm font-semibold hover:bg-red-700 transition-colors"
                      >
                        Unduh File
                      </button>
                    </div>
                  </div>
                }
              >
                <Page 
                  pageNumber={pageNumber} 
                  scale={scale}
                  renderTextLayer={false}
                  renderAnnotationLayer={false}
                />
              </Document>
            </div>

            {/* PDF Controls */}
            {numPages > 0 && (
              <div className="mt-4 flex items-center gap-4 bg-white/10 backdrop-blur-sm px-6 py-3 rounded-lg">
                <button
                  onClick={() => setPageNumber(prev => Math.max(1, prev - 1))}
                  disabled={pageNumber <= 1}
                  className="px-4 py-2 bg-white text-blue-600 rounded-lg text-sm font-semibold disabled:opacity-50 disabled:cursor-not-allowed hover:bg-blue-50 transition-colors flex items-center gap-2"
                >
                  <ChevronLeft className="w-4 h-4" />
                  Sebelumnya
                </button>
                
                <div className="flex items-center gap-3">
                  <span className="text-white font-medium">
                    Halaman {pageNumber} dari {numPages}
                  </span>
                  
                  {/* Zoom Controls */}
                  <div className="flex items-center gap-2 ml-4">
                    <button
                      onClick={() => setScale(prev => Math.max(0.5, prev - 0.1))}
                      className="px-3 py-1 bg-white/20 text-white rounded text-sm hover:bg-white/30"
                    >
                      -
                    </button>
                    <span className="text-white text-sm">{Math.round(scale * 100)}%</span>
                    <button
                      onClick={() => setScale(prev => Math.min(2, prev + 0.1))}
                      className="px-3 py-1 bg-white/20 text-white rounded text-sm hover:bg-white/30"
                    >
                      +
                    </button>
                  </div>
                </div>

                <button
                  onClick={() => setPageNumber(prev => Math.min(numPages, prev + 1))}
                  disabled={pageNumber >= numPages}
                  className="px-4 py-2 bg-white text-blue-600 rounded-lg text-sm font-semibold disabled:opacity-50 disabled:cursor-not-allowed hover:bg-blue-50 transition-colors flex items-center gap-2"
                >
                  Selanjutnya
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </>
        ) : (
          <div className="flex items-center justify-center h-96 text-white">
            <div className="text-center">
              <FileText className="w-16 h-16 mx-auto mb-4 opacity-50" />
              <p className="text-lg font-semibold">Tidak ada PDF untuk ditampilkan</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
