'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Building2,
  LayoutDashboard,
  Users,
  LogOut,
  X,
  ShieldCheck,
  ChevronRight,
  Layers,
  FileText,
  Boxes,
  UserCheck,
} from 'lucide-react';
import { logoutAction } from '@/app/actions/auth';

export type UserRole = 'SUPER_ADMIN' | 'AREA_ADMIN' | 'OPERATOR';

interface DepartmentItem {
  code: string;
  name: string;
  adminOnly?: boolean;
}

const DEPARTMENTS: DepartmentItem[] = [
  { code: 'ALL', name: 'Línea General (Todas)', adminOnly: true },
  { code: 'SOL', name: 'Línea Sólidos' },
  { code: 'LIQ', name: 'Línea Líquidos' },
  { code: 'SEM', name: 'Semisólidos' },
  { code: 'EST', name: 'Líquidos Estériles' },
  { code: 'CAL', name: 'Calidad' },
  { code: 'MANT', name: 'Mantenimiento' },
  { code: 'ALM', name: 'Almacén General' },
  { code: 'SIAHO', name: 'Seguridad / SIAHO' },
];

interface SidebarProps {
  userRole?: UserRole;
  userDepartment?: string;
  isOpen?: boolean;
  onClose?: () => void;
}

export function Sidebar({
  userRole = 'SUPER_ADMIN',
  userDepartment = 'SOL',
  isOpen = true,
  onClose,
}: SidebarProps) {
  const pathname = usePathname();
  const [showDepartments, setShowDepartments] = useState(true);

  const isSuperAdmin = userRole === 'SUPER_ADMIN';

  const visibleDepartments = isSuperAdmin
    ? DEPARTMENTS
    : DEPARTMENTS.filter(
        (d) => d.code === userDepartment.toUpperCase() && !d.adminOnly
      );

  return (
    <>
      {/* Fondo oscuro al abrir en móviles */}
      {isOpen && (
        <div
          onClick={onClose}
          className="lg:hidden fixed inset-0 z-40 bg-slate-950/80 backdrop-blur-sm transition-opacity"
        />
      )}

      {/* Menú Lateral */}
      <aside
        className={`fixed top-0 left-0 z-50 h-screen w-64 bg-slate-900 border-r border-slate-800 flex flex-col justify-between transition-transform duration-300 ease-in-out ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex-1 overflow-y-auto px-4 py-6 scrollbar-thin scrollbar-thumb-slate-800">
          
          {/* Header del Sidebar */}
          <div className="flex items-center justify-between px-2 mb-8">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-600/10 border border-blue-500/20 text-blue-400 rounded-xl">
                <Building2 className="w-6 h-6" />
              </div>
              <div>
                <h2 className="text-base font-bold text-white tracking-wide leading-none">
                  COFASA S.A.
                </h2>
                <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
                  Control de Inventario
                </span>
              </div>
            </div>

            {onClose && (
              <button
                onClick={onClose}
                className="p-1.5 text-slate-400 hover:text-white bg-slate-800 rounded-lg border border-slate-700 transition"
                title="Cerrar Menú"
              >
                <X className="w-5 h-5" />
              </button>
            )}
          </div>

          {/* Administración Global */}
          {isSuperAdmin && (
            <div className="space-y-1 mb-6">
              <p className="px-3 text-[10px] font-semibold text-slate-500 uppercase tracking-wider mb-2">
                Administración Global
              </p>

              <Link
                href="/dashboard/admin"
                onClick={onClose}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold transition ${
                  pathname === '/dashboard/admin'
                    ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/20'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
                }`}
              >
                <LayoutDashboard className="w-4 h-4" />
                <span>Panel Principal</span>
              </Link>

              <Link
                href="/dashboard/admin/users"
                onClick={onClose}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold transition ${
                  pathname === '/dashboard/admin/users'
                    ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/20'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
                }`}
              >
                <Users className="w-4 h-4" />
                <span>Gestión de Usuarios</span>
              </Link>

              <Link
                href="/dashboard/admin/audit"
                onClick={onClose}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold transition ${
                  pathname === '/dashboard/admin/audit'
                    ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/20'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
                }`}
              >
                <FileText className="w-4 h-4" />
                <span>Auditoría Global</span>
              </Link>
            </div>
          )}

          {/* Módulos de Áreas */}
          <div className="space-y-1">
            <button
              onClick={() => setShowDepartments(!showDepartments)}
              className="w-full flex items-center justify-between px-3 text-[10px] font-semibold text-slate-500 uppercase tracking-wider mb-2 hover:text-slate-300"
            >
              <span>{isSuperAdmin ? 'Departamentos' : 'Área de Trabajo'}</span>
              <ChevronRight
                className={`w-3.5 h-3.5 transition-transform ${
                  showDepartments ? 'rotate-90' : ''
                }`}
              />
            </button>

            {showDepartments && (
              <div className="space-y-1 pl-1">
                {visibleDepartments.map((dept) => {
                  const href = `/dashboard/area/${dept.code.toLowerCase()}`;
                  const isActive = pathname.startsWith(href);
                  const isAll = dept.code === 'ALL';
                  return (
                    <Link
                      key={dept.code}
                      href={href}
                      onClick={onClose}
                      className={`flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium transition ${
                        isActive
                          ? 'bg-blue-600/20 text-blue-400 font-semibold border border-blue-500/30'
                          : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/40'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        {isAll ? (
                          <Boxes className="w-3.5 h-3.5 text-blue-400" />
                        ) : (
                          <Layers className="w-3.5 h-3.5 text-slate-500" />
                        )}
                        <span className={`truncate ${isAll ? 'font-bold text-white' : ''}`}>
                          {dept.name}
                        </span>
                      </div>
                      <span className="text-[10px] font-mono px-1.5 py-0.5 bg-slate-950 text-slate-400 rounded border border-slate-800">
                        {dept.code}
                      </span>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Perfil del Usuario */}
        <div className="p-4 border-t border-slate-800 bg-slate-950/50">
          <div className="flex items-center gap-2.5 mb-3 px-1">
            <div
              className={`p-2 rounded-lg border shrink-0 ${
                isSuperAdmin
                  ? 'bg-purple-500/10 text-purple-400 border-purple-500/20'
                  : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
              }`}
            >
              {isSuperAdmin ? <ShieldCheck className="w-4 h-4" /> : <UserCheck className="w-4 h-4" />}
            </div>
            <div className="truncate">
              <p className="text-xs font-semibold text-white truncate">
                {isSuperAdmin ? 'Admin General' : 'Operador / Trabajador'}
              </p>
              <p className="text-[10px] text-slate-400 truncate font-mono">{userRole}</p>
            </div>
          </div>

          <form action={logoutAction}>
            <button
              type="submit"
              className="w-full flex items-center justify-center gap-2 py-2 px-3 bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 rounded-xl text-xs font-semibold transition cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Cerrar Sesión</span>
            </button>
          </form>
        </div>
      </aside>
    </>
  );
}