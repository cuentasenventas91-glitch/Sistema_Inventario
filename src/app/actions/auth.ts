'use server';

import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';

export interface AuthState {
  error?: string;
}

export async function loginAction(
  prevState: AuthState | null,
  formData: FormData
): Promise<AuthState> {
  const supabase = await createClient();

  const email = formData.get('email') as string;
  const password = formData.get('password') as string;

  if (!email || !password) {
    return { error: 'Por favor, ingrese correo electrónico y contraseña.' };
  }

  // Autenticación con Supabase Auth
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) {
    // Imprime el error detallado en la terminal de Next.js
  console.error('Error detallado de Supabase Auth:', {
    message: error.message,
    status: error.status,
    name: error.name,
  });

  return { error: 'Credenciales inválidas. Verifique su correo y contraseña.' };
  }

  // Obtener perfil para determinar rol y departamento asignado
  const { data: profile } = await supabase
    .from('profiles')
    .select('role, department_code')
    .eq('id', data.user.id)
    .single();

  const userRole = profile?.role || 'OPERATOR';
  const userDept = (profile?.department_code || 'sol').toLowerCase();

  // Redirección según rol
  if (userRole === 'SUPER_ADMIN') {
    redirect('/dashboard/admin');
  } else {
    redirect(`/dashboard/area/${userDept}`);
  }
}

export async function logoutAction(): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect('/login');
}
