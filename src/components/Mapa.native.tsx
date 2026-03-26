import React from 'react';
import { View, StyleSheet, Text, Dimensions } from 'react-native';
import { WebView } from 'react-native-webview';
import { Localizacion, Denuncia, Reporte } from '../types/database.types';


interface MapaReportesProps {
  denuncias: Denuncia[];
  reportes: Reporte[];
}

export const MapaReportesNative = ({ denuncias = [], reportes = [] }: MapaReportesProps) => {
  const centroMapa = [31.3172, -113.5383];

  const htmlContent = `
    <!DOCTYPE html>
    <html>
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
        <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
        <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
        <style>
          body { margin: 0; padding: 0; }
          #map { height: 100vh; width: 100vw; border-radius: 12px; }
          .leaflet-popup-content-wrapper { border-radius: 12px; padding: 8px; }
          .badge { font-size: 10px; font-weight: bold; padding: 2px 8px; border-radius: 100px; text-transform: uppercase; }
          .bg-green { background: #dcfce7; color: #166534; }
          .bg-yellow { background: #fef9c3; color: #854d0e; }
          .bg-red { background: #fee2e2; color: #991b1b; }
        </style>
      </head>
      <body>
        <div id="map"></div>
        <script>
          const map = L.map('map', { zoomControl: false }).setView([${centroMapa[0]}, ${centroMapa[1]}], 13);
          L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution: '&copy; OpenStreetMap contributors'
          }).addTo(map);

          const iconoDenunciaRoja = L.icon({
            iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-red.png',
            iconSize: [25, 41], iconAnchor: [12, 41], popupAnchor: [1, -34]
          });
          const iconoDenunciaAmarilla = L.icon({
            iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-gold.png',
            iconSize: [25, 41], iconAnchor: [12, 41], popupAnchor: [1, -34]
          });
          const iconoReporteVerde = L.icon({
            iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-green.png',
            iconSize: [25, 41], iconAnchor: [12, 41], popupAnchor: [1, -34]
          });

          const denuncias = ${JSON.stringify(denuncias)};
          const reportes = ${JSON.stringify(reportes)};

          denuncias.forEach(d => {
            if (!d.localizacion || !d.localizacion.latitud) return;
            let icon = iconoDenunciaRoja;
            let colorClass = 'bg-red';
            if (d.estado === 'En Proceso') { icon = iconoDenunciaAmarilla; colorClass = 'bg-yellow'; }
            if (d.estado === 'Completado') { icon = iconoReporteVerde; colorClass = 'bg-green'; }

            L.marker([d.localizacion.latitud, d.localizacion.longitud], { icon })
              .addTo(map)
              .bindPopup(\`
                <div style="font-family: sans-serif;">
                  <span class="badge \${colorClass}">\${d.estado}</span><br/><br/>
                  <b>Problema:</b> \${d.descripcion}<br/>
                  <small style="color: #64748b;">Prioridad: \${d.prioridad}</small>
                </div>
              \`);
          });

          reportes.forEach(r => {
            if (!r.localizacion || !r.localizacion.latitud) return;
            L.marker([r.localizacion.latitud, r.localizacion.longitud], { icon: iconoReporteVerde })
              .addTo(map)
              .bindPopup(\`
                <div style="font-family: sans-serif;">
                  <span class="badge bg-green">Área Recuperada</span><br/><br/>
                  <b>Acción:</b> \${r.descripcion}<br/>
                  <span style="color: #0d9488; font-weight: bold;">\${r.cantidad_basura_total} Kg recolectados</span>
                </div>
              \`);
          });
        </script>
      </body>
    </html>
  `;

  return (
    <View style={styles.container}>
      <View style={styles.legend}>
        <Text style={styles.legendTitle}>SIMBOLOGÍA</Text>
        <View style={styles.legendRow}>
          <View style={[styles.dot, { backgroundColor: '#CB2B3E' }]} />
          <Text style={styles.legendText}>Crítico</Text>
        </View>
        <View style={styles.legendRow}>
          <View style={[styles.dot, { backgroundColor: '#FFD326' }]} />
          <Text style={styles.legendText}>En Proceso</Text>
        </View>
        <View style={styles.legendRow}>
          <View style={[styles.dot, { backgroundColor: '#2AAD27' }]} />
          <Text style={styles.legendText}>Recuperado</Text>
        </View>
      </View>
      <WebView
        originWhitelist={['*']}
        source={{ html: htmlContent }}
        style={styles.map}
        scrollEnabled={false}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    height: 350,
    width: '100%',
    borderRadius: 24,
    overflow: 'hidden',
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    marginVertical: 12,
  },
  map: {
    flex: 1,
  },
  legend: {
    position: 'absolute',
    top: 12,
    right: 12,
    backgroundColor: 'rgba(255,255,255,0.9)',
    padding: 10,
    borderRadius: 16,
    zIndex: 10,
    borderWidth: 1,
    borderColor: '#f1f5f9',
  },
  legendTitle: {
    fontSize: 9,
    fontWeight: '900',
    color: '#1e293b',
    marginBottom: 6,
    letterSpacing: 0.5,
  },
  legendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
    gap: 6,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  legendText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#64748b',
  },
});
