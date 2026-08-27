'use client';

import { useActionState } from 'react';
import { Building2, ArrowRight, Lock, AlertCircle } from 'lucide-react';
import { loginAction } from '@/app/actions/auth';

export default function LoginPage() {
  const [state, formAction, isPending] = useActionState(loginAction, null);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl p-8 sm:p-10">
        <div className="flex items-center gap-3 mb-8">
          <div className="p-2.5 bg-blue-600/10 border border-blue-500/20 text-blue-400 rounded-2xl">
            <Building2 className="w-7 h-7" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-white tracking-tight">COFASA S.A.</h1>
            <p className="text-xs text-slate-400 font-medium">Control de Inventarios</p>
          </div>
        </div>

        <h2 className="text-lg font-bold text-white mb-1">Iniciar Sesión</h2>
        <p className="text-xs text-slate-400 mb-6">
          Ingrese sus credenciales para acceder a la plataforma.
        </p>

        {state?.error && (
          <div className="p-3 mb-4 bg-red-500/10 border border-red-500/30 rounded-xl text-red-400 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{state.error}</span>
          </div>
        )}

        <form action={formAction} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-400 mb-1.5">
              Correo Electrónico
            </label>
            <input
              type="email"
              name="email"
              required
              placeholder="usuario@cofasa.com"
              className="w-full px-4 py-3 bg-slate-950 border border-slate-800 rounded-xl text-white text-xs focus:outline-none focus:border-blue-500 transition"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase text-slate-400 mb-1.5">
              Contraseña
            </label>
            <div className="relative">
              <input
                type="password"
                name="password"
                required
                placeholder="••••••••"
                className="w-full px-4 py-3 bg-slate-950 border border-slate-800 rounded-xl text-white text-xs focus:outline-none focus:border-blue-500 transition"
              />
              <Lock className="w-4 h-4 absolute right-3.5 top-3.5 text-slate-600" />
            </div>
          </div>

          <button
            type="submit"
            disabled={isPending}
            className="w-full flex items-center justify-center gap-2 py-3 px-4 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white rounded-xl text-xs font-bold shadow-lg shadow-blue-600/20 transition"
          >
            <span>{isPending ? 'Autenticando...' : 'Ingresar al Sistema'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
}