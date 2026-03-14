'use client';

import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { LayoutDashboard, LogOut, Calendar, Bell, Inbox, Send, Info, Users, PieChart } from 'lucide-react';
import { useAuth } from './AuthProvider';
import { useNotification } from '../context/NotificationContext';

export default function Sidebar() {
  const pathname = usePathname();
  const { logout, user } = useAuth();

  const isActive = (path: string) => pathname === path || pathname.startsWith(`${path}/`);

  const { unreadCount } = useNotification();

  const menuItems = [
    {
      title: 'Dashboard',
      path: '/dashboard',
      icon: LayoutDashboard,
    },
    {
      title: 'Surat Masuk',
      path: '/letters/incoming',
      icon: Inbox,
    },
    {
      title: 'Surat Keluar',
      path: '/letters/outgoing',
      icon: Send,
    },
    {
      title: 'Kalender',
      path: '/calendar',
      icon: Calendar,
    },
    {
      title: 'Notifikasi',
      path: '/notifications',
      icon: Bell,
      badge: unreadCount,
    },
    {
      title: 'Laporan Statistik',
      path: '/reports',
      icon: PieChart,
    },
    ...(user?.role === 'ADMIN' ? [{
      title: 'Manajemen Pengguna',
      path: '/users',
      icon: Users,
    }] : []),
    {
      title: 'Informasi Aplikasi',
      path: '/about',
      icon: Info,
    },
  ];

  return (
    <aside className="fixed top-0 left-0 h-screen w-64 bg-white border-r border-gray-200 z-50 flex flex-col font-sans">
      {/* Logo Area */}
      <div className="h-20 flex items-center px-6 border-b border-slate-200 bg-white">
        <Link href="/dashboard" className="flex items-center gap-3">
          <div className="relative w-10 h-10">
             <Image
              src="/Logo%20Icon%20Arsana.svg"
              alt="Arsana Logo"
              fill
              className="object-contain"
              priority
            />
          </div>
          <div className="flex flex-col">
            <h1 className="text-lg font-bold text-slate-800 leading-tight">
              Arsana Klaten
            </h1>
            <span className="text-[10px] text-slate-500 font-medium">Disdukcapil Klaten</span>
          </div>
        </Link>
      </div>

      {/* Navigation */}
      <div className="flex-1 py-6 px-3 space-y-1 overflow-y-auto">
        <div className="px-3 mb-2 text-xs font-semibold text-gray-400 uppercase tracking-wider">
          Menu Utama
        </div>
        {menuItems.map((item) => (
          <Link
            key={item.path}
            href={item.path}
            className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
              isActive(item.path)
                ? 'bg-blue-50 text-blue-700'
                : 'text-slate-600 hover:bg-gray-50 hover:text-slate-900'
            }`}
          >
            <item.icon className={`w-5 h-5 ${isActive(item.path) ? 'text-blue-600' : 'text-slate-400'}`} />
            {item.title}
            {item.badge ? (
              <span className="ml-auto bg-red-500 text-white text-xs font-bold px-2 py-0.5 rounded-full">
                {item.badge > 99 ? '99+' : item.badge}
              </span>
            ) : null}
          </Link>
        ))}
      </div>

      {/* User Profile & Logout */}
      <div className="p-4 border-t border-gray-200 bg-gray-50">
        <div className="flex items-center gap-3 mb-4 px-2">
          <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center text-blue-700 font-bold border-2 border-white shadow-sm">
            {user?.name?.charAt(0) || 'U'}
          </div>
          <div className="overflow-hidden">
            <p className="text-sm font-semibold text-slate-700 truncate">{user?.name}</p>
            <p className="text-xs text-slate-500 truncate uppercase">{user?.role || 'STAF'}</p>
          </div>
        </div>
        
        <button
          onClick={() => logout()}
          className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium text-red-600 hover:bg-red-50 transition-colors"
        >
          <LogOut className="w-4 h-4" />
          Keluar
        </button>
      </div>
    </aside>
  );
}
