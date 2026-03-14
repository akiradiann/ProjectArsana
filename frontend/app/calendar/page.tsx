'use client';

import { Calendar, dateFnsLocalizer, View } from 'react-big-calendar';
import { format, parse, startOfWeek, getDay, isAfter, isBefore, addDays, endOfMonth } from 'date-fns';
import { id as idID } from 'date-fns/locale';
import 'react-big-calendar/lib/css/react-big-calendar.css';
import { useState, useEffect, useMemo } from 'react';
import { calendarService, CalendarEvent } from '@/lib/calendarService';
import DashboardLayout from '@/components/DashboardLayout';
import { useRouter } from 'next/navigation';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { Calendar as CalendarIcon, Clock, ChevronRight, Download } from 'lucide-react';

const locales = {
  'id-ID': idID,
};

const localizer = dateFnsLocalizer({
  format,
  parse,
  startOfWeek,
  getDay,
  locales,
});

export default function CalendarPage() {
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [calendarView, setCalendarView] = useState<View>('month');
  const [eventFilter, setEventFilter] = useState<'week' | 'month'>('week');
  const router = useRouter();

  useEffect(() => {
    const fetchEvents = async () => {
      try {
        const start = new Date();
        start.setMonth(start.getMonth() - 1);
        start.setDate(1);
        
        const end = new Date();
        end.setMonth(end.getMonth() + 2);
        end.setDate(0);

        const data = await calendarService.getEvents(start, end);
        setEvents(data);
      } catch (error) {
        console.error('Error fetching events:', error);
      }
    };

    fetchEvents();
  }, []);

  const upcomingEvents = useMemo(() => {
    const now = new Date();
    const filterEnd = eventFilter === 'week' 
      ? addDays(now, 7) 
      : endOfMonth(now);

    return events
      .filter(event => {
        const eventStart = new Date(event.start);
        return isAfter(eventStart, now) && isBefore(eventStart, filterEnd);
      })
      .sort((a, b) => new Date(a.start).getTime() - new Date(b.start).getTime())
      .slice(0, 10);
  }, [events, eventFilter]);

  const exportToPDF = () => {
    const doc = new jsPDF();
    const now = new Date();
    const filterEnd = eventFilter === 'week' ? addDays(now, 7) : endOfMonth(now);
    
    // Header
    doc.setFontSize(18);
    doc.text('Laporan Agenda Kegiatan', 14, 22);
    
    doc.setFontSize(11);
    doc.setTextColor(100);
    const dateRangeStr = `${format(now, 'dd MMM yyyy', { locale: idID })} s/d ${format(filterEnd, 'dd MMM yyyy', { locale: idID })}`;
    doc.text(`Periode: ${dateRangeStr} (${eventFilter === 'week' ? 'Mingguan' : 'Bulanan'})`, 14, 30);

    // Prepare Data
    const exportEvents = events
      .filter(event => {
        const eventStart = new Date(event.start);
        return isAfter(eventStart, now) && isBefore(eventStart, filterEnd);
      })
      .sort((a, b) => new Date(a.start).getTime() - new Date(b.start).getTime());

    const tableData = exportEvents.map(event => [
      format(new Date(event.start), 'dd MMM yyyy', { locale: idID }),
      format(new Date(event.start), 'HH:mm', { locale: idID }),
      event.title,
      (event.extendedProps as { location?: string })?.location || '-',
      event.eventType === 'INVITATION' ? 'Undangan' : 'Tindakan'
    ]);

    autoTable(doc, {
      head: [['Tanggal', 'Jam', 'Kegiatan', 'Lokasi', 'Jenis']],
      body: tableData,
      startY: 40,
      styles: { fontSize: 9 },
      headStyles: { fillColor: [234, 88, 12] }, // Orange-600
      columnStyles: {
        0: { cellWidth: 30 },
        1: { cellWidth: 20 },
        2: { cellWidth: 'auto' },
        3: { cellWidth: 40 },
        4: { cellWidth: 25 }
      }
    });

    doc.save(`agenda-${format(new Date(), 'dd-MM-yyyy')}.pdf`);
  };

  const onSelectEvent = (event: CalendarEvent) => {
    if (event.resourceId) {
      router.push(`/letters/${event.resourceId}`);
    }
  };

  const eventStyleGetter = (event: CalendarEvent) => {
    return {
      style: {
        backgroundColor: event.color,
        borderRadius: '6px',
        opacity: 0.9,
        color: 'white',
        border: 'none',
        fontSize: '0.75rem',
        fontWeight: '600',
        padding: '2px 6px',
      }
    };
  };

  return (
    <DashboardLayout>
      <div className="space-y-6 pb-12 font-sans">
        {/* Header Orange Theme */}
        <div className="relative overflow-hidden rounded-2xl bg-orange-600 text-white shadow-xl p-8">
          <div className="relative z-10">
            <div className="flex items-center gap-3 mb-2">
              <div className="p-2 bg-white/20 backdrop-blur-sm rounded-lg">
                <CalendarIcon className="w-6 h-6 text-white" />
              </div>
              <span className="px-3 py-1 bg-orange-500 rounded-full text-xs font-semibold">
                Agenda & Jadwal
              </span>
            </div>
            <h1 className="text-3xl font-bold tracking-tight">Kalender Kegiatan</h1>
            <p className="text-orange-50 mt-1">Kelola jadwal undangan dan deadline surat Anda</p>
            
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mt-4">
              <div className="flex gap-4">
                <div className="flex items-center gap-2 bg-white/15 px-3 py-1.5 rounded-lg">
                  <div className="w-3 h-3 rounded-md bg-blue-400 shadow-sm"></div>
                  <span className="text-sm font-semibold">Agenda</span>
                </div>
                <div className="flex items-center gap-2 bg-white/15 px-3 py-1.5 rounded-lg">
                  <div className="w-3 h-3 rounded-md bg-rose-400 shadow-sm"></div>
                  <span className="text-sm font-semibold">Tindakan</span>
                </div>
              </div>

              <button
                onClick={exportToPDF}
                className="flex items-center gap-2 px-4 py-2 bg-white text-orange-600 text-sm font-bold rounded-lg shadow-sm hover:bg-orange-50 transition-colors"
              >
                <Download className="w-4 h-4" />
                Ekspor PDF
              </button>
            </div>
          </div>
          
          {/* Decorative elements */}
          <div className="absolute top-0 right-0 -translate-y-1/2 translate-x-1/4 w-64 h-64 bg-orange-500/20 rounded-full blur-3xl"></div>
          <div className="absolute bottom-0 left-0 translate-y-1/2 -translate-x-1/4 w-64 h-64 bg-orange-400/20 rounded-full blur-3xl"></div>
        </div>

        {/* Main Content: Calendar + Event List */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Calendar Section - 2/3 width */}
          <div className="lg:col-span-2 bg-white rounded-2xl shadow-sm border border-gray-200 p-6 overflow-hidden">
            <div className="calendar-wrapper h-[700px]">
              <Calendar
                localizer={localizer}
                events={events}
                startAccessor={(e: CalendarEvent) => new Date(e.start)}
                endAccessor={(e: CalendarEvent) => new Date(e.end)}
                style={{ height: '100%' }}
                culture="id-ID"
                onSelectEvent={onSelectEvent}
                eventPropGetter={eventStyleGetter}
                view={calendarView}
                onView={setCalendarView}
                date={selectedDate}
                onNavigate={setSelectedDate}
                views={{ month: true, week: true, agenda: true }}
                formats={{
                  eventTimeRangeFormat: ({ start }, culture, localizer) =>
                    localizer?.format(start, 'HH:mm', culture) || '',
                  agendaTimeRangeFormat: ({ start }, culture, localizer) =>
                    localizer?.format(start, 'HH:mm', culture) || '',
                  agendaDateFormat: (date, culture, localizer) =>
                    localizer?.format(date, 'EEE dd MMM', culture) || '',
                }}
                messages={{
                  next: "Berikutnya",
                  previous: "Sebelumnya",
                  today: "Hari Ini",
                  month: "Bulan",
                  week: "Minggu",
                  agenda: "Agenda"
                }}
              />
            </div>
          </div>

          {/* Event List Section - 1/3 width */}
          <div className="lg:col-span-1 space-y-4">
            {/* Filter Tabs */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-2">
              <div className="flex gap-2">
                <button
                  onClick={() => setEventFilter('week')}
                  className={`flex-1 px-4 py-2 rounded-lg text-sm font-semibold transition-all ${
                    eventFilter === 'week'
                      ? 'bg-orange-600 text-white shadow-md'
                      : 'text-slate-900 hover:bg-orange-50'
                  }`}
                >
                  Minggu Ini
                </button>
                <button
                  onClick={() => setEventFilter('month')}
                  className={`flex-1 px-4 py-2 rounded-lg text-sm font-semibold transition-all ${
                    eventFilter === 'month'
                      ? 'bg-orange-600 text-white shadow-md'
                      : 'text-slate-900 hover:bg-orange-50'
                  }`}
                >
                  Bulan Ini
                </button>
              </div>
            </div>

            {/* Upcoming Events Card */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
              <div className="p-4 border-b border-gray-200">
                <h3 className="font-bold text-slate-900 flex items-center gap-2">
                  <Clock className="w-5 h-5 text-orange-600" />
                  Acara Mendatang
                </h3>
                <p className="text-xs text-slate-700 mt-1">
                  {upcomingEvents.length} acara {eventFilter === 'week' ? '7 hari' : 'bulan'} ke depan
                </p>
              </div>

              <div className="max-h-[600px] overflow-y-auto">
                {upcomingEvents.length === 0 ? (
                  <div className="p-8 text-center">
                    <CalendarIcon className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                    <p className="text-sm text-slate-600">Tidak ada acara mendatang</p>
                  </div>
                ) : (
                  <div className="divide-y divide-gray-100">
                    {upcomingEvents.map((event) => (
                      <div
                        key={event.id}
                        onClick={() => onSelectEvent(event)}
                        className="p-4 hover:bg-gray-50 transition-colors cursor-pointer group"
                      >
                        <div className="flex gap-3">
                          {/* Date Badge */}
                          <div className="shrink-0">
                            <div className={`w-12 h-12 rounded-xl flex flex-col items-center justify-center text-white shadow-md ${
                              event.eventType === 'INVITATION' ? 'bg-blue-600' : 'bg-rose-600'
                            }`}>
                              <span className="text-xs font-bold uppercase">
                                {format(new Date(event.start), 'MMM', { locale: idID })}
                              </span>
                              <span className="text-lg font-bold leading-none">
                                {format(new Date(event.start), 'd')}
                              </span>
                            </div>
                          </div>

                          {/* Event Details */}
                          <div className="flex-1 min-w-0">
                            <h4 className="font-semibold text-sm text-slate-900 line-clamp-2 group-hover:text-orange-600 transition-colors">
                              {event.title}
                            </h4>
                            <div className="flex items-center gap-1 text-xs text-slate-700 mt-1">
                              <Clock className="w-3 h-3" />
                              {format(new Date(event.start), 'HH:mm')} WIB
                            </div>
                            <span className={`inline-block mt-2 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              event.eventType === 'INVITATION'
                                ? 'bg-blue-50 text-blue-700 border border-blue-200'
                                : 'bg-rose-50 text-rose-700 border border-rose-200'
                            }`}>
                              {event.eventType === 'INVITATION' ? 'UNDANGAN' : 'DEADLINE'}
                            </span>
                          </div>

                          {/* Arrow Icon */}
                          <ChevronRight className="w-4 h-4 text-gray-400 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity" />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
      
      <style jsx global>{`
        .rbc-calendar {
          font-family: inherit;
        }
        
        .rbc-toolbar {
          padding: 1rem 0;
          margin-bottom: 1rem;
        }
        
        .rbc-toolbar-label {
          color: #0f172a;
          font-weight: 700;
          font-size: 1.125rem;
        }
        
        .rbc-toolbar button {
          color: #1f2937;
          padding: 0.5rem 1rem;
          border-radius: 0.5rem;
          border: 1px solid #e5e7eb;
          background: white;
          font-weight: 600;
          font-size: 0.875rem;
          transition: all 0.2s;
        }
        
        .rbc-toolbar button:hover {
          background: #fff7ed;
          border-color: #fb923c;
        }
        
        .rbc-toolbar button.rbc-active {
          background: #ea580c;
          color: white;
          border-color: #ea580c;
        }
        
        .rbc-header {
          padding: 0.75rem 0.5rem;
          font-weight: 700;
          font-size: 0.75rem;
          text-transform: uppercase;
          color: #374151;
          background: #f9fafb;
          border-bottom: 2px solid #e5e7eb;
        }
        
        .rbc-today {
          background-color: #eef2ff !important;
        }
        
        .rbc-date-cell {
          padding: 0.5rem;
          text-align: right;
          font-size: 0.875rem;
          font-weight: 600;
          color: #374151;
        }
        
        .rbc-off-range-bg {
          background: #fafafa;
        }
        
        .rbc-event {
          padding: 2px 6px;
        }
        
        .rbc-event:hover {
          opacity: 1 !important;
          transform: scale(1.02);
        }
        
        .rbc-month-view {
          border: 1px solid #e5e7eb;
          border-radius: 0.75rem;
          overflow: hidden;
        }
        
        .rbc-day-bg {
          border-color: #f3f4f6;
        }
        
        .rbc-month-row {
          border-color: #f3f4f6;
        }
      `}</style>
    </DashboardLayout>
  );
}
