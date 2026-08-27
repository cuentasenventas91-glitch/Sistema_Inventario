import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

export async function middleware(request: NextRequest) {
  let supabaseResponse = NextResponse.next({
    request,
  });

  // Instancia del cliente de Supabase para middleware
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          supabaseResponse = NextResponse.next({
            request,
          });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  // Obtener usuario autenticado
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const pathname = request.nextUrl.pathname;

  // 1. USUARIO NO AUTENTICADO: Intenta acceder al Dashboard -> Redirigir a /login
  if (!user && pathname.startsWith('/dashboard')) {
    const url = request.nextUrl.clone();
    url.pathname = '/login';
    return NextResponse.redirect(url);
  }

  // USUARIO AUTENTICADO: Aplicar políticas de acceso por rol y área
  if (user) {
    // Consultar el perfil real del usuario en Supabase
    const { data: profile } = await supabase
      .from('profiles')
      .select('role, department_code')
      .eq('id', user.id)
      .single();

    const userRole = profile?.role || 'OPERATOR';
    const userDept = (profile?.department_code || 'sol').toLowerCase();

    // 2. Redirección automática si intenta ir a /login estando ya autenticado
    if (pathname === '/login' || pathname === '/') {
      const url = request.nextUrl.clone();
      if (userRole === 'SUPER_ADMIN') {
        url.pathname = '/dashboard/admin';
      } else {
        url.pathname = `/dashboard/area/${userDept}`;
      }
      return NextResponse.redirect(url);
    }

    // 3. RESTRICCIÓN ROL SUPER_ADMIN: Solo el administrador general entra a /dashboard/admin/*
    if (pathname.startsWith('/dashboard/admin') && userRole !== 'SUPER_ADMIN') {
      const url = request.nextUrl.clone();
      url.pathname = `/dashboard/area/${userDept}`;
      return NextResponse.redirect(url);
    }

    // 4. RESTRICCIÓN DE ÁREA: AREA_ADMIN u OPERATOR solo pueden acceder a su departamento asignado
    if (pathname.startsWith('/dashboard/area/')) {
      const requestedDept = pathname.split('/')[3]?.toLowerCase();

      if (userRole !== 'SUPER_ADMIN' && requestedDept && requestedDept !== userDept) {
        const url = request.nextUrl.clone();
        url.pathname = `/dashboard/area/${userDept}`;
        return NextResponse.redirect(url);
      }
    }
  }

  return supabaseResponse;
}

export const config = {
  matcher: [
    /*
     * Aplica el middleware a todas las rutas excepto archivos estáticos:
     * - _next/static (archivos estáticos compilados)
     * - _next/image (optimización de imágenes)
     * - favicon.ico (icono del navegador)
     * - Recursos públicos (svg, png, jpg, etc.)
     */
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
};