export interface MockUser {
  id: string;
  name: string;
  email: string;
  role: 'SUPER_ADMIN' | 'AREA_ADMIN' | 'OPERATOR';
  department_code: string;
  department_name: string;
}

export class MOCK_USERS {
  static list: MockUser[] = [
    {
      id: 'usr-admin-01',
      name: 'Administrador General',
      email: 'admin@cofasa.com',
      role: 'SUPER_ADMIN',
      department_code: 'ALL',
      department_name: 'Acceso Global Empresarial',
    },
    {
      id: 'usr-sol-admin',
      name: 'Ing. Pedro Ramírez (Supervisor)',
      email: 'supervisor.sol@cofasa.com',
      role: 'AREA_ADMIN',
      department_code: 'SOL',
      department_name: 'Línea Sólidos',
    },
    {
      id: 'usr-sol-op',
      name: 'Carlos Mendoza (Operador)',
      email: 'operador.sol@cofasa.com',
      role: 'OPERATOR',
      department_code: 'SOL',
      department_name: 'Línea Sólidos',
    },
    {
      id: 'usr-liq-op',
      name: 'Juan Pérez (Operador)',
      email: 'operador.liq@cofasa.com',
      role: 'OPERATOR',
      department_code: 'LIQ',
      department_name: 'Línea Líquidos',
    },
    {
      id: 'usr-cal-admin',
      name: 'Lic. María Delgado (Analista Calidad)',
      email: 'calidad@cofasa.com',
      role: 'AREA_ADMIN',
      department_code: 'CAL',
      department_name: 'Control y Aseguramiento de Calidad',
    },
    {
      id: 'usr-mant-op',
      name: 'TÉC. Roberto Gómez (Mantenimiento)',
      email: 'mantenimiento@cofasa.com',
      role: 'OPERATOR',
      department_code: 'MANT',
      department_name: 'Mantenimiento e Ingeniería',
    },
    {
      id: 'usr-alm-op',
      name: 'Luis Hernández (Almacén)',
      email: 'almacen@cofasa.com',
      role: 'OPERATOR',
      department_code: 'ALM',
      department_name: 'Almacén General',
    },
  ];

  static getByEmail(email: string): MockUser {
    return (
      this.list.find((u) => u.email.toLowerCase() === email.toLowerCase()) ||
      this.list[0]
    );
  }
}