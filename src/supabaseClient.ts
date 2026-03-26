import { createClient } from '@supabase/supabase-js';

// Validamos que las variables de entorno existan
const supabaseUrl = (process.env.EXPO_PUBLIC_SUPABASE_URL || '').trim();
const supabaseAnonKey = (process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || '').trim();

if (!supabaseUrl || !supabaseAnonKey) {
  console.warn('Faltan las variables de entorno de Supabase.');
}

// Debug: Verificar variables de entorno (solo en desarrollo)
if (__DEV__) {
  console.log('--- DIAGNÓSTICO SUPABASE ---');
  console.log('Supabase URL:', supabaseUrl);
  console.log('Supabase Key starting with:', supabaseAnonKey?.substring(0, 5));
  console.log('Supabase Key length:', supabaseAnonKey?.length);
}

// Creamos y exportamos el cliente
export const supabase = createClient(supabaseUrl, supabaseAnonKey);