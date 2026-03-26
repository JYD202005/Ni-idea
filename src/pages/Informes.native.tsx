import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  Alert,
  TextInput,
  Image,
  Dimensions,
} from 'react-native';
import { MainLayout } from '../components/MainLayout';
import { supabase } from '../supabaseClient';
import { 
  ClipboardList, 
  FileText, 
  Trash2, 
  Plus, 
  AlertTriangle,
  Package,
  Layers,
  ArrowUpRight,
  ShieldCheck
} from 'lucide-react-native';
import { MapaReportesNative } from '../components/Mapa.native';
import { Reporte, Denuncia } from '../types/database.types';

const { width } = Dimensions.get('window');

interface TipoDesecho {
  id_tipos_desechos: number;
  nombre: string;
  abreviatura: string;
}

interface DesechoRow {
  id_tipo: number;
  nombre: string;
  cantidad: number;
  abreviatura: string;
}

interface WasteByType {
  nombre: string;
  total: number;
  abreviatura: string;
}

export default function Informes() {
  const [totalWaste, setTotalWaste] = useState(0);
  const [totalReportes, setTotalReportes] = useState(0);
  const [totalDenuncias, setTotalDenuncias] = useState(0);
  const [wasteByType, setWasteByType] = useState<WasteByType[]>([]);
  const [denuncias, setDenuncias] = useState<Denuncia[]>([]);

  const [showForm, setShowForm] = useState(false);
  const [tipos, setTipos] = useState<TipoDesecho[]>([]);
  const [descripcion, setDescripcion] = useState('');
  const [desechos, setDesechos] = useState<DesechoRow[]>([]);
  const [empresaResiduo, setEmpresaResiduo] = useState('');

  const [loading, setLoading] = useState(false);
  const [loadingData, setLoadingData] = useState(true);
  const [reportes, setReportes] = useState<Reporte[]>([]);

  useEffect(() => {
    fetchAll();
  }, []);

  const fetchAll = async () => {
    setLoadingData(true);
    await Promise.all([fetchKPIs(), fetchTipos(), fetchReportes(), fetchDenuncias()]);
    setLoadingData(false);
  };

  const fetchKPIs = async () => {
    // Total waste
    const { data: wasteData } = await supabase.from('reportes').select('cantidad_basura_total');
    const total = (wasteData || []).reduce((acc, r) => acc + (r.cantidad_basura_total || 0), 0);
    setTotalWaste(total);

    // Total counts
    const { count: rCount } = await supabase.from('reportes').select('*', { count: 'exact', head: true });
    setTotalReportes(rCount || 0);

    const { count: dCount } = await supabase.from('denuncias').select('*', { count: 'exact', head: true });
    setTotalDenuncias(dCount || 0);

    // Waste by type
    const { data: desechosData } = await supabase
        .from('desechos')
        .select('cantidad, tipos_desechos(nombre, abreviatura)');
    
    const byType: Record<string, { total: number; abreviatura: string }> = {};
    (desechosData || []).forEach((d: any) => {
        const name = d.tipos_desechos?.nombre || 'Otro';
        const abr = d.tipos_desechos?.abreviatura || 'Kg';
        if (!byType[name]) byType[name] = { total: 0, abreviatura: abr };
        byType[name].total += d.cantidad || 0;
    });
    setWasteByType(Object.entries(byType).map(([nombre, v]) => ({ nombre, ...v })).sort((a, b) => b.total - a.total));
  };

  const fetchTipos = async () => {
    const { data } = await supabase.from('tipos_desechos').select('*').order('nombre');
    setTipos(data || []);
  };

  const fetchReportes = async () => {
    const { data } = await supabase
      .from('reportes')
      .select('id_reportes, descripcion, cantidad_basura_total, created_at, link_bucket, localizacion')
      .order('created_at', { ascending: false })
      .limit(10);
    setReportes(data || []);
  };

  const fetchDenuncias = async () => {
    const { data } = await supabase
      .from('denuncias')
      .select('id_denuncias, descripcion, estado, prioridad, localizacion');
    setDenuncias(data || []);
  };

  const addDesechoRow = () => {
    if (tipos.length === 0) return;
    setDesechos([
      ...desechos,
      {
        id_tipo: tipos[0].id_tipos_desechos,
        nombre: tipos[0].nombre,
        cantidad: 0,
        abreviatura: tipos[0].abreviatura,
      },
    ]);
  };

  const updateDesecho = (index: number, field: string, value: any) => {
    const updated = [...desechos];
    if (field === 'id_tipo') {
      const tipo = tipos.find((t) => t.id_tipos_desechos === value);
      updated[index] = {
        ...updated[index],
        id_tipo: value,
        nombre: tipo?.nombre || '',
        abreviatura: tipo?.abreviatura || 'Kg',
      };
    } else {
      updated[index] = { ...updated[index], [field]: value };
    }
    setDesechos(updated);
  };

  const removeDesecho = (index: number) => {
    setDesechos(desechos.filter((_, i) => i !== index));
  };

  const handleSubmit = async () => {
    if (!descripcion.trim()) {
      Alert.alert('Error', 'Agrega una descripción.');
      return;
    }
    if (desechos.length === 0) {
      Alert.alert('Error', 'Agrega al menos un tipo de desecho.');
      return;
    }

    setLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Debes iniciar sesión.');

      const cantidadTotal = desechos.reduce((acc, d) => acc + d.cantidad, 0);

      const { data: reporte, error: repErr } = await supabase
        .from('reportes')
        .insert({
          id_user: user.id,
          descripcion: descripcion.trim(),
          cantidad_basura_total: cantidadTotal,
          link_bucket: null, // Photo upload not implemented in this step but stubbed
        })
        .select('id_reportes')
        .single();

      if (repErr) throw repErr;

      const desechosInsert = desechos.map((d) => ({
        id_reporte: reporte.id_reportes,
        id_tipo_desecho: d.id_tipo,
        cantidad: d.cantidad,
      }));
      await supabase.from('desechos').insert(desechosInsert);

      if (empresaResiduo.trim()) {
        await supabase.from('tickets').insert({
          id_user: user.id,
          empresa_residuo: empresaResiduo.trim(),
          cantidad: cantidadTotal,
          link_ticket: null,
        });
      }

      Alert.alert('Éxito', '¡Informe registrado correctamente!');
      setShowForm(false);
      setDescripcion('');
      setDesechos([]);
      setEmpresaResiduo('');
      fetchAll();
    } catch (err: any) {
      Alert.alert('Error', err.message);
    }
    setLoading(false);
  };

  const maxWaste = Math.max(...wasteByType.map(w => w.total), 1);

  return (
    <MainLayout>
      <View style={styles.headerRow}>
        <View style={{ flex: 1 }}>
          <Text style={styles.labelMuted as any}>MÓDULO ADMINISTRATIVO</Text>
          <Text style={styles.pageTitle as any}>Informes</Text>
        </View>
        <TouchableOpacity
          style={[styles.newBtn, showForm && { backgroundColor: '#f8fafc', borderWidth: 1, borderColor: '#e2e8f0' }]}
          onPress={() => setShowForm(!showForm)}
        >
          <Text style={[styles.newBtnText, showForm && { color: '#64748b' }]}>
            {showForm ? 'Cerrar' : '+ Nuevo'}
          </Text>
        </TouchableOpacity>
      </View>

      {loadingData ? (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', minHeight: 400 }}>
          <ActivityIndicator color="#0d9488" size="large" />
          <Text style={{ marginTop: 12, color: '#64748b', fontSize: 13, fontWeight: '600' }}>Cargando datos...</Text>
        </View>
      ) : (
        <ScrollView showsVerticalScrollIndicator={false}>
          {/* Enhanced KPIs Cards */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.kpiScroll}>
            <View style={[styles.kpiCard, { backgroundColor: '#0e515f' }]}>
              <Text style={[styles.kpiLabel as any, { color: 'rgba(255,255,255,0.6)' }]}>SCORE</Text>
              <Text style={[styles.kpiValue as any, { color: '#fff' }]}>
                {totalReportes > 0 ? Math.min(Math.round(totalReportes * 8.8), 100) : 0}
              </Text>
              <Text style={{ color: 'rgba(255,255,255,0.5)', fontSize: 9, marginTop: 4 }}>Resiliencia GEMAR</Text>
            </View>

            <View style={styles.kpiCard}>
              <View style={styles.iconBadge}><ClipboardList size={12} color="#64748b" /></View>
              <Text style={styles.kpiLabel as any}>BASURA TOTAL</Text>
              <View style={{ flexDirection: 'row', alignItems: 'baseline' }}>
                <Text style={styles.kpiValue}>{totalWaste.toLocaleString()}</Text>
                <Text style={styles.kpiUnit}>Kg</Text>
              </View>
            </View>

            <View style={styles.kpiCard}>
              <View style={styles.iconBadge}><FileText size={12} color="#64748b" /></View>
              <Text style={styles.kpiLabel}>INFORMES</Text>
              <Text style={styles.kpiValue}>{totalReportes}</Text>
            </View>

            <View style={styles.kpiCard}>
              <View style={styles.iconBadge}><AlertTriangle size={12} color="#64748b" /></View>
              <Text style={styles.kpiLabel}>DENUNCIAS</Text>
              <Text style={styles.kpiValue}>{totalDenuncias}</Text>
            </View>
          </ScrollView>

          {/* Map Integration */}
          {!showForm && (
            <View style={styles.mapSection}>
              <View style={styles.sectionHeader}>
                <Layers size={18} color="#0d9488" />
                <Text style={styles.sectionTitle}>Puntos de Intervención</Text>
              </View>
              <MapaReportesNative denuncias={denuncias} reportes={reportes} />
            </View>
          )}

          {/* Form */}
          {showForm && (
            <View style={styles.formCard}>
              <Text style={styles.formTitle}>Nuevo Informe de Residuos</Text>
              <Text style={styles.labelText}>DESCRIPCIÓN</Text>
              <TextInput
                style={[styles.input, { height: 100, textAlignVertical: 'top' }]}
                value={descripcion}
                onChangeText={setDescripcion}
                placeholder="Describe el informe de recolección..."
                multiline
              />

              <View style={styles.rowBetween}>
                <Text style={styles.labelText}>DESGLOSE DE DESECHOS</Text>
                <TouchableOpacity onPress={addDesechoRow} style={styles.addButton}>
                  <Plus size={14} color="#0d9488" />
                  <Text style={styles.addText}>Agregar</Text>
                </TouchableOpacity>
              </View>

              {desechos.length === 0 ? (
                <View style={styles.emptyFormState}>
                  <Package size={32} color="#e2e8f0" />
                  <Text style={styles.emptyFormText}>Agrega los tipos de desecho</Text>
                </View>
              ) : (
                <View style={styles.desechosContainer}>
                  {desechos.map((d, index) => (
                    <View key={index} style={styles.desechoRow}>
                      <TouchableOpacity 
                        style={styles.pickerContainer}
                        onPress={() => {
                          Alert.alert(
                            'Selecciona Tipo',
                            'Selecciona el desecho recolectado:',
                            tipos.map(t => ({ 
                              text: t.nombre, 
                              onPress: () => updateDesecho(index, 'id_tipo', t.id_tipos_desechos) 
                            }))
                          );
                        }}
                      >
                        <Text style={styles.tipoPickerText} numberOfLines={1}>
                          {d.nombre || 'Seleccionar'}
                        </Text>
                      </TouchableOpacity>
                      <TextInput
                        style={styles.inputDesecho}
                        value={d.cantidad.toString()}
                        onChangeText={(val) => updateDesecho(index, 'cantidad', parseFloat(val) || 0)}
                        keyboardType="numeric"
                        placeholder="0"
                      />
                      <Text style={styles.unitText}>{d.abreviatura}</Text>
                      <TouchableOpacity onPress={() => removeDesecho(index)} style={styles.removeCircle}>
                        <Plus size={16} color="#ef4444" style={{ transform: [{ rotate: '45deg' }] }} />
                      </TouchableOpacity>
                    </View>
                  ))}
                  <View style={styles.formTotal}>
                    <Text style={styles.formTotalLabel}>Total:</Text>
                    <Text style={styles.formTotalValue}>
                      {desechos.reduce((acc, cur) => acc + cur.cantidad, 0).toFixed(1)} unidades
                    </Text>
                  </View>
                </View>
              )}

              <Text style={styles.labelText}>EMPRESA RESIDUO (OPCIONAL)</Text>
              <TextInput
                style={styles.input}
                value={empresaResiduo}
                onChangeText={setEmpresaResiduo}
                placeholder="Ej. CleanCity SA"
              />

              <TouchableOpacity style={styles.submitBtn} onPress={handleSubmit} disabled={loading}>
                {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.submitBtnText}>Registrar Informe</Text>}
              </TouchableOpacity>
            </View>
          )}

          {/* Waste by Type Chart & Recent Reports */}
          {!showForm && (
            <>
              <View style={styles.listCard}>
                <View style={styles.sectionHeader}>
                  <Trash2 size={18} color="#0d9488" />
                  <Text style={styles.sectionTitle}>Residuos por Categoría</Text>
                </View>
                {wasteByType.length === 0 ? (
                  <Text style={styles.emptyText}>Sin datos aún</Text>
                ) : (
                  <View style={{ marginTop: 8 }}>
                    {wasteByType.slice(0, 5).map((w, i) => (
                      <View key={i} style={styles.chartRow}>
                        <View style={styles.chartLabelRow}>
                          <Text style={styles.chartLabel}>{w.nombre}</Text>
                          <Text style={styles.chartValue}>{w.total.toLocaleString()} {w.abreviatura}</Text>
                        </View>
                        <View style={styles.progressBarBg}>
                          <View 
                            style={[
                              styles.progressBarFill, 
                              { width: `${Math.max((w.total / maxWaste) * 100, 2)}%` }
                            ]} 
                          />
                        </View>
                      </View>
                    ))}
                  </View>
                )}
              </View>

              <View style={[styles.listCard, { marginBottom: 60 }]}>
                <View style={styles.sectionHeader}>
                  <ShieldCheck size={18} color="#0d9488" />
                  <Text style={styles.sectionTitle}>Informes Recientes</Text>
                </View>
                {reportes.length === 0 ? (
                  <Text style={styles.emptyText}>No hay informes registrados</Text>
                ) : (
                  reportes.map((r) => (
                    <View key={r.id_reportes} style={styles.reportRow}>
                      {r.link_bucket ? (
                        <Image source={{ uri: r.link_bucket }} style={styles.reportImg} />
                      ) : (
                        <View style={styles.reportImgBox}>
                          <FileText size={20} color="#0d9488" />
                        </View>
                      )}
                      <View style={styles.reportTextCont}>
                        <Text style={styles.reportDesc} numberOfLines={1}>{r.descripcion}</Text>
                        <Text style={styles.reportDate}>
                          {new Date(r.created_at).toLocaleDateString('es-MX', { day: 'numeric', month: 'short', year: 'numeric' })}
                        </Text>
                      </View>
                      <View style={styles.reportAmountBox}>
                        <Text style={styles.reportAmount}>{r.cantidad_basura_total?.toLocaleString() || 0}</Text>
                        <Text style={styles.reportUnit}>KG TOTAL</Text>
                      </View>
                    </View>
                  ))
                )}
              </View>
            </>
          )}
        </ScrollView>
      )}
    </MainLayout>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 24,
    paddingHorizontal: 4,
  },
  labelMuted: {
    fontSize: 9,
    fontWeight: '900',
    color: '#0d9488',
    letterSpacing: 2,
    marginBottom: 4,
  },
  pageTitle: {
    fontSize: 32,
    fontWeight: '900',
    color: '#0f172a',
    letterSpacing: -1,
  },
  newBtn: {
    backgroundColor: '#134e4a',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 16,
    shadowColor: '#134e4a',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  newBtnText: {
    color: '#fff',
    fontWeight: '800',
    fontSize: 14,
  },
  kpiScroll: {
    paddingBottom: 24,
  },
  kpiCard: {
    backgroundColor: '#fff',
    borderRadius: 24,
    padding: 20,
    marginRight: 16,
    minWidth: 140,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.05,
    shadowRadius: 15,
    elevation: 3,
    borderWidth: 1,
    borderColor: '#f1f5f9',
  },
  iconBadge: {
    width: 24,
    height: 24,
    borderRadius: 8,
    backgroundColor: '#f8fafc',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  kpiLabel: {
    fontSize: 9,
    fontWeight: '800',
    color: '#94a3b8',
    letterSpacing: 1,
    marginBottom: 4,
  },
  kpiValue: {
    fontSize: 26,
    fontWeight: '900',
    color: '#0f172a',
    letterSpacing: -0.5,
  },
  kpiUnit: {
    fontSize: 12,
    fontWeight: '800',
    color: '#94a3b8',
    marginLeft: 4,
    marginBottom: 4,
  },
  mapSection: {
    marginBottom: 24,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 16,
    paddingHorizontal: 4,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '900',
    color: '#0f172a',
    letterSpacing: -0.3,
  },
  formCard: {
    backgroundColor: '#fff',
    borderRadius: 32,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 20 },
    shadowOpacity: 0.08,
    shadowRadius: 30,
    elevation: 10,
    marginBottom: 40,
    borderWidth: 1,
    borderColor: '#f1f5f9',
  },
  formTitle: {
    fontSize: 20,
    fontWeight: '900',
    color: '#0f172a',
    marginBottom: 24,
    letterSpacing: -0.5,
  },
  labelText: {
    fontSize: 9,
    fontWeight: '900',
    color: '#94a3b8',
    letterSpacing: 1.5,
    marginBottom: 10,
    marginTop: 18,
  },
  input: {
    backgroundColor: '#f8fafc',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 14,
    color: '#0f172a',
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 6,
  },
  addText: {
    color: '#0d9488',
    fontWeight: '900',
    fontSize: 12,
  },
  emptyFormState: {
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: '#f1f5f9',
    borderRadius: 20,
    padding: 40,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 12,
  },
  emptyFormText: {
    color: '#94a3b8',
    fontSize: 13,
    fontWeight: '700',
    marginTop: 12,
  },
  desechosContainer: {
    marginTop: 12,
    gap: 12,
  },
  desechoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#f8fafc',
    padding: 10,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#f1f5f9',
  },
  pickerContainer: {
    flex: 1,
    backgroundColor: '#fff',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  tipoPickerText: {
    fontSize: 13,
    color: '#1e293b',
    fontWeight: '700',
  },
  inputDesecho: {
    width: 65,
    backgroundColor: '#fff',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    paddingHorizontal: 8,
    paddingVertical: 10,
    textAlign: 'center',
    fontSize: 14,
    fontWeight: '800',
    color: '#0f172a',
  },
  unitText: {
    fontSize: 11,
    fontWeight: '900',
    color: '#94a3b8',
    width: 25,
  },
  removeCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#fee2e2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  formTotal: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    gap: 8,
    marginTop: 8,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
  },
  formTotalLabel: {
    fontSize: 12,
    fontWeight: '800',
    color: '#94a3b8',
  },
  formTotalValue: {
    fontSize: 15,
    fontWeight: '900',
    color: '#0f172a',
  },
  submitBtn: {
    backgroundColor: '#134e4a',
    borderRadius: 20,
    paddingVertical: 18,
    alignItems: 'center',
    marginTop: 32,
    shadowColor: '#134e4a',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 6,
  },
  submitBtnText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  listCard: {
    backgroundColor: '#fff',
    borderRadius: 32,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 15,
    elevation: 3,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#f1f5f9',
  },
  chartRow: {
    marginBottom: 16,
  },
  chartLabelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  chartLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#475569',
  },
  chartValue: {
    fontSize: 12,
    fontWeight: '900',
    color: '#1e293b',
  },
  progressBarBg: {
    height: 8,
    backgroundColor: '#f1f5f9',
    borderRadius: 100,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: '#0d9488',
    borderRadius: 100,
  },
  emptyText: {
    textAlign: 'center',
    color: '#94a3b8',
    fontSize: 14,
    fontWeight: '600',
    marginTop: 20,
    paddingBottom: 20,
  },
  reportRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  reportImg: {
    width: 48,
    height: 48,
    borderRadius: 16,
  },
  reportImgBox: {
    width: 48,
    height: 48,
    borderRadius: 16,
    backgroundColor: '#f0fdfa',
    alignItems: 'center',
    justifyContent: 'center',
  },
  reportTextCont: {
    flex: 1,
  },
  reportDesc: {
    fontSize: 14,
    fontWeight: '800',
    color: '#1e293b',
    letterSpacing: -0.2,
  },
  reportDate: {
    fontSize: 12,
    color: '#94a3b8',
    fontWeight: '600',
    marginTop: 2,
  },
  reportAmountBox: {
    alignItems: 'flex-end',
  },
  reportAmount: {
    fontSize: 18,
    fontWeight: '900',
    color: '#0f172a',
    letterSpacing: -0.5,
  },
  reportUnit: {
    fontSize: 8,
    fontWeight: '900',
    color: '#94a3b8',
    letterSpacing: 1,
  },
});
