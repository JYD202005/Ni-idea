import { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';

// Definimos los íconos dinámicamente para evitar errores de SSR
const getIcons = () => {
  if (typeof window === 'undefined') return null;
  return {
    iconoDenunciaRoja: new L.Icon({
      iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-red.png',
      shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png',
      iconSize: [25, 41],
      iconAnchor: [12, 41],
      popupAnchor: [1, -34],
      shadowSize: [41, 41]
    }),
    iconoDenunciaAmarilla: new L.Icon({
      iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-gold.png',
      shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png',
      iconSize: [25, 41],
      iconAnchor: [12, 41],
      popupAnchor: [1, -34],
      shadowSize: [41, 41]
    }),
    iconoReporteVerde: new L.Icon({
      iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-green.png',
      shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png',
      iconSize: [25, 41],
      iconAnchor: [12, 41],
      popupAnchor: [1, -34],
      shadowSize: [41, 41]
    })
  };
};

interface Localizacion {
  latitud: number;
  longitud: number;
}

interface Denuncia {
  id_denuncias: number;
  descripcion: string;
  estado: string;
  prioridad: string;
  localizacion: Localizacion | null;
}

interface Reporte {
  id_reportes: number;
  descripcion: string;
  cantidad_basura_total: number;
  localizacion: Localizacion | null;
}

interface MapaReportesProps {
  denuncias: Denuncia[];
  reportes: Reporte[];
}

export function MapaReportes({ denuncias = [], reportes = [] }: MapaReportesProps) {
  if (typeof window === 'undefined') return null;
  const icons = getIcons();
  if (!icons) return null;
  const { iconoDenunciaRoja, iconoDenunciaAmarilla, iconoReporteVerde } = icons;

  // Coordenadas centrales: Puerto Peñasco, Sonora o promediar los marcadores (por simplicidad dejamos estático)
  const centroMapa: [number, number] = [31.3172, -113.5383];

  return (
    <div className="relative" style={{ height: '400px', width: '100%' }}>
      {/* Marco + fondo */}
      <div className="absolute inset-0 rounded-2xl border border-teal-100 shadow-[0_12px_45px_rgba(2,71,67,0.18)] pointer-events-none z-10" />

      {/* Leyenda flotante */}
      <div className="absolute top-4 right-4 z-[400] bg-white/95 backdrop-blur px-4 py-3 rounded-xl shadow-lg border border-slate-100">
        <h4 className="text-xs font-black text-slate-800 uppercase tracking-wider mb-2">Simbología</h4>
        <div className="flex items-center gap-2 mb-1.5">
          <div className="w-3 h-3 rounded-full bg-[#CB2B3E] shadow-sm"></div>
          <span className="text-xs font-bold text-slate-600">Punto Crítico (Rojo)</span>
        </div>
        <div className="flex items-center gap-2 mb-1.5">
          <div className="w-3 h-3 rounded-full bg-[#FFD326] shadow-sm"></div>
          <span className="text-xs font-bold text-slate-600">En Proceso (Amarillo)</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-[#2AAD27] shadow-sm"></div>
          <span className="text-xs font-bold text-slate-600">Completado/Reporte (Verde)</span>
        </div>
      </div>

      <MapContainer center={centroMapa} zoom={13} style={{ height: '100%', width: '100%', borderRadius: '10px' }} scrollWheelZoom={false}>
        <TileLayer
          attribution='&copy; OpenStreetMap'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        {/* 1. Dibujar Denuncias */}
        {denuncias.map((denuncia) => {
          if (!denuncia.localizacion?.latitud) return null;
          
          let icon = iconoDenunciaRoja;
          if (denuncia.estado === 'En Proceso') icon = iconoDenunciaAmarilla;
          if (denuncia.estado === 'Completado') icon = iconoReporteVerde;

          return (
            <Marker
              key={`den-${denuncia.id_denuncias}`}
              position={[denuncia.localizacion.latitud, denuncia.localizacion.longitud]}
              icon={icon}
            >
              <Popup className="rounded-xl">
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider ${
                  denuncia.estado === 'Completado' ? 'bg-green-100 text-green-800' :
                  denuncia.estado === 'En Proceso' ? 'bg-yellow-100 text-yellow-800' :
                  'bg-red-100 text-red-800'
                }`}>
                  Denuncia: {denuncia.estado}
                </span>
                <br /><br />
                <strong>Problema:</strong> {denuncia.descripcion} <br />
                <span className="text-xs text-slate-500">Prioridad: {denuncia.prioridad}</span>
              </Popup>
            </Marker>
          );
        })}

        {/* 2. Dibujar Reportes de Limpieza (Verde) */}
        {reportes.map((reporte) => {
          if (!reporte.localizacion?.latitud) return null;
          return (
            <Marker
              key={`rep-${reporte.id_reportes}`}
              position={[reporte.localizacion.latitud, reporte.localizacion.longitud]}
              icon={iconoReporteVerde}
            >
              <Popup className="rounded-xl">
                <span className="bg-green-100 text-green-800 text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider">
                  Informe Área Recuperada
                </span>
                <br /><br />
                <strong>Acción:</strong> {reporte.descripcion} <br />
                <span className="text-xs font-bold text-teal-700">Impacto: {reporte.cantidad_basura_total} Kg recolectados</span>
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>
    </div>
  );
}