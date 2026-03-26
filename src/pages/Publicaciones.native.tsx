import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, ScrollView, StyleSheet, ActivityIndicator, Image } from 'react-native';
import { MainLayout } from '../components/MainLayout';
import { supabase } from '../supabaseClient';

interface Denuncia {
  id_denuncias: number;
  descripcion: string;
  estado: string;
  created_at: string;
  link_bucket: string | null;
  localizacion: any;
  isReporte?: boolean;
}

export default function Publicaciones() {
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState<Denuncia[]>([]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchData();
    }, 350);
    return () => clearTimeout(timer);
  }, []);

  const fetchData = async () => {
    setLoading(true);
    const [resDenuncias, resReportes] = await Promise.all([
      supabase.from('denuncias').select('id_denuncias, descripcion, estado, link_bucket, created_at, localizacion (latitud, longitud, ciudad (nombre))').order('created_at', { ascending: false }).limit(20),
      supabase.from('reportes').select('id_reportes, descripcion, cantidad_basura_total, link_bucket, created_at, localizacion (latitud, longitud, ciudad (nombre))').order('created_at', { ascending: false }).limit(20)
    ]);

    const d = (resDenuncias.data || []).map((x: any) => ({ ...x, isReporte: false }));
    const r = (resReportes.data || []).map((x: any) => ({ ...x, id_denuncias: x.id_reportes, estado: 'Completado', isReporte: true }));
    
    const combined = [...d, ...r].sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
    setItems(combined);
    setLoading(false);
  };

  const filtered = items.filter(d => d.descripcion.toLowerCase().includes(searchTerm.toLowerCase()));

  return (
    <MainLayout>
      <View style={styles.header}>
        <Text style={styles.title}>Historial Público</Text>
        <Text style={styles.subtitle}>El mapa interactivo completo está disponible en la versión web. Aquí puedes ver la lista de denuncias y áreas recuperadas.</Text>
      </View>

      <View style={styles.searchBox}>
        <TextInput
          style={styles.input}
          placeholder="Buscar..."
          value={searchTerm}
          onChangeText={setSearchTerm}
        />
      </View>

      {loading ? (
        <ActivityIndicator style={{ marginTop: 40 }} color="#0d9488" />
      ) : (
        <View style={styles.list}>
          {filtered.map((item, idx) => (
            <View key={idx} style={styles.card}>
              {item.link_bucket ? (
                <Image source={{ uri: item.link_bucket }} style={styles.cardImg} />
              ) : (
                <View style={styles.cardImgPlaceholder}>
                  <Text style={{ fontSize: 24, opacity: 0.5 }}>📷</Text>
                </View>
              )}
              <View style={styles.cardContent}>
                <View style={styles.cardHeader}>
                  <Text style={[styles.badge, item.isReporte ? styles.badgeGreen : styles.badgeOrange]}>
                    {item.isReporte ? 'ÁREA LIMPIA' : item.estado.toUpperCase()}
                  </Text>
                  <Text style={styles.date}>{new Date(item.created_at).toLocaleDateString()}</Text>
                </View>
                <Text style={styles.desc} numberOfLines={3}>{item.descripcion}</Text>
                <Text style={styles.loc}>
                  📍 {item.localizacion?.ciudad?.nombre || 'Desconocida'}
                </Text>
              </View>
            </View>
          ))}
        </View>
      )}
    </MainLayout>
  );
}

const styles = StyleSheet.create({
  header: { marginVertical: 20 },
  title: { fontSize: 28, fontWeight: '900', color: '#0f172a', letterSpacing: -0.5 },
  subtitle: { fontSize: 13, color: '#64748b', marginTop: 8, lineHeight: 20 },
  searchBox: { marginBottom: 20 },
  input: {
    backgroundColor: '#fff',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  list: { paddingBottom: 40 },
  card: {
    backgroundColor: '#fff',
    borderRadius: 20,
    overflow: 'hidden',
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 5,
    elevation: 2,
  },
  cardImg: { width: '100%', height: 160 },
  cardImgPlaceholder: { width: '100%', height: 120, backgroundColor: '#f1f5f9', alignItems: 'center', justifyContent: 'center' },
  cardContent: { padding: 16 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  badge: { fontSize: 10, fontWeight: '800', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8, overflow: 'hidden' },
  badgeGreen: { backgroundColor: '#d1fae5', color: '#065f46' },
  badgeOrange: { backgroundColor: '#ffedd5', color: '#9a3412' },
  date: { fontSize: 12, color: '#94a3b8', fontWeight: '600' },
  desc: { fontSize: 14, color: '#1e293b', fontWeight: '500', marginBottom: 12, lineHeight: 20 },
  loc: { fontSize: 12, color: '#0f766e', fontWeight: '700' },
});
