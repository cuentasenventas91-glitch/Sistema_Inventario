import { createClient } from '../../lib/supabase/server';

export const dynamic = 'force-dynamic';

// Definición de interfaz para evitar errores de tipo en TypeScript
interface Department {
  id: string;
  code: string;
  name: string;
  description: string | null;
  created_at: string;
}

export default async function TestDbPage() {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from('departments')
    .select('*')
    .order('name', { ascending: true });

  const departments = data as Department[] | null;

  if (error) {
    return (
      <div className="min-h-screen bg-slate-900 text-white p-8 flex flex-col items-center justify-center">
        <div className="bg-red-900/40 border border-red-500 text-red-200 p-6 rounded-lg max-w-lg w-full">
          <h2 className="text-xl font-bold mb-2">❌ Error de Conexión</h2>
          <p className="text-sm font-mono bg-slate-950 p-3 rounded mt-2">{error.message}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-900 text-white p-8 flex flex-col items-center justify-center">
      <div className="bg-slate-800 border border-slate-700 p-6 rounded-lg max-w-xl w-full">
        <h2 className="text-xl font-bold text-green-400 mb-4 flex items-center gap-2">
          ✅ Conexión Exitosa con Supabase
        </h2>
        <p className="text-slate-300 text-sm mb-4">
          Departamentos registrados ({departments?.length || 0}):
        </p>

        <ul className="space-y-2 max-h-60 overflow-y-auto">
          {departments?.map((dept: Department) => (
            <li
              key={dept.id}
              className="bg-slate-900 p-3 rounded border border-slate-700 flex justify-between items-center text-sm"
            >
              <span className="font-semibold text-blue-400">[{dept.code}]</span>
              <span>{dept.name}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}