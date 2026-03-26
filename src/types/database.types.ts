export interface Localizacion {
  latitud: number;
  longitud: number;
}

export interface Reporte {
  id_reportes: number;
  descripcion: string;
  cantidad_basura_total: number;
  created_at: string;
  link_bucket?: string | null;
  localizacion?: Localizacion | null;
}

export interface Denuncia {
  id_denuncias: number;
  descripcion: string;
  estado: string;
  prioridad: string;
  localizacion?: Localizacion | null;
}
