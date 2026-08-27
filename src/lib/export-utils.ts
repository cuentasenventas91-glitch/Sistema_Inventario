export interface ExportInventoryItem {
  sku: string;
  name: string;
  department_name?: string;
  department_code?: string;
  lot: string;
  expiration: string;
  stock: number;
  min_stock: number;
  unit: string;
}

// 1. Exportar a CSV (Compatible con codificación UTF-8 para tildes)
export function downloadCSV(items: ExportInventoryItem[], fileNamePrefix: string = 'Reporte_Inventario') {
  const headers = ['SKU', 'Nombre del Insumo', 'Departamento', 'Lote', 'Vencimiento', 'Stock Actual', 'Stock Minimo', 'Unidad'];
  
  const rows = items.map((item) => [
    `"${item.sku}"`,
    `"${item.name.replace(/"/g, '""')}"`,
    `"${item.department_name || item.department_code || 'N/A'}"`,
    `"${item.lot}"`,
    `"${item.expiration}"`,
    item.stock,
    item.min_stock,
    `"${item.unit}"`,
  ]);

  const csvContent = '\uFEFF' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', `${fileNamePrefix}_${new Date().toISOString().split('T')[0]}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

// 2. Exportar a Excel (Formato Nativo .xls con estilos y colores)
export function downloadExcel(items: ExportInventoryItem[], fileNamePrefix: string = 'Reporte_Inventario') {
  const tableRows = items
    .map(
      (item) => `
    <tr>
      <td style="font-family: monospace;">${item.sku}</td>
      <td style="font-weight: bold;">${item.name}</td>
      <td>${item.department_name || item.department_code || 'N/A'}</td>
      <td style="font-family: monospace;">${item.lot}</td>
      <td>${item.expiration}</td>
      <td style="text-align: right; font-weight: bold; color: ${item.stock <= item.min_stock ? '#dc2626' : '#059669'};">${item.stock}</td>
      <td style="text-align: right;">${item.min_stock}</td>
      <td>${item.unit}</td>
    </tr>
  `
    )
    .join('');

  const excelTemplate = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
    <head>
      <meta charset="utf-8" />
      <!--[if gte mso 9]>
      <xml>
        <x:ExcelWorkbook>
          <x:ExcelWorksheets>
            <x:ExcelWorksheet>
              <x:Name>Inventario COFASA</x:Name>
              <x:WorksheetOptions><x:DisplayGridlines/></x:WorksheetOptions>
            </x:ExcelWorksheet>
          </x:ExcelWorksheets>
        </x:ExcelWorkbook>
      </xml>
      <![endif]-->
      <style>
        body { font-family: Arial, sans-serif; }
        table { border-collapse: collapse; width: 100%; }
        th { background-color: #1e293b; color: #ffffff; font-weight: bold; padding: 10px; border: 1px solid #334155; text-align: left; }
        td { padding: 8px; border: 1px solid #cbd5e1; }
        h2 { color: #0f172a; margin-bottom: 4px; }
        p { color: #64748b; font-size: 12px; margin-top: 0; }
      </style>
    </head>
    <body>
      <h2>LABORATORIO COFASA S.A.</h2>
      <p>Reporte Consolidado de Inventario — Generado el: ${new Date().toLocaleString('es-ES')}</p>
      <table>
        <thead>
          <tr>
            <th>SKU</th>
            <th>Insumo</th>
            <th>Departamento</th>
            <th>Lote</th>
            <th>Vencimiento</th>
            <th>Stock Actual</th>
            <th>Stock Mínimo</th>
            <th>Unidad</th>
          </tr>
        </thead>
        <tbody>
          ${tableRows}
        </tbody>
      </table>
    </body>
    </html>
  `;

  const blob = new Blob([excelTemplate], { type: 'application/vnd.ms-excel;charset=utf-8;' });
  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', `${fileNamePrefix}_${new Date().toISOString().split('T')[0]}.xls`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

// 3. Exportar a PDF (Documento Oficial Imprimible / Guardar PDF)
export function downloadPDF(items: ExportInventoryItem[], areaTitle: string) {
  const printWindow = window.open('', '_blank');
  if (!printWindow) return;

  const rowsHTML = items
    .map(
      (item) => `
    <tr style="border-bottom: 1px solid #e2e8f0;">
      <td style="padding: 8px; font-family: monospace;">${item.sku}</td>
      <td style="padding: 8px; font-weight: 600;">${item.name}</td>
      <td style="padding: 8px;">${item.department_name || item.department_code || 'N/A'}</td>
      <td style="padding: 8px; font-family: monospace;">${item.lot}</td>
      <td style="padding: 8px;">${item.expiration}</td>
      <td style="padding: 8px; text-align: right; font-weight: bold; color: ${
        item.stock <= item.min_stock ? '#dc2626' : '#16a34a'
      };">
        ${item.stock} ${item.unit}
      </td>
      <td style="padding: 8px; text-align: right;">${item.min_stock} ${item.unit}</td>
    </tr>
  `
    )
    .join('');

  printWindow.document.write(`
    <!DOCTYPE html>
    <html>
    <head>
      <title>Reporte de Inventario - COFASA S.A.</title>
      <style>
        body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; padding: 24px; color: #1e293b; }
        .header { display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #2563eb; padding-bottom: 12px; margin-bottom: 20px; }
        .title { font-size: 20px; font-weight: bold; color: #0f172a; }
        .subtitle { font-size: 12px; color: #64748b; margin-top: 2px; }
        table { width: 100%; border-collapse: collapse; font-size: 11px; margin-top: 10px; }
        th { background-color: #0f172a; color: white; text-align: left; padding: 8px; text-transform: uppercase; font-size: 10px; letter-spacing: 0.5px; }
        .footer { margin-top: 30px; font-size: 10px; color: #94a3b8; text-align: center; border-top: 1px solid #e2e8f0; padding-top: 10px; }
        @media print {
          body { padding: 0; }
          @page { margin: 1.5cm; }
        }
      </style>
    </head>
    <body>
      <div class="header">
        <div>
          <div class="title">LABORATORIO COFASA S.A.</div>
          <div class="subtitle">Reporte de Inventario — ${areaTitle}</div>
        </div>
        <div style="text-align: right;">
          <div style="font-size: 11px; font-weight: bold; color: #2563eb;">Sistema Control de Inventario</div>
          <div class="subtitle">Fecha: ${new Date().toLocaleString('es-ES')}</div>
        </div>
      </div>

      <table>
        <thead>
          <tr>
            <th>SKU</th>
            <th>Insumo</th>
            <th>Departamento</th>
            <th>Lote</th>
            <th>Vencimiento</th>
            <th style="text-align: right;">Stock Actual</th>
            <th style="text-align: right;">Stock Mínimo</th>
          </tr>
        </thead>
        <tbody>
          ${rowsHTML}
        </tbody>
      </table>

      <div class="footer">
        Documento oficial generado por el Sistema de Gestión de Inventarios de COFASA S.A.
      </div>

      <script>
        window.onload = function() {
          window.print();
        };
      </script>
    </body>
    </html>
  `);

  printWindow.document.close();
}