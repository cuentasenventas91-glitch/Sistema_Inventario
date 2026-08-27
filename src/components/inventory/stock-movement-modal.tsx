'use client';

import { useState, useEffect } from 'react';
import { X, ArrowDownLeft, ArrowUpRight, Loader2, AlertCircle } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';

export interface StockItem {
  id: string;
  sku: string;
  name: string;
  stock: number;
  unit: string;
  department_code?: string;
}

interface StockMovementModalProps {
  isOpen: boolean;
  onClose: () => void;
  item: StockItem | null;
  defaultType?: 'ENTRADA' | 'SALIDA';
  onSuccess?: () => void;
}

export function StockMovementModal({
  isOpen,
  onClose,
  item,
  defaultType = 'ENTRADA',
  onSuccess,
}: StockMovementModalProps) {
  const [movementType, setMovementType] = useState<'ENTRADA' | 'SALIDA'>(defaultType);
  const [quantity, setQuantity] = useState<number | ''>('');
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const supabase = createClient();

  useEffect(() => {
    setMovementType(defaultType);
    setQuantity('');
    setNotes('');
    setError(null);
  }, [defaultType, item, isOpen]);

  if (!isOpen || !item) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const numQuantity = Number(quantity);

    if (numQuantity <= 0) {
      setError('Ingrese una cantidad válida mayor a cero.');
      return;
    }

    if (movementType === 'SALIDA' && numQuantity > item.stock) {
      setError(`No hay suficiente stock disponible. Stock actual: ${item.stock} ${item.unit}.`);
      return;
    }

    setIsSubmitting(true);

    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        throw new Error('Sesión no encontrada. Vuelva a iniciar sesión.');
      }

      // Insertar en la tabla stock_movements de Supabase
      const { error: insertError } = await supabase.from('stock_movements').insert({
        item_id: item.id,
        movement_type: movementType,
        quantity: numQuantity,
        performed_by: user.id,
        department_code: item.department_code || 'SOL',
        notes: notes.trim() || null,
      });

      if (insertError) throw insertError;

      if (onSuccess) {
        onSuccess();
      }

      onClose();
    } catch (err: any) {
      console.error('Error registrando movimiento:', err);
      setError(err.message || 'Error al guardar el movimiento en Supabase.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const isEntrada = movementType === 'ENTRADA';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden">
        {/* Header del Modal */}
        <div className="flex items-center justify-between p-5 border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <div
              className={`p-2 rounded-xl border ${
                isEntrada
                  ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                  : 'bg-red-500/10 text-red-400 border-red-500/20'
              }`}
            >
              {isEntrada ? <ArrowDownLeft className="w-5 h-5" /> : <ArrowUpRight className="w-5 h-5" />}
            </div>
            <div>
              <h3 className="text-base font-bold text-white">
                Registrar {isEntrada ? 'Entrada' : 'Salida'} de Stock
              </h3>
              <p className="text-xs text-slate-400 font-mono">{item.sku}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white bg-slate-800 rounded-lg border border-slate-700 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Formulario */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 bg-red-500/10 border border-red-500/30 rounded-xl text-red-400 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Información del Insumo */}
          <div className="p-3.5 bg-slate-950 border border-slate-800 rounded-xl space-y-1">
            <p className="text-xs font-semibold text-slate-400 uppercase">Insumo Seleccionado</p>
            <p className="text-sm font-bold text-white">{item.name}</p>
            <div className="flex justify-between items-center text-xs pt-1 border-t border-slate-800/60 mt-2">
              <span className="text-slate-500">Stock Actual en Sistema:</span>
              <span className="font-bold font-mono text-slate-200">
                {item.stock} {item.unit}
              </span>
            </div>
          </div>

          {/* Selector de Tipo de Movimiento */}
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-400 mb-1.5">
              Tipo de Operación
            </label>
            <div className="grid grid-cols-2 gap-2 p-1 bg-slate-950 border border-slate-800 rounded-xl">
              <button
                type="button"
                onClick={() => setMovementType('ENTRADA')}
                className={`py-2 px-3 rounded-lg text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer ${
                  isEntrada
                    ? 'bg-emerald-600 text-white shadow-md'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <ArrowDownLeft className="w-4 h-4" />
                <span>Entrada (+)</span>
              </button>
              <button
                type="button"
                onClick={() => setMovementType('SALIDA')}
                className={`py-2 px-3 rounded-lg text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer ${
                  !isEntrada
                    ? 'bg-red-600 text-white shadow-md'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <ArrowUpRight className="w-4 h-4" />
                <span>Salida (-)</span>
              </button>
            </div>
          </div>

          {/* Cantidad */}
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-400 mb-1.5">
              Cantidad a {isEntrada ? 'ingresar' : 'despachar'} ({item.unit}) <span className="text-red-400">*</span>
            </label>
            <input
              type="number"
              min="0.01"
              step="any"
              required
              value={quantity}
              onChange={(e) => setQuantity(e.target.value === '' ? '' : Number(e.target.value))}
              placeholder={`Ej. 10 ${item.unit}`}
              className="w-full px-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white font-mono placeholder-slate-600 text-xs focus:outline-none focus:border-blue-500 transition"
            />
          </div>

          {/* Justificación / Notas */}
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-400 mb-1.5">
              Observaciones / Orden de Producción
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Ej. Recepción de lote de proveedor o N° de Orden de Producción..."
              className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-white placeholder-slate-600 text-xs focus:outline-none focus:border-blue-500 transition resize-none"
            />
          </div>

          {/* Botones de Acción */}
          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-800">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2 bg-slate-800 text-slate-300 rounded-xl text-xs font-semibold hover:bg-slate-700 transition cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold text-white shadow-lg transition cursor-pointer ${
                isEntrada
                  ? 'bg-emerald-600 hover:bg-emerald-500 shadow-emerald-600/20'
                  : 'bg-red-600 hover:bg-red-500 shadow-red-600/20'
              }`}
            >
              {isSubmitting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : isEntrada ? (
                <ArrowDownLeft className="w-4 h-4" />
              ) : (
                <ArrowUpRight className="w-4 h-4" />
              )}
              <span>Confirmar {isEntrada ? 'Entrada' : 'Salida'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}