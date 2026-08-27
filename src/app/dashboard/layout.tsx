import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { UserRole } from '@/components/layout/sidebar';
import { DashboardClientLayout } from '@/components/layout/dashboard-client-layout';

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();

  // 1. Validar usuario autenticado en Supabase Auth
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login');
  }

  // 2. Consultar perfil en la tabla public.profiles
  const { data: profile } = await supabase
    .from('profiles')
    .select('full_name, role, department_code')
    .eq('id', user.id)
    .single();

  const userRole = (profile?.role as UserRole) || 'OPERATOR';
  const userDept = profile?.department_code || 'SOL';
  const userName = profile?.full_name || user.email || 'Usuario Registrado';

  return (
    <DashboardClientLayout
      userRole={userRole}
      userDept={userDept}
      userName={userName}
    >
      {children}
    </DashboardClientLayout>
  );
}