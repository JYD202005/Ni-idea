// ================================
// UTILIDADES DE GEOLOCALIZACIÓN
// ================================
// Estas funciones NO tocan la base de datos.
// Solo obtienen datos del navegador y de APIs externas.
// La escritura a BD se hace atómicamente vía RPC.

// ================================
// 1. GEOLOCALIZACIÓN DEL NAVEGADOR
// ================================
export function getCurrentPosition(): Promise<{ lat: number; lng: number }> {
  return new Promise((resolve, reject) => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      reject(new Error('Geolocalización no soportada en este navegador.'));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      (err) => reject(err),
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  });
}

// ================================
// 2. REVERSE GEOCODING (Nominatim / OpenStreetMap)
// ================================
export interface GeoInfo {
  city: string;
  country: string;
  countryCode: string; // ej: "MX"
}

export async function reverseGeocode(lat: number, lng: number): Promise<GeoInfo> {
  const url = `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&accept-language=es`;
  const res = await fetch(url, {
    headers: { 'User-Agent': 'GEMAR-App/1.0' }
  });
  const data = await res.json();
  const address = data.address || {};

  return {
    city: address.city || address.town || address.village || address.municipality || address.county || 'Desconocida',
    country: address.country || 'México',
    countryCode: (address.country_code || 'mx').toUpperCase(),
  };
}

// ================================
// 3. DEVICE FINGERPRINT (reemplazo de MAC)
// ================================
const DEVICE_KEY = 'gemar_device_id';

export function getDeviceFingerprint(): string {
  if (typeof window === 'undefined') return 'server-' + Date.now();

  let deviceId = localStorage.getItem(DEVICE_KEY);
  if (!deviceId) {
    deviceId = 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
      const r = (Math.random() * 16) | 0;
      const v = c === 'x' ? r : (r & 0x3) | 0x8;
      return v.toString(16);
    });
    localStorage.setItem(DEVICE_KEY, deviceId);
  }
  return deviceId;
}
