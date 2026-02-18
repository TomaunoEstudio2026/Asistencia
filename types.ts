
export enum AppTab {
  DASHBOARD = 'DASHBOARD',
  FORM = 'FORM',
  FIXER = 'FIXER'
}

export interface Alumno {
  id: string;
  nombre: string;
  apellido: string;
  cursoId: string;
  pin: string;
  descriptorFacial?: number[];
  activo: boolean;
}

export interface Curso {
  id: string;
  nombre: string;
  horario: string;
  dias: string[]; // ['Lunes', 'Miércoles']
  duracionMeses: number;
  activo: boolean;
}

export interface Asistencia {
  id: string;
  alumnoId: string;
  nombreCompleto: string;
  cursoId: string;
  cursoNombre: string;
  fecha: string; // Formato DD/MM/YYYY
  hora: string;
  metodo: 'PIN' | 'FACIAL';
}

// Fix: Added missing SheetRow interface used for generic spreadsheet row representation in DataTable.tsx
export interface SheetRow {
  id: string;
  nombre: string;
  email: string;
  monto: number;
  categoria: string;
  fecha: string;
  notas?: string;
}
