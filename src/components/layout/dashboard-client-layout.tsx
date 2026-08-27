'use client';

import { useState } from 'react';
import { Menu, Building2 } from 'lucide-react';
import { Sidebar, UserRole } from './sidebar';
import { NotificationDropdown } from '../notifications/notification-dropdown';

interface DashboardClientLayoutProps {
  children: React.ReactNode;
  userRole: UserRole;
  userDept: string;
  userName: string;
}

export function DashboardClientLayout({
  children,
  userRole,
  userDept,
  userName,
}: DashboardClientLayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(true);

  const isAdmin = userRole === 'SUPER_ADMIN' || userRole === 'AREA_ADMIN';

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      {/* Header Superior */}
      <header className="sticky top-0 z-30 h-16 bg-slate-900/95 backdrop-blur-md border-b border-slate-800 px-4 sm:px-6 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="flex items-center gap-2 px-3 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-semibold shadow-lg shadow-blue-600/20 transition cursor-pointer"
          >
            <Menu className="w-4 h-4" />
            <span>Menú</span>
          </button>

          <div className="hidden sm:flex items-center gap-2 text-slate-400 text-xs font-semibold">
            <Building2 className="w-4 h-4 text-blue-400" />
            <span>COFASA S.A. — Sistema de Control de Inventario</span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {/* Notificaciones conectadas a Supabase */}
          {isAdmin && (
            <NotificationDropdown
              departmentCode={userRole === 'AREA_ADMIN' ? userDept : 'ALL'}
            />
          )}
          <div className="h-6 w-px bg-slate-800" />
          <div className="text-right">
            <p className="text-xs font-semibold text-white">{userName}</p>
            <p className="text-[10px] text-slate-400 font-mono uppercase">
              {userRole} ({userDept})
            </p>
          </div>
        </div>
      </header>

      {/* Área Principal con Sidebar */}
      <div className="flex-1 flex relative">
        <Sidebar
          isOpen={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
          userRole={userRole}
          userDepartment={userDept}
        />

        <main
          className={`flex-1 min-w-0 transition-all duration-300 ${
            sidebarOpen ? 'lg:pl-64' : 'pl-0'
          }`}
        >
          <div className="max-w-7xl mx-auto">{children}</div>
        </main>
      </div>
    </div>
  );
}