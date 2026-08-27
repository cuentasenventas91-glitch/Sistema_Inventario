'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { Bell, Clock, PackagePlus, X, Loader2, AlertCircle } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';

export interface ItemRequestNotification {
  id: string;
  item_name: string;
  quantity: number;
  unit: string;
  department_code: string;
  requested_by: string;
  urgency: 'ALTA' | 'MEDIA' | 'BAJA';
  reason: string;
  created_at: string;
  status: 'PENDIENTE' | 'APROBADO' | 'RECHAZADO';
}

interface NotificationDropdownProps {
  departmentCode?: string;
  onApproveAndRegister?: (notification: ItemRequestNotification) => void;
}

export function NotificationDropdown({
  departmentCode,
  onApproveAndRegister,
}: NotificationDropdownProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [notifications, setNotifications] = useState<ItemRequestNotification[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const supabase = createClient();

  // 1. Cargar solicitudes pendientes desde la base de datos Supabase
  const fetchNotifications = useCallback(async () => {
    try {
      let query = supabase
        .from('item_requests')
        .select(`
          id,
          item_name,
          quantity,
          unit,
          urgency,
          reason,
          status,
          department_code,
          created_at,
          profiles ( full_name )
        `)
        .eq('status', 'PENDIENTE');

      if (departmentCode && departmentCode.toUpperCase() !== 'ALL') {
        query = query.eq('department_code', departmentCode.toUpperCase());
      }

      const { data, error } = await query.order('created_at', { ascending: false });

      if (error) throw error;

      if (data) {
        const formatted: ItemRequestNotification[] = data.map((item: any) => ({
          id: item.id,
          item_name: item.item_name,
          quantity: Number(item.quantity),
          unit: item.unit,
          department_code: item.department_code,
          requested_by: item.profiles?.full_name || 'Operador de Planta',
          urgency: item.urgency,
          reason: item.reason || '',
          created_at: new Date(item.created_at).toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
          }),
          status: item.status,
        }));
        setNotifications(formatted);
      }
    } catch (err) {
      console.error('Error al cargar notificaciones en Supabase:', err);
    } finally {
      setIsLoading(false);
    }
  }, [supabase, departmentCode]);

  // 2. Suscripción en Tiempo Real con Supabase Realtime
  useEffect(() => {
    fetchNotifications();

    const channel = supabase
      .channel('realtime_item_requests')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'item_requests',
        },
        () => {
          fetchNotifications();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [supabase, fetchNotifications]);

  // Detectar clic fuera para cerrar el menú
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Descartar/Rechazar solicitud en Supabase
  const handleDismiss = async (id: string) => {
    try {
      const { error } = await supabase
        .from('item_requests')
        .update({ status: 'RECHAZADO', updated_at: new Date().toISOString() })
        .eq('id', id);

      if (error) throw error;
      setNotifications((prev) => prev.filter((n) => n.id !== id));
    } catch (err: any) {
      alert('Error al descartar la solicitud: ' + err.message);
    }
  };

  const unreadCount = notifications.length;

  return (
    <div className="relative inline-block text-left" ref={dropdownRef}>
      {/* Botón Campana con contador en vivo */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="relative p-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-xl transition focus:outline-none cursor-pointer"
        title="Notificaciones de Solicitudes"
      >
        <Bell className="w-5 h-5" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-red-600 text-[10px] font-bold text-white shadow-md animate-pulse">
            {unreadCount}
          </span>
        )}
      </button>

      {/* Menú Desplegable */}
      {isOpen && (
        <div className="absolute right-0 mt-3 w-80 sm:w-96 bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl z-50 overflow-hidden animate-in fade-in duration-200">
          {/* Header del Menú */}
          <div className="flex items-center justify-between p-4 border-b border-slate-800 bg-slate-950/50">
            <div className="flex items-center gap-2">
              <Bell className="w-4 h-4 text-blue-400" />
              <h3 className="text-xs font-bold text-white uppercase tracking-wider">
                Solicitudes Pendientes
              </h3>
            </div>
            <span className="text-[10px] font-mono px-2 py-0.5 bg-blue-500/10 text-blue-400 border border-blue-500/20 rounded-full font-semibold">
              {unreadCount} En cola
            </span>
          </div>

          {/* Contenido / Lista de Notificaciones */}
          <div className="max-h-96 overflow-y-auto divide-y divide-slate-800/80 scrollbar-thin scrollbar-thumb-slate-800">
            {isLoading ? (
              <div className="p-8 text-center text-slate-500 text-xs flex items-center justify-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin text-blue-500" />
                <span>Cargando en tiempo real...</span>
              </div>
            ) : notifications.length === 0 ? (
              <div className="p-8 text-center text-slate-500 text-xs">
                No hay solicitudes de insumos pendientes.
              </div>
            ) : (
              notifications.map((n) => (
                <div key={n.id} className="p-4 bg-slate-900 hover:bg-slate-800/50 transition">
                  <div className="flex justify-between items-start gap-2 mb-1">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 bg-slate-800 text-blue-400 border border-slate-700 rounded">
                        {n.department_code}
                      </span>
                      <span
                        className={`text-[9px] font-bold uppercase px-1.5 py-0.5 rounded ${
                          n.urgency === 'ALTA'
                            ? 'bg-red-500/10 text-red-400 border border-red-500/20'
                            : n.urgency === 'MEDIA'
                            ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                            : 'bg-blue-500/10 text-blue-400 border border-blue-500/20'
                        }`}
                      >
                        Urgencia {n.urgency}
                      </span>
                    </div>

                    <button
                      onClick={() => handleDismiss(n.id)}
                      className="text-slate-500 hover:text-slate-300 p-0.5 rounded cursor-pointer"
                      title="Rechazar / Descartar"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <p className="text-xs font-bold text-white mt-1">{n.item_name}</p>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Requerido:{' '}
                    <span className="text-slate-200 font-semibold">
                      {n.quantity} {n.unit}
                    </span>{' '}
                    • Solicitó: <span className="text-slate-300">{n.requested_by}</span>
                  </p>

                  {n.reason && (
                    <p className="text-[11px] text-slate-400 italic mt-1 bg-slate-950/60 p-2 rounded-lg border border-slate-800/60">
                      "{n.reason}"
                    </p>
                  )}

                  <div className="flex items-center justify-between text-[10px] text-slate-500 mt-3 pt-2 border-t border-slate-800/40">
                    <span className="flex items-center gap-1 font-mono">
                      <Clock className="w-3 h-3" />
                      {n.created_at}
                    </span>

                    {onApproveAndRegister && (
                      <button
                        onClick={() => {
                          onApproveAndRegister(n);
                          setIsOpen(false);
                        }}
                        className="flex items-center gap-1 px-2.5 py-1 bg-blue-600 hover:bg-blue-500 text-white rounded-md font-semibold text-[10px] shadow transition cursor-pointer"
                      >
                        <PackagePlus className="w-3 h-3" />
                        <span>Registrar en Inventario</span>
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}