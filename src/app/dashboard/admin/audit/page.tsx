'use client';

import { useState, useEffect, useMemo, useCallback } from 'react';
import {
  FileText,
  Search,
  Filter,
  ArrowDownLeft,
  ArrowUpRight,
  HelpCircle,
  Building2,
  User,
  Activity,
  TrendingUp,
  TrendingDown,
  Clock,
  Loader2,
  RefreshCw,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { ExportReportButton } from '@/components/inventory/export-report-button';
import { ExportInventoryItem } from '@/lib/export-utils';

export type AuditEventType = 'ENTRADA' | 'SALIDA' | 'SOLICITUD';

export interface AuditLogItem {
  id: string;
  type: AuditEventType;
  item_name: string;
  sku: string;
  quantity: number;
  unit: string;
  department_code: string;
  department_name: string;
  performed_by: string;
  user_role: string;
  timestamp: string;
  raw_date: Date;
  details: string;
}

const DEPARTMENTS = [
  { code: 'ALL', name: 'Todas las Líneas' },
  { code: 'SOL', name: 'Línea Sólidos' },
  { code: 'LIQ', name: 'Línea Líquidos' },
  { code: 'SEM', name: 'Semisólidos' },
  { code: 'EST', name: 'Líquidos Estériles' },
  { code: 'CAL', name: 'Calidad' },
  { code: 'MANT', name: 'Mantenimiento' },
  { code: 'ALM', name: 'Almacén General' },
  { code: 'SIAHO', name: 'Seguridad / SIAHO' },
];

const DEPARTMENT_NAMES: Record<string, string> = {
  sol: 'Línea Sólidos',
  liq: 'Línea Líquidos',
  sem: 'Semisólidos',
  est: 'Líquidos Estériles',
  cal: 'Control de Calidad',
  mant: 'Mantenimiento',
  alm: 'Almacén General',
  siaho: 'Seguridad / SIAHO',
};

export default function AuditHistoryPage() {
  const [logs, setLogs] = useState<AuditLogItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Filtros
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedType, setSelectedType] = useState<string>('ALL');
  const [selectedDept, setSelectedDept] = useState<string>('ALL');

  const supabase = createClient();

  // Cargar eventos reales de Auditoría desde Supabase
  const fetchAuditLogs = useCallback(async () => {
    setIsLoading(true);
    try {
      // 1. Consulta de Entradas y Salidas (stock_movements)
      const { data: movements, error: movError } = await supabase
        .from('stock_movements')
        .select(`
          id,
          movement_type,
          quantity,
          department_code,
          notes,
          created_at,
          inventory_items ( name, sku, unit ),
          profiles ( full_name, role )
        `)
        .order('created_at', { ascending: false });

      if (movError) throw movError;

      // 2. Consulta de Solicitudes (item_requests)
      const { data: requests, error: reqError } = await supabase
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
          profiles ( full_name, role )
        `)
        .order('created_at', { ascending: false });

      if (reqError) throw reqError;

      // Formatear movimientos
      const formattedMovements: AuditLogItem[] = (movements || []).map((m: any) => {
        const createdDate = new Date(m.created_at);
        return {
          id: m.id,
          type: m.movement_type as AuditEventType,
          item_name: m.inventory_items?.name || 'Insumo General',
          sku: m.inventory_items?.sku || 'N/A',
          quantity: Number(m.quantity),
          unit: m.inventory_items?.unit || 'Unidades',
          department_code: m.department_code,
          department_name: DEPARTMENT_NAMES[m.department_code.toLowerCase()] || m.department_code,
          performed_by: m.profiles?.full_name || 'Usuario del Sistema',
          user_role: m.profiles?.role || 'OPERATOR',
          timestamp: createdDate.toLocaleString([], {
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit',
          }),
          raw_date: createdDate,
          details: m.notes || 'Sin observaciones registradas',
        };
      });

      // Formatear solicitudes
      const formattedRequests: AuditLogItem[] = (requests || []).map((r: any) => {
        const createdDate = new Date(r.created_at);
        return {
          id: r.id,
          type: 'SOLICITUD',
          item_name: r.item_name,
          sku: `REQ-${r.status}`,
          quantity: Number(r.quantity),
          unit: r.unit,
          department_code: r.department_code,
          department_name: DEPARTMENT_NAMES[r.department_code.toLowerCase()] || r.department_code,
          performed_by: r.profiles?.full_name || 'Operador de Planta',
          user_role: r.profiles?.role || 'OPERATOR',
          timestamp: createdDate.toLocaleString([], {
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit',
          }),
          raw_date: createdDate,
          details: `Urgencia: ${r.urgency} | Estado: ${r.status}${r.reason ? ` — "${r.reason}"` : ''}`,
        };
      });

      // Combinar y ordenar cronológicamente
      const combinedLogs = [...formattedMovements, ...formattedRequests].sort(
        (a, b) => b.raw_date.getTime() - a.raw_date.getTime()
      );

      setLogs(combinedLogs);
    } catch (error) {
      console.error('Error al cargar historial de auditoría desde Supabase:', error);
    } finally {
      setIsLoading(false);
    }
  }, [supabase]);

  useEffect(() => {
    fetchAuditLogs();
  }, [fetchAuditLogs]);

  // Filtrado dinámico
  const filteredLogs = useMemo(() => {
    return logs.filter((log) => {
      if (selectedType !== 'ALL' && log.type !== selectedType) return false;
      if (selectedDept !== 'ALL' && log.department_code !== selectedDept) return false;

      const query = searchTerm.toLowerCase();
      return (
        log.item_name.toLowerCase().includes(query) ||
        log.sku.toLowerCase().includes(query) ||
        log.performed_by.toLowerCase().includes(query) ||
        log.details.toLowerCase().includes(query)
      );
    });
  }, [logs, searchTerm, selectedType, selectedDept]);

  // Adaptación de los registros filtrados al formato de exportación
  const exportableItems: ExportInventoryItem[] = useMemo(() => {
    return filteredLogs.map((log) => ({
      sku: log.sku,
      name: `[${log.type}] ${log.item_name}`,
      stock: log.quantity,
      min_stock: 0,
      unit: log.unit,
      lot: log.performed_by,
      expiration: log.timestamp,
      department_code: log.department_code,
      department_name: log.department_name,
    }));
  }, [filteredLogs]);

  // Contadores para métricas
  const totalEntradas = logs.filter((l) => l.type === 'ENTRADA').length;
  const totalSalidas = logs.filter((l) => l.type === 'SALIDA').length;
  const totalSolicitudes = logs.filter((l) => l.type === 'SOLICITUD').length;

  return (
    <div className="p-6 space-y-6 bg-slate-950 min-h-screen">
      {/* Encabezado */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-800 pb-5">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono font-semibold text-blue-400 uppercase tracking-wider mb-1">
            <FileText className="w-4 h-4" />
            <span>Seguridad y Trazabilidad</span>
          </div>
          <h1 className="text-2xl font-bold text-white tracking-tight">
            Historial de Auditoría Global
          </h1>
          <p className="text-slate-400 text-sm mt-1">
            Registro inalterable de entradas, salidas y peticiones consultadas en tiempo real desde Supabase.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={fetchAuditLogs}
            disabled={isLoading}
            className="flex items-center gap-2 px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-xl text-xs font-semibold transition cursor-pointer"
            title="Recargar datos"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            <span>Actualizar</span>
          </button>
          <ExportReportButton items={exportableItems} titleName="AUDITORIA_GLOBAL" />
        </div>
      </div>

      {/* Tarjetas de Métricas Rápidas */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 bg-slate-900 border border-slate-800 rounded-2xl shadow-md">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-semibold uppercase">Total Eventos</span>
            <Activity className="w-4 h-4 text-blue-400" />
          </div>
          <p className="text-2xl font-bold text-white">{logs.length}</p>
          <span className="text-[10px] text-slate-500 font-mono">Registros en Supabase</span>
        </div>

        <div className="p-4 bg-slate-900 border border-slate-800 rounded-2xl shadow-md">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-semibold uppercase text-emerald-400">Entradas</span>
            <TrendingUp className="w-4 h-4 text-emerald-400" />
          </div>
          <p className="text-2xl font-bold text-emerald-400">{totalEntradas}</p>
          <span className="text-[10px] text-slate-500 font-mono">Ingresos de inventario</span>
        </div>

        <div className="p-4 bg-slate-900 border border-slate-800 rounded-2xl shadow-md">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-semibold uppercase text-red-400">Salidas</span>
            <TrendingDown className="w-4 h-4 text-red-400" />
          </div>
          <p className="text-2xl font-bold text-red-400">{totalSalidas}</p>
          <span className="text-[10px] text-slate-500 font-mono">Despachos de material</span>
        </div>

        <div className="p-4 bg-slate-900 border border-slate-800 rounded-2xl shadow-md">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-semibold uppercase text-amber-400">Solicitudes</span>
            <HelpCircle className="w-4 h-4 text-amber-400" />
          </div>
          <p className="text-2xl font-bold text-amber-400">{totalSolicitudes}</p>
          <span className="text-[10px] text-slate-500 font-mono">Peticiones de planta</span>
        </div>
      </div>

      {/* Barra de Filtros */}
      <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 absolute left-3.5 top-3 text-slate-500" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Buscar por insumo, usuario o detalle..."
            className="w-full pl-10 pr-4 py-2 bg-slate-900 border border-slate-800 rounded-xl text-white placeholder-slate-500 text-xs focus:outline-none focus:border-blue-500 transition"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
          {/* Tipo de Evento */}
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-slate-400 shrink-0" />
            <select
              value={selectedType}
              onChange={(e) => setSelectedType(e.target.value)}
              className="px-3 py-2 bg-slate-900 border border-slate-800 rounded-xl text-white text-xs focus:outline-none focus:border-blue-500 transition"
            >
              <option value="ALL">Todos los Eventos</option>
              <option value="ENTRADA">Entradas (+)</option>
              <option value="SALIDA">Salidas (-)</option>
              <option value="SOLICITUD">Solicitudes (?)</option>
            </select>
          </div>

          {/* Departamento */}
          <select
            value={selectedDept}
            onChange={(e) => setSelectedDept(e.target.value)}
            className="px-3 py-2 bg-slate-900 border border-slate-800 rounded-xl text-white text-xs focus:outline-none focus:border-blue-500 transition"
          >
            {DEPARTMENTS.map((d) => (
              <option key={d.code} value={d.code}>
                {d.name} ({d.code})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Tabla de Auditoría */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-950/70 text-slate-400 uppercase text-xs border-b border-slate-800">
              <tr>
                <th className="py-4 px-6 font-semibold">Tipo</th>
                <th className="py-4 px-6 font-semibold">Insumo / Código</th>
                <th className="py-4 px-6 font-semibold">Departamento</th>
                <th className="py-4 px-6 font-semibold text-right">Cantidad</th>
                <th className="py-4 px-6 font-semibold">Usuario Responsable</th>
                <th className="py-4 px-6 font-semibold">Fecha / Observaciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-500 text-xs">
                    <div className="flex items-center justify-center gap-2">
                      <Loader2 className="w-4 h-4 animate-spin text-blue-500" />
                      <span>Cargando registros de auditoría desde Supabase...</span>
                    </div>
                  </td>
                </tr>
              ) : filteredLogs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-500 text-sm">
                    No se encontraron registros de auditoría que coincidan con los filtros.
                  </td>
                </tr>
              ) : (
                filteredLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-800/40 transition">
                    <td className="py-4 px-6">
                      {log.type === 'ENTRADA' && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                          <ArrowDownLeft className="w-3 h-3" /> ENTRADA
                        </span>
                      )}
                      {log.type === 'SALIDA' && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-red-500/10 text-red-400 border border-red-500/20">
                          <ArrowUpRight className="w-3 h-3" /> SALIDA
                        </span>
                      )}
                      {log.type === 'SOLICITUD' && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-amber-500/10 text-amber-400 border border-amber-500/20">
                          <HelpCircle className="w-3 h-3" /> SOLICITUD
                        </span>
                      )}
                    </td>

                    <td className="py-4 px-6">
                      <p className="font-semibold text-white">{log.item_name}</p>
                      <p className="text-xs text-slate-500 font-mono">{log.sku}</p>
                    </td>

                    <td className="py-4 px-6 text-xs text-slate-300">
                      <div className="flex items-center gap-1.5">
                        <Building2 className="w-3.5 h-3.5 text-slate-500" />
                        <span>{log.department_name}</span>
                        <span className="text-[10px] font-mono px-1.5 py-0.5 bg-slate-950 text-slate-400 rounded border border-slate-800">
                          {log.department_code}
                        </span>
                      </div>
                    </td>

                    <td className="py-4 px-6 text-right">
                      <span
                        className={`font-bold text-sm ${
                          log.type === 'ENTRADA'
                            ? 'text-emerald-400'
                            : log.type === 'SALIDA'
                            ? 'text-red-400'
                            : 'text-amber-400'
                        }`}
                      >
                        {log.type === 'ENTRADA' ? '+' : log.type === 'SALIDA' ? '-' : ''}
                        {log.quantity}
                      </span>
                      <span className="text-xs text-slate-500 ml-1">{log.unit}</span>
                    </td>

                    <td className="py-4 px-6 text-xs text-slate-300">
                      <div className="flex items-center gap-1.5">
                        <User className="w-3.5 h-3.5 text-slate-500" />
                        <span className="font-medium text-white">{log.performed_by}</span>
                      </div>
                      <span className="text-[10px] text-slate-500 font-mono">{log.user_role}</span>
                    </td>

                    <td className="py-4 px-6 text-xs text-slate-300">
                      <div className="flex items-center gap-1 text-slate-400 font-mono text-[11px] mb-0.5">
                        <Clock className="w-3 h-3" />
                        <span>{log.timestamp}</span>
                      </div>
                      <p className="text-slate-400 text-[11px] truncate max-w-xs" title={log.details}>
                        {log.details}
                      </p>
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