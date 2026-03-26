import React from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet, Alert } from 'react-native';
import { MainLayout } from '../components/MainLayout';
import { supabase } from '../supabaseClient';
import { useRouter } from 'expo-router';

export default function Settings() {
  const router = useRouter();

  const handleLogout = async () => {
    await supabase.auth.signOut();
    Alert.alert('Sesión Cerrada', 'Has cerrado sesión exitosamente.');
    router.push('/login' as any);
  };

  return (
    <MainLayout>
      <View style={styles.header}>
        <Text style={styles.title}>Perfil & Ajustes</Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>CUENTA</Text>
        <TouchableOpacity style={styles.row}>
          <Text style={styles.rowText}>Mi Perfil</Text>
          <Text style={styles.rowArrow}>›</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.row}>
          <Text style={styles.rowText}>Notificaciones</Text>
          <Text style={styles.rowArrow}>›</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.row}>
          <Text style={styles.rowText}>Privacidad y Seguridad</Text>
          <Text style={styles.rowArrow}>›</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>SOPORTE Y ACERCA DE</Text>
        <TouchableOpacity style={styles.row}>
          <Text style={styles.rowText}>Ayuda y Soporte</Text>
          <Text style={styles.rowArrow}>›</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.row}>
          <Text style={styles.rowText}>Términos y Condiciones</Text>
          <Text style={styles.rowArrow}>›</Text>
        </TouchableOpacity>
      </View>

      <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
        <Text style={styles.logoutText}>Cerrar Sesión</Text>
      </TouchableOpacity>
    </MainLayout>
  );
}

const styles = StyleSheet.create({
  header: {
    marginVertical: 20,
  },
  title: {
    fontSize: 28,
    fontWeight: '900',
    color: '#0f172a',
    letterSpacing: -0.5,
  },
  section: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 16,
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 5,
    elevation: 2,
  },
  sectionTitle: {
    fontSize: 10,
    fontWeight: '800',
    color: '#94a3b8',
    letterSpacing: 1,
    marginBottom: 12,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  rowText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#1e293b',
  },
  rowArrow: {
    fontSize: 18,
    color: '#94a3b8',
  },
  logoutBtn: {
    backgroundColor: '#fee2e2',
    padding: 16,
    borderRadius: 100,
    alignItems: 'center',
    marginBottom: 40,
  },
  logoutText: {
    color: '#dc2626',
    fontWeight: '800',
    fontSize: 15,
  },
});
