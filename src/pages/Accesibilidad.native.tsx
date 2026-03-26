import React, { useState } from 'react';
import { View, Text, Switch, StyleSheet, ScrollView } from 'react-native';
import { MainLayout } from '../components/MainLayout';

export default function Accesibilidad() {
  const [highContrast, setHighContrast] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [audioDesc, setAudioDesc] = useState(false);

  return (
    <MainLayout>
      <View style={styles.header}>
        <Text style={styles.title}>Inclusión & Accesibilidad</Text>
        <Text style={styles.subtitle}>
          Personaliza tu experiencia en GEMAR según tus necesidades específicas.
        </Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>CONTROLES VISUALES</Text>
        <View style={styles.row}>
          <View style={{ flex: 1 }}>
            <Text style={styles.rowTitle}>Modo Alto Contraste</Text>
            <Text style={styles.rowDesc}>Aumenta la visibilidad entre texto y fondos.</Text>
          </View>
          <Switch value={highContrast} onValueChange={setHighContrast} trackColor={{ true: '#0d9488' }} />
        </View>

        <View style={styles.row}>
          <View style={{ flex: 1 }}>
            <Text style={styles.rowTitle}>Movimiento Reducido</Text>
            <Text style={styles.rowDesc}>Minimiza distracciones y animaciones.</Text>
          </View>
          <Switch value={reducedMotion} onValueChange={setReducedMotion} trackColor={{ true: '#0d9488' }} />
        </View>

        <View style={[styles.row, { borderBottomWidth: 0 }]}>
          <View style={{ flex: 1 }}>
            <Text style={styles.rowTitle}>Descripciones de Audio</Text>
            <Text style={styles.rowDesc}>Para imágenes de denuncias.</Text>
          </View>
          <Switch value={audioDesc} onValueChange={setAudioDesc} trackColor={{ true: '#0d9488' }} />
        </View>
      </View>

      <View style={styles.infoBox}>
        <Text style={styles.infoTitle}>Tutorial Rápido</Text>
        <Text style={styles.infoText}>
          GEMAR está diseñado para ser compatible con VoiceOver y TalkBack a nivel sistema. Asegúrate de activarlos en los ajustes de tu dispositivo para navegar de forma auditiva.
        </Text>
      </View>
    </MainLayout>
  );
}

const styles = StyleSheet.create({
  header: { marginVertical: 20 },
  title: { fontSize: 28, fontWeight: '900', color: '#0f172a', letterSpacing: -0.5 },
  subtitle: { fontSize: 13, color: '#64748b', marginTop: 8, lineHeight: 20 },
  sectionTitle: { fontSize: 10, fontWeight: '800', color: '#94a3b8', letterSpacing: 1, marginBottom: 16 },
  card: {
    backgroundColor: '#fff',
    borderRadius: 24,
    padding: 20,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 5,
    elevation: 2,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  rowTitle: { fontSize: 15, fontWeight: '700', color: '#1e293b', marginBottom: 4 },
  rowDesc: { fontSize: 12, color: '#64748b' },
  infoBox: {
    backgroundColor: '#f0fdfa',
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: '#ccfbf1',
  },
  infoTitle: { fontSize: 14, fontWeight: '800', color: '#0f766e', marginBottom: 8 },
  infoText: { fontSize: 13, color: '#115e59', lineHeight: 20 },
});
