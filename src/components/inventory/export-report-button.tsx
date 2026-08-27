'use client';

import { useState, useRef, useEffect } from 'react';
import { Download, FileSpreadsheet, FileText, FileCode, ChevronDown } from 'lucide-react';
import { downloadCSV, downloadExcel, downloadPDF, ExportInventoryItem } from '../../lib/export-utils';

interface ExportReportButtonProps {
  items: ExportInventoryItem[];
  titleName: string;
}

export function ExportReportButton({ items, titleName }: ExportReportButtonProps) {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div className="relative inline-block text-left" ref={dropdownRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-xl text-xs font-semibold shadow-md transition cursor-pointer"
      >
        <Download className="w-4 h-4 text-blue-400" />
        <span>Exportar Reporte</span>
        <ChevronDown className={`w-3.5 h-3.5 text-slate-400 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-52 bg-slate-900 border border-slate-800 rounded-xl shadow-2xl z-50 overflow-hidden animate-in fade-in duration-150">
          <div className="p-1 space-y-0.5">
            <button
              onClick={() => {
                downloadExcel(items, `Inventario_${titleName}`);
                setIsOpen(false);
              }}
              className="w-full flex items-center gap-3 px-3 py-2.5 text-xs text-slate-200 hover:bg-emerald-500/10 hover:text-emerald-400 rounded-lg transition text-left cursor-pointer"
            >
              <FileSpreadsheet className="w-4 h-4 text-emerald-400 shrink-0" />
              <div>
                <p className="font-semibold">Exportar a Excel (.xls)</p>
                <p className="text-[10px] text-slate-500">Hoja de cálculo formateada</p>
              </div>
            </button>

            <button
              onClick={() => {
                downloadPDF(items, titleName);
                setIsOpen(false);
              }}
              className="w-full flex items-center gap-3 px-3 py-2.5 text-xs text-slate-200 hover:bg-red-500/10 hover:text-red-400 rounded-lg transition text-left cursor-pointer"
            >
              <FileText className="w-4 h-4 text-red-400 shrink-0" />
              <div>
                <p className="font-semibold">Exportar a PDF (.pdf)</p>
                <p className="text-[10px] text-slate-500">Documento para imprimir</p>
              </div>
            </button>

            <button
              onClick={() => {
                downloadCSV(items, `Inventario_${titleName}`);
                setIsOpen(false);
              }}
              className="w-full flex items-center gap-3 px-3 py-2.5 text-xs text-slate-200 hover:bg-blue-500/10 hover:text-blue-400 rounded-lg transition text-left cursor-pointer"
            >
              <FileCode className="w-4 h-4 text-blue-400 shrink-0" />
              <div>
                <p className="font-semibold">Exportar a CSV (.csv)</p>
                <p className="text-[10px] text-slate-500">Datos planos en UTF-8</p>
              </div>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}