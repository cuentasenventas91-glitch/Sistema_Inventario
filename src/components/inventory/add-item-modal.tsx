'use client';

import { useState } from 'react';
import {
  X,
  Package,
  Calendar,
  Hash,
  AlertTriangle,
  Loader2,
  AlertCircle,
  Tag,
  Boxes,
} from 'lucide-react';

export interface NewItemData {
  sku: string;
  name: string;
  lot: string;
  expiration_date: string;
  min_stock: number;
  initial_stock: number;
  unit_of_measure: string;
}

interface AddItemModalProps {
  isOpen: boolean;
  onClose: () => void;
  departmentCode: string;
  onSuccess?: (newItem: NewItemData) => void;
}

const UNITS_OF_MEASURE = [
  'Kg',
  'Gramos',
  'Litros',
  'Mililitros',
  'Unidades',
  'Frascos',
  'Ampollas',
  'Cajas',
  'Kits',
  'Metros',
];

export function AddItemModal({
  isOpen,
  onClose,
  departmentCode,
  onSuccess,
}: AddItemModalProps) {
  const [sku, setSku] = useState('');
  const [name, setName] = useState('');
  const [lot, setLot] = useState('');
  const [expirationDate, setExpirationDate] = useState('');
  const [minStock, setMinStock] = useState<number | ''>('');
  const [initialStock, setInitialStock] = useState<number | ''>(0);
  const [unitOfMeasure, setUnitOfMeasure] = useState('Kg');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!sku.trim() || !name.trim() || !lot.trim() || !expirationDate) {
      setError('Por favor complete todos los campos obligatorios.');
      return;
    }

    if (Number(minStock) < 0 || Number(initialStock) < 0) {
      setError('Los valores de stock no pueden ser negativos.');
      return;
    }

    setIsSubmitting(true);

    try {
      // Simulación de respuesta / Guardado
      await new Promise((resolve) => setTimeout(resolve, 600));

      const newItem: NewItemData = {
        sku: sku.trim().toUpperCase(),
        name: name.trim(),
        lot: lot.trim().toUpperCase(),
        expiration_date: expirationDate,
        min_stock: Number(minStock) || 0,
        initial_stock: Number(initialStock) || 0,
        unit_of_measure: unitOfMeasure,
      };

      if (onSuccess) onSuccess(newItem);

      // Limpiar formulario y cerrar
      setSku('');
      setName('');
      setLot('');
      setExpirationDate('');
      setMinStock('');
      setInitialStock(0);
      onClose();
    } catch (err: any) {
      setError(err.message || 'Error al guardar el nuevo insumo.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="w-full max-w-xl bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
        
        {/* Encabezado del Modal */}
        <div className="flex items-center justify-between p-5 border-b border-slate-800 bg-slate-900">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-500/10 border border-blue-500/20 text-blue-400 rounded-xl">
              <Package className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">
                Agregar Nuevo Insumo
              </h3>
              <p className="text-xs text-slate-400">
                Departamento: <span className="font-mono text-blue-400 font-semibold">{departmentCode.toUpperCase()}</span>
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white bg-slate-800 hover:bg-slate-700 rounded-lg border border-slate-700 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Formulario */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto">
          {error && (
            <div className="flex items-start gap-3 p-3.5 bg-red-500/10 border border-red-500/30 rounded-xl text-red-400 text-xs">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* SKU / Código y Nombre */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-400 mb-1.5">
                SKU / Código <span className="text-red-400">*</span>
              </label>
              <div className="relative">
                <Tag className="w-4 h-4 absolute left-3.5 top-3 text-slate-500" />
                <input
                  type="text"
                  required
                  value={sku}
                  onChange={(e) => setSku(e.target.value)}
                  placeholder="MP-001"
                  className="w-full pl-10 pr-3 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white placeholder-slate-600 text-xs font-mono focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition uppercase"
                />
              </div>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold uppercase text-slate-400 mb-1.5">
                Nombre del Insumo <span className="text-red-400">*</span>
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ej. Alcohol Isopropílico / Amoxicilina 500mg..."
                className="w-full px-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white placeholder-slate-600 text-xs focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition"
              />
            </div>
          </div>

          {/* Lote y Fecha de Vencimiento */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-400 mb-1.5">
                Número de Lote <span className="text-red-400">*</span>
              </label>
              <div className="relative">
                <Hash className="w-4 h-4 absolute left-3.5 top-3 text-slate-500" />
                <input
                  type="text"
                  required
                  value={lot}
                  onChange={(e) => setLot(e.target.value)}
                  placeholder="L-2026-01"
                  className="w-full pl-10 pr-3 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white placeholder-slate-600 text-xs font-mono focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition uppercase"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase text-slate-400 mb-1.5">
                Fecha de Vencimiento <span className="text-red-400">*</span>
              </label>
              <div className="relative">
                <Calendar className="w-4 h-4 absolute left-3.5 top-3 text-slate-500" />
                <input
                  type="date"
                  required
                  value={expirationDate}
                  onChange={(e) => setExpirationDate(e.target.value)}
                  className="w-full pl-10 pr-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-white text-xs focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition [color-scheme:dark]"
                />
              </div>
            </div>
          </div>

          {/* Unidad, Stock Mínimo y Stock Inicial */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-400 mb-1.5">
                Unidad de Medida
              </label>
              <select
                value={unitOfMeasure}
                onChange={(e) => setUnitOfMeasure(e.target.value)}
                className="w-full px-3 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white text-xs focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition"
              >
                {UNITS_OF_MEASURE.map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase text-slate-400 mb-1.5">
                Stock Mínimo <span className="text-red-400">*</span>
              </label>
              <div className="relative">
                <AlertTriangle className="w-4 h-4 absolute left-3.5 top-3 text-amber-500" />
                <input
                  type="number"
                  min="0"
                  step="any"
                  required
                  value={minStock}
                  onChange={(e) =>
                    setMinStock(e.target.value === '' ? '' : Number(e.target.value))
                  }
                  placeholder="10"
                  className="w-full pl-10 pr-3 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white placeholder-slate-600 text-xs font-mono focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase text-slate-400 mb-1.5">
                Stock Inicial
              </label>
              <div className="relative">
                <Boxes className="w-4 h-4 absolute left-3.5 top-3 text-slate-500" />
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={initialStock}
                  onChange={(e) =>
                    setInitialStock(e.target.value === '' ? '' : Number(e.target.value))
                  }
                  placeholder="0"
                  className="w-full pl-10 pr-3 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white placeholder-slate-600 text-xs font-mono focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition"
                />
              </div>
            </div>
          </div>

          {/* Botones de Acción */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-800">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-semibold border border-slate-700 transition disabled:opacity-50"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex items-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-semibold rounded-xl text-xs shadow-lg shadow-blue-600/20 transition disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Guardando...</span>
                </>
              ) : (
                <span>Guardar Insumo</span>
              )}
            </button>
          </div>
        </form>

      </div>
    </div>
  );
}