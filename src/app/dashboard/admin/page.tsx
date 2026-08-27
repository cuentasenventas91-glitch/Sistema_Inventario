'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import {
  Boxes,
  AlertTriangle,
  HelpCircle,
  Activity,
  Layers,
  ArrowUpRight,
  ArrowDownLeft,
  ChevronRight,
  Clock,
  Loader2,
  RefreshCw,
  ShieldCheck,
  CheckCircle2,
  Users,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';

interface InventoryItem {
  id: string;
  sku: string;
  name: string;
  stock: number;
  min_stock: number;
  unit: string;
  department_code: string;
}

interface RecentActivity {
  id: string;
  type: 'ENTRADA' | 'SALIDA' | 'SOLICITUD';
  item_name: string;
  quantity: number;
  unit: string;
  department_code: string;
  performed_by: string;
  timestamp: string;
}

const DEPARTMENTS = [
  { code: 'SOL', name: 'Línea Sólidos' },
  { code: 'LIQ', name: 'Línea Líquidos' },
  { code: 'SEM', name: 'Semisólidos' },
  { code: 'EST', name: 'Líquidos Estériles' },
  { code: 'CAL', name: 'Calidad' },
  { code: 'MANT', name: 'Mantenimiento' },
  { code: 'ALM', name: 'Almacén General' },
  { code: 'SIAHO', name: 'Seguridad / SIAHO' },
];

export default function GlobalAdminDashboardPage() {
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [pendingRequestsCount, setPendingRequestsCount] = useState<number>(0);
  const [recentActivities, setRecentActivities] = useState<RecentActivity[]>([]);
  const [totalUsersCount, setTotalUsersCount] = useState<number>(0);
  const [isLoading, setIsLoading] = useState(true);

  const supabase = createClient();

  const fetchDashboardData = useCallback(async () => {
    setIsLoading(true);
    try {
      // 1. Obtener todos los insumos de inventario
      const { data: inventoryData, error: invError } = await supabase
        .from('inventory_items')
        .select('id, sku, name, stock, min_stock, unit, department_code');

      if (invError) throw invError;
      setItems(
        (inventoryData || []).map((i) => ({
          ...i,
          stock: Number(i.stock),
          min_stock: Number(i.min_stock),
        }))
      );

      // 2. Obtener conteo de solicitudes pendientes
      const { count: reqCount, error: reqError } = await supabase
        .from('item_requests')
        .select('*', { count: 'exact', head: true })
        .eq('status', 'PENDIENTE');

      if (reqError) throw reqError;
      setPendingRequestsCount(reqCount || 0);

      // 3. Obtener conteo de usuarios registrados
      const { count: userCount, error: userError } = await supabase
        .from('profiles')
        .select('*', { count: 'exact', head: true });

      if (userError) throw userError;
      setTotalUsersCount(userCount || 0);

      // 4. Obtener últimos movimientos para el feed de actividad
      const { data: movData, error: movError } = await supabase
        .from('stock_movements')
        .select(`
          id,
          movement_type,
          quantity,
          department_code,
          created_at,
          inventory_items ( name, unit ),
          profiles ( full_name )
        `)
        .order('created_at', { ascending: false })
        .limit(6);

      if (movError) throw movError;

      if (movData) {
        const formattedActivities: RecentActivity[] = movData.map((m: any) => ({
          id: m.id,
          type: m.movement_type,
          item_name: m.inventory_items?.name || 'Insumo',
          quantity: Number(m.quantity),
          unit: m.inventory_items?.unit || 'Unidades',
          department_code: m.department_code,
          performed_by: m.profiles?.full_name || 'Usuario',
          timestamp: new Date(m.created_at).toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
          }),
        }));
        setRecentActivities(formattedActivities);
      }
    } catch (error) {
      console.error('Error al cargar datos del dashboard de admin:', error);
    } finally {
      setIsLoading(false);
    }
  }, [supabase]);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  // Métricas Consolidadas
  const totalItemsCount = items.length;
  const criticalItems = useMemo(
    () => items.filter((item) => item.stock <= item.min_stock),
    [items]
  );

  // Cálculo de Salud de Inventario por Departamento
  const deptStats = useMemo(() => {
    return DEPARTMENTS.map((dept) => {
      const deptItems = items.filter(
        (i) => i.department_code.toUpperCase() === dept.code
      );
      const total = deptItems.length;
      const critical = deptItems.filter((i) => i.stock <= i.min_stock).length;
      const healthy = total - critical;
      const healthPercent = total > 0 ? Math.round((healthy / total) * 100) : 100;

      return {
        ...dept,
        total,
        critical,
        healthy,
        healthPercent,
      };
    });
  }, [items]);

  return (
    <div className="p-6 space-y-6 bg-slate-950 min-h-screen">
      {/* Encabezado Principal */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-800 pb-5">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono font-semibold text-purple-400 uppercase tracking-wider mb-1">
            <ShieldCheck className="w-4 h-4" />
            <span>Control General de Operaciones</span>
          </div>
          <h1 className="text-2xl font-bold text-white tracking-tight">
            Panel Principal de Administración Global
          </h1>
          <p className="text-slate-400 text-sm mt-1">
            Consolidado estratégico de stock, nivel de riesgo y solicitudes operativas de COFASA S.A.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={fetchDashboardData}
            disabled={isLoading}
            className="flex items-center gap-2 px-3.5 py-2.5 bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-800 rounded-xl text-xs font-semibold transition cursor-pointer"
            title="Recargar Métricas"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            <span>Actualizar</span>
          </button>

          <Link
            href="/dashboard/area/all"
            className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-semibold rounded-xl text-xs shadow-lg shadow-blue-600/20 transition"
          >
            <Boxes className="w-4 h-4" />
            <span>Inventario Unificado</span>
          </Link>
        </div>
      </div>

      {/* KPI CARDS (RESUMEN EJECUTIVO) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Insumos */}
        <div className="p-5 bg-slate-900 border border-slate-800 rounded-2xl shadow-xl flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase">Catálogo Global</p>
            <p className="text-3xl font-bold text-white mt-1">{totalItemsCount}</p>
            <span className="text-[10px] text-slate-500 font-mono">Insumos activos</span>
          </div>
          <div className="p-3 bg-blue-500/10 text-blue-400 rounded-2xl border border-blue-500/20">
            <Boxes className="w-7 h-7" />
          </div>
        </div>

        {/* Alertas Críticas */}
        <div className="p-5 bg-slate-900 border border-slate-800 rounded-2xl shadow-xl flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase">Alertas de Stock</p>
            <p className="text-3xl font-bold text-red-400 mt-1">{criticalItems.length}</p>
            <span className="text-[10px] text-red-500/80 font-medium">Bajo stock mínimo</span>
          </div>
          <div className="p-3 bg-red-500/10 text-red-400 rounded-2xl border border-red-500/20">
            <AlertTriangle className="w-7 h-7" />
          </div>
        </div>

        {/* Solicitudes Pendientes */}
        <div className="p-5 bg-slate-900 border border-slate-800 rounded-2xl shadow-xl flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase">Requerimientos</p>
            <p className="text-3xl font-bold text-amber-400 mt-1">{pendingRequestsCount}</p>
            <span className="text-[10px] text-amber-500/80 font-medium">Pendientes de atención</span>
          </div>
          <div className="p-3 bg-amber-500/10 text-amber-400 rounded-2xl border border-amber-500/20">
            <HelpCircle className="w-7 h-7" />
          </div>
        </div>

        {/* Usuarios Registrados */}
        <div className="p-5 bg-slate-900 border border-slate-800 rounded-2xl shadow-xl flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase">Personal Activo</p>
            <p className="text-3xl font-bold text-purple-400 mt-1">{totalUsersCount}</p>
            <span className="text-[10px] text-purple-400/80 font-medium">Cuentas habilitadas</span>
          </div>
          <div className="p-3 bg-purple-500/10 text-purple-400 rounded-2xl border border-purple-500/20">
            <Users className="w-7 h-7" />
          </div>
        </div>
      </div>

      {/* SECCIÓN PRINCIPAL: ESTADO DE LÍNEAS + TABLA CRÍTICA */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Salud por Línea de Producción (2 Columnas) */}
        <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div className="flex items-center gap-2">
              <Layers className="w-5 h-5 text-blue-400" />
              <h2 className="text-base font-bold text-white">Salud Operativa por Departamento</h2>
            </div>
            <span className="text-xs text-slate-500 font-mono">8 Áreas Monitoreadas</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {deptStats.map((dept) => (
              <Link
                key={dept.code}
                href={`/dashboard/area/${dept.code.toLowerCase()}`}
                className="p-3.5 bg-slate-950 hover:bg-slate-800/60 border border-slate-800/80 rounded-xl transition group flex flex-col justify-between"
              >
                <div className="flex justify-between items-start mb-2">
                  <div>
                    <span className="text-xs font-bold text-white group-hover:text-blue-400 transition">
                      {dept.name}
                    </span>
                    <p className="text-[10px] text-slate-500 font-mono uppercase">{dept.code}</p>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-600 group-hover:text-blue-400 transition" />
                </div>

                {/* Barra de Progreso */}
                <div className="space-y-1">
                  <div className="flex justify-between items-center text-[10px]">
                    <span className="text-slate-400 font-medium">
                      {dept.healthy} / {dept.total} Insumos OK
                    </span>
                    <span
                      className={`font-mono font-bold ${
                        dept.critical > 0 ? 'text-amber-400' : 'text-emerald-400'
                      }`}
                    >
                      {dept.healthPercent}%
                    </span>
                  </div>

                  <div className="w-full bg-slate-800 rounded-full h-1.5 overflow-hidden">
                    <div
                      className={`h-full transition-all duration-500 ${
                        dept.healthPercent >= 90
                          ? 'bg-emerald-500'
                          : dept.healthPercent >= 70
                          ? 'bg-amber-500'
                          : 'bg-red-500'
                      }`}
                      style={{ width: `${dept.healthPercent}%` }}
                    />
                  </div>
                </div>

                {dept.critical > 0 && (
                  <p className="text-[10px] text-red-400 font-semibold mt-2 flex items-center gap-1">
                    <AlertTriangle className="w-3 h-3" />
                    {dept.critical} insumo(s) en nivel crítico
                  </p>
                )}
              </Link>
            ))}
          </div>
        </div>

        {/* Feed de Actividad Reciente (1 Columna) */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-4">
              <div className="flex items-center gap-2">
                <Activity className="w-5 h-5 text-blue-400" />
                <h2 className="text-base font-bold text-white">Últimos Movimientos</h2>
              </div>
              <Link
                href="/dashboard/admin/audit"
                className="text-xs font-semibold text-blue-400 hover:text-blue-300 transition flex items-center gap-1"
              >
                <span>Ver todo</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="space-y-3">
              {isLoading ? (
                <div className="py-12 text-center text-slate-500 text-xs flex justify-center items-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin text-blue-500" />
                  <span>Cargando actividad...</span>
                </div>
              ) : recentActivities.length === 0 ? (
                <p className="text-xs text-slate-500 text-center py-8">
                  No hay movimientos de stock recientes.
                </p>
              ) : (
                recentActivities.map((act) => (
                  <div
                    key={act.id}
                    className="p-3 bg-slate-950 border border-slate-800/80 rounded-xl flex items-center justify-between"
                  >
                    <div className="flex items-center gap-2.5">
                      <div
                        className={`p-1.5 rounded-lg border ${
                          act.type === 'ENTRADA'
                            ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                            : 'bg-red-500/10 text-red-400 border-red-500/20'
                        }`}
                      >
                        {act.type === 'ENTRADA' ? (
                          <ArrowDownLeft className="w-3.5 h-3.5" />
                        ) : (
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        )}
                      </div>
                      <div>
                        <p className="text-xs font-bold text-white truncate max-w-[140px]">
                          {act.item_name}
                        </p>
                        <span className="text-[10px] text-slate-500 font-mono">
                          {act.performed_by} ({act.department_code})
                        </span>
                      </div>
                    </div>

                    <div className="text-right">
                      <p
                        className={`text-xs font-bold font-mono ${
                          act.type === 'ENTRADA' ? 'text-emerald-400' : 'text-red-400'
                        }`}
                      >
                        {act.type === 'ENTRADA' ? '+' : '-'}
                        {act.quantity} {act.unit}
                      </p>
                      <span className="text-[9px] text-slate-500 font-mono flex items-center justify-end gap-1">
                        <Clock className="w-2.5 h-2.5" />
                        {act.timestamp}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <Link
            href="/dashboard/admin/audit"
            className="w-full mt-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-semibold transition text-center block"
          >
            Ir a Auditoría Completa
          </Link>
        </div>
      </div>

      {/* TABLA DE ATENCIÓN URGENTE: INSUMOS EN STOCK CRÍTICO */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-4">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-red-400" />
            <h2 className="text-base font-bold text-white">
              Insumos en Estado Crítico (Requieren Reabastecimiento)
            </h2>
          </div>
          <span className="text-xs font-mono font-bold px-2.5 py-1 bg-red-500/10 text-red-400 border border-red-500/20 rounded-full">
            {criticalItems.length} En Alarma
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-950/70 text-slate-400 uppercase text-xs border-b border-slate-800">
              <tr>
                <th className="py-3 px-4 font-semibold">Código / Insumo</th>
                <th className="py-3 px-4 font-semibold">Línea Asignada</th>
                <th className="py-3 px-4 font-semibold text-right">Stock Actual</th>
                <th className="py-3 px-4 font-semibold text-right">Stock Mínimo</th>
                <th className="py-3 px-4 font-semibold text-center">Acción</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {isLoading ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-slate-500 text-xs">
                    Cargando insumos críticos...
                  </td>
                </tr>
              ) : criticalItems.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-emerald-400 text-xs font-semibold">
                    <div className="flex items-center justify-center gap-2">
                      <CheckCircle2 className="w-4 h-4" />
                      <span>¡Excelente! Todos los insumos se encuentran por encima del stock mínimo.</span>
                    </div>
                  </td>
                </tr>
              ) : (
                criticalItems.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-800/40 transition">
                    <td className="py-3 px-4">
                      <p className="font-semibold text-white">{item.name}</p>
                      <p className="text-xs text-slate-500 font-mono">{item.sku}</p>
                    </td>

                    <td className="py-3 px-4">
                      <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-slate-800 text-blue-400 border border-slate-700">
                        {item.department_code}
                      </span>
                    </td>

                    <td className="py-3 px-4 text-right">
                      <span className="font-bold text-red-400 text-base">{item.stock}</span>
                      <span className="text-xs text-slate-500 ml-1">{item.unit}</span>
                    </td>

                    <td className="py-3 px-4 text-right text-xs text-slate-400 font-mono">
                      {item.min_stock} {item.unit}
                    </td>

                    <td className="py-3 px-4 text-center">
                      <Link
                        href={`/dashboard/area/${item.department_code.toLowerCase()}`}
                        className="px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-semibold transition inline-block shadow"
                      >
                        Gestionar Insumo
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}