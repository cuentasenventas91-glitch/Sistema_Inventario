'use client';

import { use, useState, useEffect, useCallback } from 'react';
import {
  Plus,
  ArrowUpRight,
  ArrowDownLeft,
  Search,
  Building2,
  HelpCircle,
  Eye,
  AlertTriangle,
  Boxes,
  Clock,
  Loader2,
  Filter,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { StockMovementModal, StockItem } from '@/components/inventory/stock-movement-modal';
import { AddItemModal, NewItemData } from '@/components/inventory/add-item-modal';
import { ExportReportButton } from '@/components/inventory/export-report-button';
import { RequestItemModal, RequestFormData } from '@/components/inventory/request-item-modal';
import { UserRole } from '@/components/layout/sidebar';

interface PageProps {
  params: Promise<{ code: string }>;
}

interface InventoryItem extends StockItem {
  min_stock: number;
  lot: string;
  expiration: string;
  department_code: string;
  department_name: string;
}

interface AreaRequestItem {
  id: string;
  item_name: string;
  quantity: number;
  unit: string;
  requested_by: string;
  urgency: 'ALTA' | 'MEDIA' | 'BAJA';
  reason: string;
  created_at: string;
}

const DEPARTMENT_NAMES: Record<string, string> = {
  all: 'Vista General Empresarial (Todas las Líneas)',
  sol: 'Línea de Producción Sólidos',
  liq: 'Línea de Producción Líquidos',
  sem: 'Línea de Producción Semisólidos',
  est: 'Línea de Líquidos Estériles',
  cal: 'Control y Aseguramiento de Calidad',
  mant: 'Mantenimiento e Ingeniería',
  alm: 'Almacén General y Logística',
  siaho: 'Seguridad Industrial e Higiene (SIAHO)',
};

export default function AreaInventoryPage({ params }: PageProps) {
  const { code } = use(params);
  const deptCode = code.toLowerCase();
  const isAllLines = deptCode === 'all';
  const deptName = DEPARTMENT_NAMES[deptCode] || `Departamento ${code.toUpperCase()}`;

  const supabase = createClient();

  // Estados de Usuario y Permisos
  const [userRole, setUserRole] = useState<UserRole>('OPERATOR');
  const [userId, setUserId] = useState<string | null>(null);
  const [loadingUser, setLoadingUser] = useState(true);

  // Estados de Datos de Supabase
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [areaRequests, setAreaRequests] = useState<AreaRequestItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Estados de Filtros y Búsqueda
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedFilterDept, setSelectedFilterDept] = useState('ALL');

  // Modales
  const [selectedItem, setSelectedItem] = useState<StockItem | null>(null);
  const [modalType, setModalType] = useState<'ENTRADA' | 'SALIDA'>('ENTRADA');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isRequestModalOpen, setIsRequestModalOpen] = useState(false);

  const isAdmin = userRole === 'SUPER_ADMIN' || userRole === 'AREA_ADMIN';

  // 1. Cargar Perfil de Usuario desde Supabase Auth
  useEffect(() => {
    async function loadUserProfile() {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (user) {
          setUserId(user.id);
          const { data: profile } = await supabase
            .from('profiles')
            .select('role')
            .eq('id', user.id)
            .single();

          if (profile?.role) {
            setUserRole(profile.role as UserRole);
          }
        }
      } catch (err) {
        console.error('Error al cargar perfil:', err);
      } finally {
        setLoadingUser(false);
      }
    }
    loadUserProfile();
  }, [supabase]);

  // 2. Cargar Insumos desde Supabase (inventory_items)
  const fetchInventory = useCallback(async () => {
    setIsLoading(true);
    try {
      let query = supabase.from('inventory_items').select('*');

      if (!isAllLines) {
        query = query.eq('department_code', code.toUpperCase());
      }

      const { data, error } = await query.order('created_at', { ascending: false });

      if (error) throw error;

      if (data) {
        const formattedItems: InventoryItem[] = data.map((item) => ({
          id: item.id,
          sku: item.sku,
          name: item.name,
          stock: Number(item.stock),
          min_stock: Number(item.min_stock),
          unit: item.unit,
          lot: item.lot,
          expiration: item.expiration_date || 'N/A',
          department_code: item.department_code,
          department_name: DEPARTMENT_NAMES[item.department_code.toLowerCase()] || item.department_code,
        }));
        setItems(formattedItems);
      }
    } catch (error) {
      console.error('Error cargando inventario de Supabase:', error);
    } finally {
      setIsLoading(false);
    }
  }, [supabase, code, isAllLines]);

  // 3. Cargar Solicitudes Pendientes desde Supabase (item_requests)
  const fetchRequests = useCallback(async () => {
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
          created_at,
          profiles ( full_name )
        `)
        .eq('status', 'PENDIENTE');

      if (!isAllLines) {
        query = query.eq('department_code', code.toUpperCase());
      }

      const { data, error } = await query.order('created_at', { ascending: false });

      if (error) throw error;

      if (data) {
        const formattedRequests: AreaRequestItem[] = data.map((req: any) => ({
          id: req.id,
          item_name: req.item_name,
          quantity: Number(req.quantity),
          unit: req.unit,
          requested_by: req.profiles?.full_name || 'Operador de Planta',
          urgency: req.urgency,
          reason: req.reason || '',
          created_at: new Date(req.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        }));
        setAreaRequests(formattedRequests);
      }
    } catch (error) {
      console.error('Error cargando solicitudes de Supabase:', error);
    }
  }, [supabase, code, isAllLines]);

  useEffect(() => {
    fetchInventory();
    fetchRequests();
  }, [fetchInventory, fetchRequests]);

  // Filtrado dinámico de insumos
  const filteredItems = items.filter((item) => {
    if (isAllLines && selectedFilterDept !== 'ALL' && item.department_code !== selectedFilterDept) {
      return false;
    }
    return (
      item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.sku.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.lot.toLowerCase().includes(searchTerm.toLowerCase())
    );
  });

  // Métricas del Dashboard de Área
  const totalStockItems = items.length;
  const lowStockItems = items.filter((i) => i.stock <= i.min_stock);
  const pendingRequestsCount = areaRequests.length;

  const openMovementModal = (item: StockItem, type: 'ENTRADA' | 'SALIDA') => {
    if (!isAdmin) return;
    setSelectedItem(item);
    setModalType(type);
  };

  // Guardar Nuevo Insumo en Supabase
  const handleAddNewItem = async (newItem: NewItemData) => {
    try {
      const { error } = await supabase.from('inventory_items').insert({
        sku: newItem.sku,
        name: newItem.name,
        stock: newItem.initial_stock,
        min_stock: newItem.min_stock,
        unit: newItem.unit_of_measure,
        lot: newItem.lot,
        expiration_date: newItem.expiration_date,
        department_code: isAllLines ? 'SOL' : code.toUpperCase(),
      });

      if (error) throw error;

      fetchInventory();
      setIsAddModalOpen(false);
    } catch (err: any) {
      alert('Error al guardar el insumo en Supabase: ' + err.message);
    }
  };

  // Crear Solicitud de Insumo en Supabase
  const handleRequestSubmit = async (data: RequestFormData) => {
    try {
      if (!userId) {
        alert('Debe tener una sesión activa para solicitar insumos.');
        return;
      }

      const { error } = await supabase.from('item_requests').insert({
        item_name: data.item_name,
        quantity: data.quantity,
        unit: data.unit,
        urgency: data.urgency,
        reason: data.reason,
        requested_by: userId,
        department_code: code.toUpperCase(),
        status: 'PENDIENTE',
      });

      if (error) throw error;

      alert(`Solicitud para "${data.item_name}" enviada exitosamente al Administrador.`);
      fetchRequests();
      setIsRequestModalOpen(false);
    } catch (err: any) {
      alert('Error al enviar la solicitud: ' + err.message);
    }
  };

  // Aprobar Solicitud en Supabase
  const handleApproveRequest = async (reqId: string) => {
    try {
      const { error } = await supabase
        .from('item_requests')
        .update({ status: 'APROBADO', updated_at: new Date().toISOString() })
        .eq('id', reqId);

      if (error) throw error;

      fetchRequests();
      setIsAddModalOpen(true);
    } catch (err: any) {
      alert('Error al procesar la solicitud: ' + err.message);
    }
  };

  if (loadingUser) {
    return (
      <div className="p-12 flex items-center justify-center text-slate-400 gap-3">
        <Loader2 className="w-6 h-6 animate-spin text-blue-500" />
        <span className="text-xs">Verificando permisos de usuario...</span>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6 bg-slate-950 min-h-screen">
      {/* Encabezado Principal */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-800 pb-5">
        <div>
          <span className="text-xs font-mono font-semibold text-blue-400 uppercase tracking-wider flex items-center gap-1.5">
            <Building2 className="w-3.5 h-3.5" />
            {isAdmin ? `Dashboard de Área — ${code.toUpperCase()}` : `Área Operativa — ${code.toUpperCase()}`}
          </span>
          <h1 className="text-2xl font-bold text-white tracking-tight mt-0.5">
            {deptName}
          </h1>
          <p className="text-slate-400 text-sm mt-1">
            {isAdmin
              ? 'Panel de control exclusivo para administración y monitoreo de inventario de su línea.'
              : 'Consulta e información de stock operativo asignado a su área.'}
          </p>
        </div>

        {/* Grupo de Acciones */}
        <div className="flex flex-wrap items-center gap-3">
          {!isAdmin && (
            <button
              onClick={() => setIsRequestModalOpen(true)}
              className="flex items-center gap-2 px-3.5 py-2.5 bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 border border-amber-500/30 rounded-xl text-xs font-semibold transition cursor-pointer"
            >
              <HelpCircle className="w-4 h-4" />
              <span>Solicitar Insumo</span>
            </button>
          )}

          <ExportReportButton items={filteredItems} titleName={code.toUpperCase()} />

          {isAdmin && (
            <button
              onClick={() => setIsAddModalOpen(true)}
              className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-semibold rounded-xl text-xs shadow-lg shadow-blue-600/20 transition cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Agregar Insumo</span>
            </button>
          )}
        </div>
      </div>

      {/* DASHBOARD PARA ADMINISTRADORES DE ÁREA */}
      {isAdmin && (
        <div className="space-y-6">
          {/* Tarjetas de Métricas del Área */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-4 bg-slate-900 border border-slate-800 rounded-2xl shadow-md flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold text-slate-400 uppercase">Insumos Registrados</p>
                <p className="text-2xl font-bold text-white mt-1">{totalStockItems}</p>
                <span className="text-[10px] text-slate-500 font-mono">En esta línea</span>
              </div>
              <div className="p-3 bg-blue-500/10 text-blue-400 rounded-xl border border-blue-500/20">
                <Boxes className="w-6 h-6" />
              </div>
            </div>

            <div className="p-4 bg-slate-900 border border-slate-800 rounded-2xl shadow-md flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold text-slate-400 uppercase">Stock Crítico</p>
                <p className="text-2xl font-bold text-red-400 mt-1">{lowStockItems.length}</p>
                <span className="text-[10px] text-red-500/80 font-medium">Por debajo del mínimo</span>
              </div>
              <div className="p-3 bg-red-500/10 text-red-400 rounded-xl border border-red-500/20">
                <AlertTriangle className="w-6 h-6" />
              </div>
            </div>

            <div className="p-4 bg-slate-900 border border-slate-800 rounded-2xl shadow-md flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold text-slate-400 uppercase">Solicitudes del Equipo</p>
                <p className="text-2xl font-bold text-amber-400 mt-1">{pendingRequestsCount}</p>
                <span className="text-[10px] text-amber-500/80 font-medium">Pendientes de atención</span>
              </div>
              <div className="p-3 bg-amber-500/10 text-amber-400 rounded-xl border border-amber-500/20">
                <HelpCircle className="w-6 h-6" />
              </div>
            </div>
          </div>

          {/* Panel de Solicitudes Pendientes */}
          {pendingRequestsCount > 0 && (
            <div className="bg-slate-900 border border-amber-500/30 rounded-2xl p-5 shadow-xl">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <Clock className="w-5 h-5 text-amber-400" />
                  <h3 className="text-sm font-bold text-white">
                    Solicitudes de Insumos Pendientes en {code.toUpperCase()}
                  </h3>
                </div>
                <span className="text-xs font-semibold px-2.5 py-1 bg-amber-500/10 text-amber-400 border border-amber-500/20 rounded-full">
                  {pendingRequestsCount} Requerimientos
                </span>
              </div>

              <div className="space-y-3">
                {areaRequests.map((req) => (
                  <div
                    key={req.id}
                    className="p-4 bg-slate-950 border border-slate-800 rounded-xl flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4"
                  >
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-xs font-bold text-white">{req.item_name}</span>
                        <span className="text-[9px] font-bold px-1.5 py-0.5 bg-red-500/10 text-red-400 border border-red-500/20 rounded">
                          {req.urgency}
                        </span>
                      </div>
                      <p className="text-xs text-slate-400">
                        Cantidad: <span className="text-white font-semibold">{req.quantity} {req.unit}</span> — Solicitado por <span className="text-slate-300 font-medium">{req.requested_by}</span>
                      </p>
                      {req.reason && <p className="text-[11px] text-slate-500 italic mt-0.5">"{req.reason}"</p>}
                    </div>

                    <button
                      onClick={() => handleApproveRequest(req.id)}
                      className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-semibold transition shrink-0 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Registrar en Inventario</span>
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Buscador y Filtros */}
      <div className="flex flex-col sm:flex-row gap-4 items-center justify-between pt-2">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 absolute left-3.5 top-3 text-slate-500" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Buscar por insumo, SKU o lote..."
            className="w-full pl-10 pr-4 py-2 bg-slate-900 border border-slate-800 rounded-xl text-white placeholder-slate-500 text-xs focus:outline-none focus:border-blue-500 transition"
          />
        </div>

        {isAllLines && (
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <Filter className="w-4 h-4 text-slate-400 shrink-0" />
            <select
              value={selectedFilterDept}
              onChange={(e) => setSelectedFilterDept(e.target.value)}
              className="w-full sm:w-auto px-3 py-2 bg-slate-900 border border-slate-800 rounded-xl text-white text-xs focus:outline-none focus:border-blue-500 transition"
            >
              <option value="ALL">Todas las Líneas (Filtrar)</option>
              <option value="SOL">Línea Sólidos (SOL)</option>
              <option value="LIQ">Línea Líquidos (LIQ)</option>
              <option value="SEM">Semisólidos (SEM)</option>
              <option value="EST">Líquidos Estériles (EST)</option>
              <option value="CAL">Calidad (CAL)</option>
              <option value="MANT">Mantenimiento (MANT)</option>
              <option value="ALM">Almacén General (ALM)</option>
              <option value="SIAHO">Seguridad / SIAHO (SIAHO)</option>
            </select>
          </div>
        )}
      </div>

      {/* Tabla de Inventario de la Línea */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-950/70 text-slate-400 uppercase text-xs border-b border-slate-800">
              <tr>
                <th className="py-4 px-6 font-semibold">Código / Insumo</th>
                {isAllLines && <th className="py-4 px-6 font-semibold">Departamento</th>}
                <th className="py-4 px-6 font-semibold">Lote / Vencimiento</th>
                <th className="py-4 px-6 font-semibold text-right">Stock Actual</th>
                <th className="py-4 px-6 font-semibold text-right">Mínimo</th>
                <th className="py-4 px-6 font-semibold text-center">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {isLoading ? (
                <tr>
                  <td colSpan={isAllLines ? 6 : 5} className="py-12 text-center text-slate-500 text-xs">
                    <div className="flex items-center justify-center gap-2">
                      <Loader2 className="w-4 h-4 animate-spin text-blue-500" />
                      <span>Cargando datos desde Supabase...</span>
                    </div>
                  </td>
                </tr>
              ) : filteredItems.length === 0 ? (
                <tr>
                  <td colSpan={isAllLines ? 6 : 5} className="py-12 text-center text-slate-500 text-xs">
                    No se encontraron insumos registrados en esta área.
                  </td>
                </tr>
              ) : (
                filteredItems.map((item) => {
                  const isLowStock = item.stock <= item.min_stock;
                  return (
                    <tr key={item.id} className="hover:bg-slate-800/40 transition">
                      <td className="py-4 px-6">
                        <p className="font-semibold text-white">{item.name}</p>
                        <p className="text-xs text-slate-500 font-mono">{item.sku}</p>
                      </td>
                      {isAllLines && (
                        <td className="py-4 px-6">
                          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-mono font-bold bg-slate-800 text-blue-400 border border-slate-700">
                            {item.department_code}
                          </span>
                        </td>
                      )}
                      <td className="py-4 px-6 text-xs text-slate-300">
                        <p className="font-mono">Lote: {item.lot}</p>
                        <p className="text-slate-500">Vence: {item.expiration}</p>
                      </td>
                      <td className="py-4 px-6 text-right">
                        <span className={`font-bold text-base ${isLowStock ? 'text-red-400' : 'text-emerald-400'}`}>
                          {item.stock}
                        </span>
                        <span className="text-xs text-slate-500 ml-1">{item.unit}</span>
                      </td>
                      <td className="py-4 px-6 text-right text-xs text-slate-400 font-medium">
                        {item.min_stock} {item.unit}
                      </td>
                      <td className="py-4 px-6 text-center">
                        {isAdmin ? (
                          <div className="flex items-center justify-center gap-2">
                            <button
                              onClick={() => openMovementModal(item, 'ENTRADA')}
                              title="Registrar Entrada"
                              className="p-2 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 rounded-lg border border-emerald-500/20 transition cursor-pointer"
                            >
                              <ArrowDownLeft className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => openMovementModal(item, 'SALIDA')}
                              title="Registrar Salida"
                              className="p-2 bg-red-500/10 hover:bg-red-500/20 text-red-400 rounded-lg border border-red-500/20 transition cursor-pointer"
                            >
                              <ArrowUpRight className="w-4 h-4" />
                            </button>
                          </div>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-semibold bg-slate-950 text-slate-500 border border-slate-800">
                            <Eye className="w-3 h-3 text-slate-600" />
                            Solo lectura
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modales */}
      {isAdmin && (
        <>
          <AddItemModal
            isOpen={isAddModalOpen}
            onClose={() => setIsAddModalOpen(false)}
            departmentCode={code}
            onSuccess={handleAddNewItem}
          />
          <StockMovementModal
            isOpen={!!selectedItem}
            onClose={() => {
              setSelectedItem(null);
              fetchInventory();
            }}
            item={selectedItem}
            defaultType={modalType}
          />
        </>
      )}

      {!isAdmin && (
        <RequestItemModal
          isOpen={isRequestModalOpen}
          onClose={() => setIsRequestModalOpen(false)}
          departmentCode={code}
          onSubmitSuccess={handleRequestSubmit}
        />
      )}
    </div>
  );
}