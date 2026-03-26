import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  Alert,
  Platform,
} from 'react-native';
import { MainLayout } from '../components/MainLayout';
import { supabase } from '../supabaseClient';
import { getCurrentPosition, reverseGeocode } from '../utils/geoUtils';
// import { uploadFile } from '../utils/supabaseStorage'; // Commented out to avoid expo-image-picker dependency right now

type TipoResiduo = 'contenedor' | 'suelta' | 'ilegal';
type Prioridad = 'Alta' | 'Media' | 'Baja';

export const Reportes = () => {
  const [tipoSeleccionado, setTipoSeleccionado] = useState<TipoResiduo>('ilegal');
  const [prioridad, setPrioridad] = useState<Prioridad>('Media');
  const [descripcion, setDescripcion] = useState('');
  const [ubicacion, setUbicacion] = useState('');
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);

  const [loading, setLoading] = useState(false);
  const [locationStatus, setLocationStatus] = useState('');
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      detectarUbicacion();
    }, 350);
    return () => clearTimeout(timer);
  }, []);

  const detectarUbicacion = async () => {
    try {
      setLocationStatus('Detectando ubicación...');
      const pos = await getCurrentPosition();
      setCoords({ lat: pos.lat, lng: pos.lng });
      const geo = await reverseGeocode(pos.lat, pos.lng);
      setUbicacion(geo.city || `${pos.lat.toFixed(4)}, ${pos.lng.toFixed(4)}`);
      setLocationStatus('✅ Ubicación detectada');
    } catch {
      setLocationStatus('⚠️ No se pudo detectar. Ingresa manualmente.');
    }
  };

  const handleSubmit = async () => {
    if (!descripcion.trim()) {
      Alert.alert('Error', 'Agrega una descripción.');
      return;
    }

    setLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        Alert.alert('Error', 'Debes iniciar sesión para reportar.');
        setLoading(false);
        return;
      }

      let lat = coords?.lat;
      let lng = coords?.lng;
      if (!lat || !lng) {
        try {
          const pos = await getCurrentPosition();
          lat = pos.lat;
          lng = pos.lng;
        } catch {
          Alert.alert('Error', 'No se pudo obtener la ubicación.');
          setLoading(false);
          return;
        }
      }

      const geo = await reverseGeocode(lat, lng);
      const cityName = geo.city || 'Desconocida';

      let { data: ciudadData } = await supabase
        .from('ciudad')
        .select('id_ciudad')
        .ilike('nombre', cityName)
        .limit(1)
        .single();

      let cityId = ciudadData?.id_ciudad;
      if (!cityId) {
        const { data: newCity } = await supabase
          .from('ciudad')
          .insert({ nombre: cityName, id_pais: 1 })
          .select('id_ciudad')
          .single();
        cityId = newCity?.id_ciudad;
      }

      const { data: locData } = await supabase
        .from('localizacion')
        .insert({ id_ciudad: cityId, latitud: lat, longitud: lng })
        .select('id_localizacion')
        .single();

      setLocationStatus('Guardando reporte...');
      const { error: denunciaError } = await supabase.from('denuncias').insert({
        id_user: user.id,
        id_localizacion: locData?.id_localizacion,
        descripcion: `[${tipoSeleccionado.toUpperCase()}] ${descripcion.trim()}`,
        prioridad,
        estado: 'Pendiente',
        link_bucket: null, // Photo upload temporarily omitted for mobile simplicity
      });

      if (denunciaError) throw denunciaError;

      setSuccess(true);
      setLocationStatus('✅ ¡Reporte enviado!');
      setDescripcion('');
      setTimeout(() => setSuccess(false), 3000);

    } catch (err: any) {
      Alert.alert('Error', err.message || 'Error al enviar el reporte.');
    }
    setLoading(false);
  };

  return (
    <MainLayout>
      <View style={styles.headerContainer}>
        <Text style={styles.pageTitle}>Crear Reporte</Text>
        <Text style={styles.pageSubtitle}>Ayúdanos a mantener nuestra comunidad limpia.</Text>
      </View>

      {success && (
        <View style={styles.successBox}>
          <Text style={styles.successText}>✅ ¡Reporte enviado exitosamente!</Text>
        </View>
      )}

      <View style={styles.card}>
        <Text style={styles.label}>TIPO DE RESIDUO</Text>
        <View style={styles.rowBtn}>
          {(['contenedor', 'suelta', 'ilegal'] as TipoResiduo[]).map((t) => (
            <TouchableOpacity
              key={t}
              style={[styles.tipoBtn, tipoSeleccionado === t && styles.tipoBtnActive]}
              onPress={() => setTipoSeleccionado(t)}
            >
              <Text style={[styles.tipoText, tipoSeleccionado === t && styles.tipoTextActive]}>
                {t === 'contenedor' ? '🗑️ Contenedor' : t === 'suelta' ? '🍃 Suelta' : '⚠️ Ilegal'}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={styles.label}>PRIORIDAD</Text>
        <View style={styles.rowBtn}>
          {(['Baja', 'Media', 'Alta'] as Prioridad[]).map((p) => (
            <TouchableOpacity
              key={p}
              style={[
                styles.prioBtn,
                prioridad === p && (p === 'Alta' ? styles.bgRed : p === 'Media' ? styles.bgOrange : styles.bgGreen)
              ]}
              onPress={() => setPrioridad(p)}
            >
              <Text style={[styles.prioText, prioridad === p && styles.prioTextActive]}>
                {p}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={styles.label}>UBICACIÓN EXACTA</Text>
        <View style={styles.inputContainer}>
          <TextInput
            style={styles.input}
            value={ubicacion}
            onChangeText={setUbicacion}
            placeholder="Ej. Calle Principal #123"
            placeholderTextColor="#9ca3af"
          />
        </View>
        <TouchableOpacity onPress={detectarUbicacion}>
          <Text style={styles.locationHelpText}>{locationStatus || '📍 Redetectar ubicación'}</Text>
        </TouchableOpacity>

        <Text style={styles.label}>DESCRIPCIÓN</Text>
        <View style={styles.inputContainer}>
          <TextInput
            style={[styles.input, { height: 100, textAlignVertical: 'top' }]}
            value={descripcion}
            onChangeText={setDescripcion}
            placeholder="Detalla lo que observas..."
            placeholderTextColor="#9ca3af"
            multiline
            numberOfLines={4}
          />
        </View>

        <TouchableOpacity
          style={styles.submitBtn}
          onPress={handleSubmit}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.submitBtnText}>Enviar Reporte</Text>
          )}
        </TouchableOpacity>
      </View>
    </MainLayout>
  );
};

const styles = StyleSheet.create({
  headerContainer: {
    marginVertical: 20,
  },
  pageTitle: {
    fontSize: 28,
    fontWeight: '900',
    color: '#0f172a',
    letterSpacing: -0.5,
  },
  pageSubtitle: {
    fontSize: 14,
    color: '#64748b',
    marginTop: 4,
  },
  successBox: {
    backgroundColor: '#d1fae5',
    padding: 16,
    borderRadius: 16,
    marginBottom: 20,
  },
  successText: {
    color: '#065f46',
    fontWeight: '700',
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 24,
    padding: 20,
    marginBottom: 40,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 3,
  },
  label: {
    fontSize: 10,
    fontWeight: '800',
    color: '#94a3b8',
    letterSpacing: 1.5,
    marginBottom: 8,
    marginTop: 16,
  },
  rowBtn: {
    flexDirection: 'row',
    gap: 8,
  },
  tipoBtn: {
    flex: 1,
    paddingVertical: 12,
    borderWidth: 2,
    borderColor: '#e2e8f0',
    borderRadius: 16,
    alignItems: 'center',
  },
  tipoBtnActive: {
    borderColor: '#115e59',
    backgroundColor: '#115e59',
  },
  tipoText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#64748b',
  },
  tipoTextActive: {
    color: '#fff',
  },
  prioBtn: {
    flex: 1,
    paddingVertical: 12,
    borderWidth: 2,
    borderColor: '#e2e8f0',
    borderRadius: 16,
    alignItems: 'center',
  },
  bgRed: { backgroundColor: '#dc2626', borderColor: '#dc2626' },
  bgOrange: { backgroundColor: '#f59e0b', borderColor: '#f59e0b' },
  bgGreen: { backgroundColor: '#059669', borderColor: '#059669' },
  prioText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#64748b',
  },
  prioTextActive: {
    color: '#fff',
  },
  inputContainer: {
    backgroundColor: '#f8fafc',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  input: {
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 14,
    color: '#0f172a',
  },
  locationHelpText: {
    fontSize: 12,
    color: '#0d9488',
    fontWeight: '600',
    marginTop: 6,
  },
  submitBtn: {
    backgroundColor: '#134e4a',
    borderRadius: 100,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 24,
  },
  submitBtnText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '800',
  },
});
