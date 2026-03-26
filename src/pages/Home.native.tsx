import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  Image,
  StyleSheet,
  Dimensions,
} from 'react-native';
import { MainLayout } from '../components/MainLayout';
import { supabase } from '../supabaseClient';

const { width } = Dimensions.get('window');
const cardWidth = width - 40;

export const Home = () => {
  const [localidad, setLocalidad] = useState<string>('Puerto Peñasco');
  const [basuraTotalTon, setBasuraTotalTon] = useState<string>('0.0');
  const [usuariosActivos, setUsuariosActivos] = useState<number>(0);
  const [areasRecuperadas, setAreasRecuperadas] = useState<number>(0);
  const [puntosPendientes, setPuntosPendientes] = useState<number>(0);
  const [topBasura, setTopBasura] = useState<
    { nombre: string; porcentaje: number; color: string }[]
  >([]);
  const [rachaMeses, setRachaMeses] = useState<
    { mes: string; porcentaje: number; count: number }[]
  >([]);

  // Fetch data (same logic as web version)
  useEffect(() => {
    async function fetchEstadisticas() {
      if (!localidad) return;

      const { data: reportes } = await supabase
        .from('reportes')
        .select(
          `cantidad_basura_total, id_user, updated_at, localizacion!inner( ciudad!inner(nombre) )`
        )
        .eq('localizacion.ciudad.nombre', localidad);

      if (reportes) {
        setAreasRecuperadas(reportes.length);
        const sumaKg = reportes.reduce(
          (acc, rep) => acc + (rep.cantidad_basura_total || 0),
          0
        );
        setBasuraTotalTon((sumaKg / 1000).toFixed(1));

        // Racha Ecológica
        const mesesNombres = ['Ene','Feb','Mar','Abr','May','Jun','Jul','Ago','Sep','Oct','Nov','Dic'];
        const hoy = new Date();
        const ultimos5Meses: { mes: string; year: number; count: number }[] = [];
        for (let i = 4; i >= 0; i--) {
          const d = new Date(hoy.getFullYear(), hoy.getMonth() - i, 1);
          ultimos5Meses.push({ mes: mesesNombres[d.getMonth()], year: d.getFullYear(), count: 0 });
        }
        reportes.forEach((rep) => {
          const fechaRep = new Date(rep.updated_at);
          const mesIndex = ultimos5Meses.findIndex(
            (m) => m.mes === mesesNombres[fechaRep.getMonth()] && m.year === fechaRep.getFullYear()
          );
          if (mesIndex !== -1) ultimos5Meses[mesIndex].count += 1;
        });
        const maxCount = Math.max(...ultimos5Meses.map((m) => m.count), 1);
        setRachaMeses(
          ultimos5Meses.map((m) => ({
            mes: m.mes,
            count: m.count,
            porcentaje: Math.max((m.count / maxCount) * 100, 10),
          }))
        );
      }

      const { count: countDenuncias } = await supabase
        .from('denuncias')
        .select(`id_denuncias, localizacion!inner(ciudad!inner(nombre))`, { count: 'exact', head: true })
        .eq('estado', 'Pendiente')
        .eq('localizacion.ciudad.nombre', localidad);
      setPuntosPendientes(countDenuncias || 0);

      const { data: contribuyentes } = await supabase
        .from('contribuyentes')
        .select(`id_user, reportes!inner( localizacion!inner(ciudad!inner(nombre)) )`)
        .eq('estado', 'Aceptado')
        .eq('reportes.localizacion.ciudad.nombre', localidad);

      const usuariosUnicos = new Set([
        ...(reportes?.map((r) => r.id_user) || []),
        ...(contribuyentes?.map((c: any) => c.id_user) || []),
      ]);
      setUsuariosActivos(usuariosUnicos.size);

      const { data: desechos } = await supabase
        .from('desechos')
        .select(`cantidad, tipos_desechos(nombre), reportes!inner( localizacion!inner(ciudad!inner(nombre)) )`)
        .eq('reportes.localizacion.ciudad.nombre', localidad);

      if (desechos && desechos.length > 0) {
        const totalesPorTipo: Record<string, number> = {};
        let sumaTotal = 0;
        desechos.forEach((d: any) => {
          const nombreTipo = d.tipos_desechos?.nombre || 'Otros';
          const cant = d.cantidad || 0;
          totalesPorTipo[nombreTipo] = (totalesPorTipo[nombreTipo] || 0) + cant;
          sumaTotal += cant;
        });
        const colores = ['#22d3ee', '#4ade80', '#F4A261', '#5eead4'];
        const listado = Object.keys(totalesPorTipo)
          .map((nombre) => ({ nombre, cantidad: totalesPorTipo[nombre], porcentaje: sumaTotal > 0 ? Math.round((totalesPorTipo[nombre] / sumaTotal) * 100) : 0 }))
          .sort((a, b) => b.cantidad - a.cantidad)
          .slice(0, 3)
          .map((item, index) => ({ ...item, color: colores[index % colores.length] }));
        setTopBasura(listado);
      } else {
        setTopBasura([]);
      }
    }
    const timer = setTimeout(() => {
      fetchEstadisticas();
    }, 350);
    return () => clearTimeout(timer);
  }, [localidad]);

  return (
    <MainLayout>
      {/* Title Section */}
      <View style={styles.titleSection}>
        <Text style={styles.mainTitle}>Proyectos Activos</Text>
        <Text style={styles.linkText}>Ver Todos los Programas</Text>
      </View>

      {/* Project Cards */}
      <View style={styles.projectCard}>
        <Image
          source={{ uri: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=800&auto=format&fit=crop&q=60' }}
          style={styles.projectImage}
        />
        <View style={styles.badge}>
          <Text style={styles.badgeText}>EN PROCESO</Text>
        </View>
      </View>

      <View style={styles.projectCard}>
        <Image
          source={{ uri: 'https://images.unsplash.com/photo-1509391366360-2e959784a276?w=800&auto=format&fit=crop&q=60' }}
          style={styles.projectImage}
        />
        <View style={styles.badge}>
          <Text style={styles.badgeText}>90% FINANCIADO</Text>
        </View>
      </View>

      <View style={styles.projectCard}>
        <Image
          source={{ uri: 'https://images.unsplash.com/photo-1518837695005-2083093ee35b?w=800&auto=format&fit=crop&q=60' }}
          style={[styles.projectImage, { opacity: 0.7 }]}
        />
        <View style={[styles.projectCard, { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(19,78,74,0.4)', borderRadius: 24, zIndex: 0 }]} />
        <View style={styles.badge}>
          <Text style={styles.badgeText}>NUEVO LANZAMIENTO</Text>
        </View>
      </View>

      {/* Problem & Solution */}
      <View style={styles.sectionBlock}>
        <Text style={styles.sectionTitle}>El Problema y Nuestra Solución</Text>
        <Text style={styles.bodyText}>
          Nuestro entorno merece tecnología de primer nivel. Los residuos abandonados afectan nuestro ecosistema local y la imagen de nuestra comunidad.
          {'\n\n'}
          G.E.M.A.R es una plataforma digital 100% gratuita diseñada para que ciudadanos locales y visitantes trabajen en equipo con los gestores de limpieza.
        </Text>
      </View>

      {/* Impacto Header */}
      <View style={styles.sectionBlock}>
        <Text style={styles.mainTitle}>
          Impacto <Text style={styles.accentItalic}>Ambiental</Text>
        </Text>
        <Text style={styles.subLabel}>📍 {localidad}</Text>
      </View>

      {/* Stats Cards */}
      <View style={styles.statCard}>
        <Text style={styles.statLabel}>RESIDUOS RETIRADOS DEL ECOSISTEMA</Text>
        <Text style={styles.statValue}>
          {basuraTotalTon} <Text style={styles.statUnit}>Ton</Text>
        </Text>
        <Text style={styles.statFooter}>
          ¡Equivale al peso de {Math.max(0, Math.round(parseFloat(basuraTotalTon) / 1.2))} autos compactos!
        </Text>
      </View>

      <View style={styles.statCardRow}>
        <View style={styles.orangeCircle}>
          <Text style={styles.orangeCircleText}>👥</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.statLabel}>FUERZA CIUDADANA</Text>
          <Text style={styles.statValue}>
            {usuariosActivos} <Text style={styles.statSmall}>Héroes activos</Text>
          </Text>
          <Text style={styles.statFooterLight}>Colaborando en {localidad}</Text>
        </View>
      </View>

      {/* Top Basura - Dark Card */}
      <View style={styles.darkCard}>
        <Text style={styles.darkCardTitle}>Lo que más{'\n'}recuperamos</Text>
        <Text style={styles.darkCardSub}>Clasificación de residuos en la zona.</Text>
        {topBasura.length > 0 ? (
          topBasura.map((item, index) => (
            <View key={index} style={{ marginTop: 16 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 }}>
                <Text style={styles.barLabel}>{item.nombre}</Text>
                <Text style={styles.barPercent}>{item.porcentaje}%</Text>
              </View>
              <View style={styles.barTrack}>
                <View style={[styles.barFill, { width: `${item.porcentaje}%`, backgroundColor: item.color }]} />
              </View>
            </View>
          ))
        ) : (
          <Text style={styles.darkCardSub}>No hay datos registrados en {localidad}.</Text>
        )}
      </View>

      {/* Zonas Recuperadas */}
      <View style={styles.lightCard}>
        <Text style={styles.sectionTitle}>Zonas Recuperadas</Text>
        <Text style={styles.bigNumber}>{areasRecuperadas}</Text>
        <Text style={styles.statSmall}>ÁREAS LIMPIAS</Text>
        {puntosPendientes > 0 ? (
          <View style={styles.warningBadge}>
            <Text style={styles.warningText}>{puntosPendientes} puntos críticos en atención</Text>
          </View>
        ) : (
          <View style={styles.okBadge}>
            <Text style={styles.okText}>¡Todo limpio por ahora!</Text>
          </View>
        )}

        {/* Mini Bar Chart */}
        <View style={styles.chartRow}>
          {rachaMeses.map((mes, index) => {
            const isLast = index === rachaMeses.length - 1;
            return (
              <View key={index} style={styles.chartCol}>
                <Text style={styles.chartLabel}>{mes.mes}</Text>
                <View
                  style={[
                    styles.chartBar,
                    {
                      height: Math.max(mes.porcentaje * 0.8, 8),
                      backgroundColor: isLast ? '#134e4a' : '#0d9488',
                    },
                  ]}
                />
              </View>
            );
          })}
        </View>
        <Text style={styles.chartFooter}>
          {rachaMeses.length > 0 &&
          rachaMeses[rachaMeses.length - 1].count >
            (rachaMeses[rachaMeses.length - 2]?.count || 0)
            ? '📈 Creciendo'
            : '📊 Estable'}
        </Text>
      </View>
    </MainLayout>
  );
};

const styles = StyleSheet.create({
  titleSection: {
    marginTop: 12,
    marginBottom: 12,
  },
  mainTitle: {
    fontSize: 28,
    fontWeight: '900',
    color: '#0f172a',
    letterSpacing: -0.5,
  },
  accentItalic: {
    fontStyle: 'italic',
    color: '#0f766e',
  },
  linkText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#115e59',
    marginTop: 4,
    textDecorationLine: 'underline',
  },
  projectCard: {
    borderRadius: 24,
    overflow: 'hidden',
    marginBottom: 16,
    position: 'relative',
  },
  projectImage: {
    width: '100%',
    height: 220,
    borderRadius: 24,
  },
  badge: {
    position: 'absolute',
    top: 20,
    left: 20,
    backgroundColor: 'rgba(255,255,255,0.95)',
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 20,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#334155',
    letterSpacing: 1.5,
    textTransform: 'uppercase',
  },
  sectionBlock: {
    marginTop: 24,
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 22,
    fontWeight: '900',
    color: '#0f172a',
    marginBottom: 8,
  },
  bodyText: {
    fontSize: 14,
    color: '#64748b',
    lineHeight: 22,
    fontWeight: '500',
  },
  subLabel: {
    fontSize: 13,
    color: '#64748b',
    fontWeight: '600',
    marginTop: 4,
  },
  statCard: {
    backgroundColor: '#fff',
    borderRadius: 24,
    padding: 20,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#f1f5f9',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  statCardRow: {
    backgroundColor: '#fff',
    borderRadius: 24,
    padding: 20,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    borderWidth: 1,
    borderColor: '#f1f5f9',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  orangeCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#F4A261',
    alignItems: 'center',
    justifyContent: 'center',
  },
  orangeCircleText: {
    fontSize: 24,
  },
  statLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: '#64748b',
    letterSpacing: 1,
    textTransform: 'uppercase',
    marginBottom: 6,
  },
  statValue: {
    fontSize: 32,
    fontWeight: '900',
    color: '#0f172a',
  },
  statUnit: {
    fontSize: 20,
    fontWeight: '500',
    color: '#64748b',
  },
  statSmall: {
    fontSize: 12,
    fontWeight: '700',
    color: '#64748b',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  statFooter: {
    fontSize: 10,
    fontWeight: '700',
    color: '#94a3b8',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
    paddingTop: 8,
  },
  statFooterLight: {
    fontSize: 10,
    color: '#94a3b8',
    fontWeight: '500',
    marginTop: 2,
  },
  darkCard: {
    backgroundColor: '#115e59',
    borderRadius: 24,
    padding: 24,
    marginBottom: 12,
  },
  darkCardTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: '#fff',
    marginBottom: 4,
    lineHeight: 30,
  },
  darkCardSub: {
    fontSize: 13,
    color: 'rgba(204,251,241,0.7)',
    fontWeight: '500',
    marginTop: 8,
  },
  barLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: 'rgba(204,251,241,0.8)',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  barPercent: {
    fontSize: 13,
    fontWeight: '700',
    color: '#fff',
  },
  barTrack: {
    width: '100%',
    height: 8,
    backgroundColor: 'rgba(19,78,74,0.5)',
    borderRadius: 4,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    borderRadius: 4,
  },
  lightCard: {
    backgroundColor: '#DCEAEF',
    borderRadius: 24,
    padding: 24,
    marginBottom: 24,
  },
  bigNumber: {
    fontSize: 48,
    fontWeight: '900',
    color: '#0f172a',
  },
  warningBadge: {
    backgroundColor: '#fee2e2',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    alignSelf: 'flex-start',
    marginTop: 8,
  },
  warningText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#ef4444',
  },
  okBadge: {
    backgroundColor: '#d1fae5',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    alignSelf: 'flex-start',
    marginTop: 8,
  },
  okText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#059669',
  },
  chartRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    marginTop: 20,
    height: 100,
    paddingHorizontal: 4,
  },
  chartCol: {
    alignItems: 'center',
    flex: 1,
    justifyContent: 'flex-end',
  },
  chartLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: '#475569',
    marginBottom: 6,
  },
  chartBar: {
    width: '60%',
    borderTopLeftRadius: 8,
    borderTopRightRadius: 8,
    minHeight: 8,
  },
  chartFooter: {
    fontSize: 14,
    fontWeight: '800',
    color: '#134e4a',
    textAlign: 'right',
    marginTop: 12,
    borderTopWidth: 2,
    borderTopColor: 'rgba(148,163,184,0.2)',
    paddingTop: 12,
  },
});
