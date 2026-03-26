import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, StyleSheet, ActivityIndicator, Dimensions, TouchableOpacity } from 'react-native';
import { MainLayout } from '../components/MainLayout';
import { supabase } from '../supabaseClient';
import { 
  Users, 
  Trash2, 
  Leaf, 
  MapPin, 
  AlertTriangle, 
  CheckCircle2,
  TrendingUp,
  Package
} from 'lucide-react-native';
import Svg, { Circle } from 'react-native-svg';

const { width } = Dimensions.get('window');

// --- Sub-Components ---
const DonutChart = ({ value, total, color }: { value: number; total: number; color: string }) => {
  const size = 80;
  const strokeWidth = 8;
  const center = size / 2;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const percentage = total > 0 ? (value / total) : 0;
  const strokeDashoffset = circumference - (percentage * circumference);

  return (
    <View style={{ width: size, height: size, justifyContent: 'center', alignItems: 'center' }}>
      <Svg width={size} height={size}>
        <Circle
          cx={center}
          cy={center}
          r={radius}
          stroke="#f1f5f9"
          strokeWidth={strokeWidth}
          fill="none"
        />
        <Circle
          cx={center}
          cy={center}
          r={radius}
          stroke={color}
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          strokeLinecap="round"
          fill="none"
          rotation="-90"
          origin={`${center}, ${center}`}
        />
      </Svg>
      <View style={{ position: 'absolute' }}>
        <Text style={{ fontSize: 16, fontWeight: '900', color: '#0f172a' }}>{Math.round(percentage * 100)}%</Text>
      </View>
    </View>
  );
};

const ProgressBar = ({ label, value, max, color, unit }: { label: string; value: number; max: number; color: string; unit: string }) => (
  <View style={{ marginBottom: 16 }}>
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 }}>
      <Text style={{ fontSize: 11, fontWeight: '700', color: '#475569' }}>{label}</Text>
      <Text style={{ fontSize: 11, fontWeight: '900', color: '#1e293b' }}>{value.toLocaleString()}{unit}</Text>
    </View>
    <View style={{ height: 6, backgroundColor: '#f1f5f9', borderRadius: 10, overflow: 'hidden' }}>
      <View style={{ height: '100%', backgroundColor: color, width: `${(value / max) * 100}%`, borderRadius: 10 }} />
    </View>
  </View>
);

export const Estadisticas = () => {
  const [loading, setLoading] = useState(true);
  const [totalUsers, setTotalUsers] = useState(0);
  const [totalWaste, setTotalWaste] = useState(0);
  const [totalReports, setTotalReports] = useState(0);
  const [totalDenuncias, setTotalDenuncias] = useState(0);
  const [localitiesActive, setLocalitiesActive] = useState(0);
  const [wasteByType, setWasteByType] = useState<any[]>([]);
  const [monthlyData, setMonthlyData] = useState<any[]>([]);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    setLoading(true);

    try {
      // 1. Users
      const { count: usersCount } = await supabase.from('users').select('*', { count: 'exact', head: true });
      setTotalUsers(usersCount || 0);

      // 2. Denuncias & Reportes
      const { count: dCount } = await supabase.from('denuncias').select('*', { count: 'exact', head: true });
      const { count: rCount } = await supabase.from('reportes').select('*', { count: 'exact', head: true });
      setTotalDenuncias(dCount || 0);
      setTotalReports(rCount || 0);

      // 3. Basura total y por mes
      const { data: reportes } = await supabase.from('reportes').select('cantidad_basura_total, created_at, id_localizacion');
      let wasteSum = 0;
      const monthsMap: Record<string, number> = {
        'E': 0, 'F': 0, 'M': 0, 'A': 0, 'My': 0, 'J': 0,
        'Jl': 0, 'Ag': 0, 'S': 0, 'O': 0, 'N': 0, 'D': 0
      };
      const monthNames = ['E', 'F', 'M', 'A', 'My', 'J', 'Jl', 'Ag', 'S', 'O', 'N', 'D'];
      const uniqueLocs = new Set<number>();

      (reportes || []).forEach(r => {
        wasteSum += (r.cantidad_basura_total || 0);
        if (r.id_localizacion) uniqueLocs.add(r.id_localizacion);
        const d = new Date(r.created_at);
        const m = monthNames[d.getMonth()];
        monthsMap[m] += 1;
      });
      setTotalWaste(wasteSum);
      setLocalitiesActive(uniqueLocs.size);
      setMonthlyData(Object.entries(monthsMap).map(([month, value]) => ({ month, value })));

      // 4. Waste Breakdown
      const { data: desechos } = await supabase.from('desechos').select('cantidad, tipos_desechos(nombre, abreviatura)');
      const byType: Record<string, { total: number; abr: string }> = {};
      (desechos || []).forEach((d: any) => {
        const name = d.tipos_desechos?.nombre || 'Otro';
        if (!byType[name]) byType[name] = { total: 0, abr: d.tipos_desechos?.abreviatura || 'Kg' };
        byType[name].total += (d.cantidad || 0);
      });

      const colors = ['#14b8a6', '#22d3ee', '#60a5fa', '#94a3b8', '#34d399', '#fbbf24', '#f87171'];
      const typeArr = Object.entries(byType)
        .sort((a, b) => b[1].total - a[1].total)
        .map(([label, val], i) => ({
          label,
          value: val.total,
          unit: ' ' + val.abr,
          color: colors[i % colors.length]
        }));
      setWasteByType(typeArr);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const maxChartVal = Math.max(...monthlyData.map(d => d.value), 1);
  const maxWasteVal = wasteByType.length > 0 ? wasteByType[0].value : 1;
  const organicWaste = wasteByType.find(w => w.label.includes('Orgánic'))?.value || 0;
  const plasticWaste = wasteByType.find(w => w.label.includes('Plástic'))?.value || 0;
  const targetWaste = organicWaste + plasticWaste;
  const donutPct = totalWaste > 0 ? (targetWaste / totalWaste) : 0;

  if (loading) {
    return (
      <MainLayout>
        <View style={styles.center}>
          <ActivityIndicator color="#0d9488" size="large" />
          <Text style={styles.loadingText}>Analizando métricas...</Text>
        </View>
      </MainLayout>
    );
  }

  return (
    <MainLayout>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 40 }}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.labelMuted}>MÓDULO ANALÍTICO</Text>
          <Text style={styles.title}>Estadísticas</Text>
          <View style={styles.statusBadge}>
            <CheckCircle2 size={12} color="#059669" />
            <Text style={styles.statusText}>SISTEMA ÓPTIMO</Text>
          </View>
        </View>

        {/* KPI Cards Horizontal */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.kpiScroll}>
          <View style={styles.kpiCard}>
            <View style={[styles.iconBox, { backgroundColor: '#f0fdfa' }]}>
              <Trash2 size={16} color="#0d9488" />
            </View>
            <Text style={styles.kpiLabel}>BASURA PROCESADA</Text>
            <View style={styles.kpiValueRow}>
              <Text style={styles.kpiValue}>{totalWaste < 1000 ? totalWaste.toFixed(1) : (totalWaste / 1000).toFixed(1)}</Text>
              <Text style={styles.kpiUnit}>{totalWaste < 1000 ? 'Kg' : 'Ton'}</Text>
            </View>
          </View>

          <View style={styles.kpiCard}>
            <View style={[styles.iconBox, { backgroundColor: '#eff6ff' }]}>
              <Users size={16} color="#3b82f6" />
            </View>
            <Text style={styles.kpiLabel}>USUARIOS ACTIVOS</Text>
            <Text style={styles.kpiValue}>{totalUsers}</Text>
          </View>

          <View style={styles.kpiCard}>
            <View style={[styles.iconBox, { backgroundColor: '#ecfeff' }]}>
              <Leaf size={16} color="#0891b2" />
            </View>
            <Text style={styles.kpiLabel}>REPORTES TOTALES</Text>
            <Text style={styles.kpiValue}>{totalReports}</Text>
          </View>

          <View style={styles.kpiCard}>
            <View style={[styles.iconBox, { backgroundColor: '#fffbeb' }]}>
              <MapPin size={16} color="#d97706" />
            </View>
            <Text style={styles.kpiLabel}>ZONAS IMPACTADAS</Text>
            <Text style={styles.kpiValue}>{localitiesActive}</Text>
          </View>
        </ScrollView>

        {/* Activity Chart */}
        <View style={styles.chartCard}>
          <View style={styles.chartHeader}>
            <Text style={styles.cardTitle}>Actividad de Recolección</Text>
            <Text style={styles.cardSub}>Reportes por mes</Text>
          </View>
          <View style={styles.barChartContainer}>
            {monthlyData.map((d, i) => {
              const h = (d.value / maxChartVal) * 100 + (d.value > 0 ? 5 : 0);
              const isCurrent = i === new Date().getMonth();
              return (
                <View key={i} style={styles.barCol}>
                  <View style={[styles.bar, { height: `${h}%`, backgroundColor: isCurrent ? '#0d9488' : '#ccfbf1' }]} />
                  <Text style={styles.barLabel}>{d.month}</Text>
                </View>
              );
            })}
          </View>
        </View>

        {/* Waste Breakdown & Donut */}
        <View style={styles.row}>
          <View style={[styles.card, { flex: 1.2, backgroundColor: '#f8fafc' }]}>
            <View style={styles.sectionTitleRow}>
              <Package size={14} color="#0d9488" />
              <Text style={styles.smallTitle}>Top Categorías</Text>
            </View>
            {wasteByType.slice(0, 4).map((item, i) => (
              <ProgressBar key={i} label={item.label} value={item.value} max={maxWasteVal} color={item.color} unit={item.unit} />
            ))}
          </View>

          <View style={[styles.card, { flex: 0.8, alignItems: 'center', justifyContent: 'center' }]}>
            <DonutChart value={targetWaste} total={totalWaste} color="#10b981" />
            <Text style={styles.donutLabel}>Tasa Objetivo</Text>
          </View>
        </View>

        {/* Status Box */}
        <View style={styles.darkCard}>
          <View style={styles.darkIcon}>
            <AlertTriangle size={20} color="#5eead4" />
          </View>
          <Text style={styles.darkCardTitle}>Denuncias Activas</Text>
          <Text style={styles.darkCardText}>
            Se han recibido <Text style={{fontWeight: '900', color: '#fff'}}>{totalDenuncias}</Text> alertas ciudadanas. El sistema reporta un <Text style={{fontWeight: '900', color: '#fff'}}>{totalDenuncias > 0 ? Math.round((totalReports / totalDenuncias) * 100) : 0}%</Text> de efectividad en resolución.
          </Text>
          <TouchableOpacity style={styles.darkBtn}>
            <Text style={styles.darkBtnText}>VER MAPA</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </MainLayout>
  );
};

const styles = StyleSheet.create({
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    minHeight: 400,
  },
  loadingText: {
    marginTop: 12,
    color: '#64748b',
    fontSize: 13,
    fontWeight: '700',
  },
  header: {
    marginTop: 20,
    marginBottom: 24,
  },
  labelMuted: {
    fontSize: 9,
    fontWeight: '900',
    color: '#0d9488',
    letterSpacing: 1.5,
    marginBottom: 4,
  },
  title: {
    fontSize: 32,
    fontWeight: '900',
    color: '#0f172a',
    letterSpacing: -1,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ecfeff',
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
    marginTop: 10,
    gap: 6,
  },
  statusText: {
    fontSize: 8,
    fontWeight: '900',
    color: '#0891b2',
  },
  kpiScroll: {
    marginBottom: 24,
    marginHorizontal: -4,
  },
  kpiCard: {
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 24,
    marginRight: 12,
    width: 140,
    minHeight: 120,
    borderWidth: 1,
    borderColor: '#f1f5f9',
    justifyContent: 'space-between',
  },
  iconBox: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  kpiLabel: {
    fontSize: 9,
    fontWeight: '800',
    color: '#94a3b8',
    letterSpacing: 0.5,
  },
  kpiValueRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  kpiValue: {
    fontSize: 24,
    fontWeight: '900',
    color: '#0f172a',
  },
  kpiUnit: {
    fontSize: 11,
    fontWeight: '700',
    color: '#94a3b8',
    marginLeft: 4,
  },
  chartCard: {
    backgroundColor: '#fff',
    borderRadius: 28,
    padding: 24,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#f1f5f9',
  },
  chartHeader: {
    marginBottom: 20,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '900',
    color: '#0f172a',
  },
  cardSub: {
    fontSize: 11,
    color: '#94a3b8',
    marginTop: 2,
  },
  barChartContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    height: 120,
    paddingTop: 10,
  },
  barCol: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-end',
    height: '100%',
  },
  bar: {
    width: '60%',
    borderRadius: 8,
    minHeight: 4,
  },
  barLabel: {
    fontSize: 8,
    fontWeight: '700',
    color: '#94a3b8',
    marginTop: 8,
  },
  row: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 20,
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 28,
    padding: 20,
    borderWidth: 1,
    borderColor: '#f1f5f9',
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 16,
  },
  smallTitle: {
    fontSize: 12,
    fontWeight: '900',
    color: '#1e293b',
  },
  donutLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: '#94a3b8',
    marginTop: 10,
  },
  darkCard: {
    backgroundColor: '#0e515f',
    borderRadius: 32,
    padding: 24,
    position: 'relative',
    overflow: 'hidden',
  },
  darkIcon: {
    backgroundColor: 'rgba(255,255,255,0.1)',
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  darkCardTitle: {
    fontSize: 22,
    fontWeight: '900',
    color: '#fff',
    marginBottom: 8,
  },
  darkCardText: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.7)',
    lineHeight: 20,
    marginBottom: 20,
  },
  darkBtn: {
    backgroundColor: '#2dd4bf',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 14,
    alignSelf: 'flex-start',
  },
  darkBtnText: {
    fontSize: 11,
    fontWeight: '900',
    color: '#0e515f',
    letterSpacing: 0.5,
  },
});
