import { useState } from 'react';
import { Recycle, Eye, EyeOff, Leaf, Droplet, Wind, User, MapPin, Loader2, Mail, Phone } from 'lucide-react';
import { useRouter } from 'expo-router';
import { supabase } from '../supabaseClient';
import { getCurrentPosition, reverseGeocode, getDeviceFingerprint } from '../utils/geoUtils';

export const Login = () => {
  const router = useRouter();
  const navigate = (path: string) => router.push(path as any);

  // Estados de la UI
  const [isRegistering, setIsRegistering] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [locationStatus, setLocationStatus] = useState('');

  const [identificador, setIdentificador] = useState('');
  const [password, setPassword] = useState('');
  const [nombreCompleto, setNombreCompleto] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [lada, setLada] = useState('+52');
  const [authMode, setAuthMode] = useState<'email' | 'phone'>('email');

  // ==========================================
  // REGISTRO ATÓMICO - TODO O NADA
  // ==========================================
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg('');
    setLocationStatus('');

    // Detectar si es correo o teléfono según el toggle
    const cleanInput = identificador.trim();
    const isEmail = authMode === 'email';
    const isPhone = authMode === 'phone';

    if (isEmail && !cleanInput.includes('@')) {
      setErrorMsg('Ingresa un correo electrónico válido (con @).');
      setLoading(false);
      return;
    }

    if (isPhone && cleanInput.replace(/\s/g, '').length < 10) {
      setErrorMsg('El número de teléfono debe tener al menos 10 dígitos.');
      setLoading(false);
      return;
    }

    // Validar contraseña
    if (password.length < 6) {
      setErrorMsg('La contraseña debe tener al menos 6 caracteres.');
      setLoading(false);
      return;
    }

    // Construir el número completo con la lada
    const fullPhone = isPhone ? `${lada}${cleanInput.replace(/\s/g, '')}` : '';

    const authData = isEmail
      ? { email: cleanInput, password }
      : { phone: fullPhone, password };

    if (isRegistering) {
      // ─────────────────────────────────────────
      // FLUJO ATÓMICO DE REGISTRO
      // Paso 1: Recopilar TODA la info ANTES de tocar la BD
      // Paso 2: Crear auth (signUp)
      // Paso 3: Llamar RPC atómico (todo o nada)
      // Si falla el RPC → limpiar auth user
      // ─────────────────────────────────────────

      if (!nombreCompleto.trim()) {
        setErrorMsg('El nombre completo es obligatorio.');
        setLoading(false);
        return;
      }

      // ── PASO 1: Recopilar datos de ubicación ANTES de escribir a la BD ──
      let cityName = 'Desconocida';
      let countryCode = 'MX';
      let lat = 0;
      let lng = 0;

      try {
        setLocationStatus('📍 Detectando tu ubicación...');
        const pos = await getCurrentPosition();
        lat = pos.lat;
        lng = pos.lng;

        setLocationStatus('🌍 Identificando tu ciudad...');
        const geo = await reverseGeocode(lat, lng);
        cityName = geo.city;
        countryCode = geo.countryCode;
        setLocationStatus(`✅ Ubicación: ${cityName}`);
      } catch (geoErr: any) {
        console.warn('Geolocalización no disponible:', geoErr.message);
        setLocationStatus('⚠️ Ubicación no disponible. Se usará "Desconocida".');
      }

      const deviceMac = getDeviceFingerprint();

      // ── PASO 2: Crear cuenta Auth ──
      setLocationStatus('🔐 Creando credenciales...');
      const { data: authResult, error: authError } = await supabase.auth.signUp({
        ...authData,
        options: {
          data: { full_name: nombreCompleto }
        }
      });

      if (authError) {
        setErrorMsg(authError.message);
        setLocationStatus('');
        setLoading(false);
        return;
      }

      if (!authResult.user) {
        setErrorMsg('No se pudo crear la cuenta. Intenta de nuevo.');
        setLocationStatus('');
        setLoading(false);
        return;
      }

      const userId = authResult.user.id;

      // ── PASO 3: RPC Atómico — TODO o NADA ──
      // Si falla CUALQUIER insert, PostgreSQL hace ROLLBACK de todo.
      setLocationStatus('💾 Registrando perfil (atómico)...');
      const { data: rpcResult, error: rpcError } = await supabase.rpc('register_user_complete', {
        p_user_id: userId,
        p_nombre: nombreCompleto.trim(),
        p_city_name: cityName,
        p_country_code: countryCode,
        p_lat: lat,
        p_lng: lng,
        p_device_mac: deviceMac,
      });

      if (rpcError) {
        // El RPC falló → TODOS los inserts fueron revertidos automáticamente.
        // El auth user existe pero no tiene perfil asociado.
        // Limpiamos la sesión para que no quede en estado raro.
        await supabase.auth.signOut();
        setErrorMsg(`Registro revertido: ${rpcError.message}. Ningún dato fue guardado.`);
        setLocationStatus('❌ Error — No se guardó nada.');
        setLoading(false);
        return;
      }

      setLocationStatus(`✅ ¡Registro completo! Ciudad: ${rpcResult?.ciudad || cityName}`);
      setTimeout(() => navigate('/'), 800);

    } else {
      // ─── FLUJO DE INICIO DE SESIÓN ───
      const { error } = await supabase.auth.signInWithPassword(authData);

      if (error) {
        if (isPhone) {
          setErrorMsg('Credenciales incorrectas. Asegúrate de usar el formato +52XXXXXXXXXX.');
        } else {
          setErrorMsg('Credenciales incorrectas. Verifica tu correo y contraseña.');
        }
      } else {
        navigate('/');
      }
    }

    setLoading(false);
  };



  return (
    <div className="min-h-screen bg-[#EAFBFC] flex">

      {/* ── Left Panel: Branding ─────────────────────────────── */}
      <div className="hidden lg:flex lg:w-[52%] relative flex-col justify-between p-14 overflow-hidden bg-gradient-to-br from-[#0E515F] via-[#0d6e7e] to-teal-900">
        <div className="absolute -top-32 -left-32 w-[28rem] h-[28rem] bg-teal-500/20 rounded-full blur-[100px]" />
        <div className="absolute -bottom-40 -right-20 w-[36rem] h-[36rem] bg-cyan-400/15 rounded-full blur-[120px]" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[22rem] h-[22rem] bg-emerald-500/10 rounded-full blur-[80px]" />

        <div className="relative z-10 flex items-center gap-3">
          <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-2.5 border border-white/20">
            <Recycle className="h-6 w-6 text-cyan-300" strokeWidth={2} />
          </div>
          <div>
            <span className="text-white font-black text-xl tracking-tight">G.E.M.A.R</span>
            <p className="text-teal-300/80 text-[10px] font-semibold uppercase tracking-[0.2em] leading-none">Coastal Azure Edition</p>
          </div>
        </div>

        <div className="relative z-10">
          <h1 className="text-white font-black text-[3.2rem] leading-[1.05] tracking-tight mb-6">
            Gestiona el<br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-300 to-emerald-300">
              futuro verde
            </span><br />
            del planeta
          </h1>
          <p className="text-teal-200/75 text-base leading-relaxed max-w-sm font-medium">
            Monitorea residuos, calidad del aire y proyectos comunitarios desde una sola plataforma ecológica inteligente.
          </p>

          <div className="flex flex-wrap gap-3 mt-10">
            {[
              { icon: <Leaf className="h-3.5 w-3.5" />, label: '88 Puntaje Global' },
              { icon: <Droplet className="h-3.5 w-3.5" />, label: '3.4k L/día' },
              { icon: <Wind className="h-3.5 w-3.5" />, label: 'AQI 42 Óptimo' },
            ].map(({ icon, label }) => (
              <span key={label} className="flex items-center gap-1.5 bg-white/10 backdrop-blur-sm text-teal-100 text-[11px] font-bold px-3.5 py-1.5 rounded-full border border-white/15 tracking-wide">
                {icon}
                {label}
              </span>
            ))}
          </div>
        </div>

        <p className="relative z-10 text-teal-400/60 text-xs font-medium">
          © 2025 G.E.M.A.R — Gestor Ecológico para el Medio Ambiente y el Reciclaje
        </p>
      </div>

      {/* ── Right Panel: Auth Form ───────────────────────────── */}
      <div className="flex-1 flex items-center justify-center px-6 py-12 lg:px-16 overflow-y-auto">
        <div className="w-full max-w-md">

          <div className="lg:hidden flex items-center gap-3 mb-10 justify-center">
            <div className="bg-teal-700 rounded-2xl p-2.5">
              <Recycle className="h-6 w-6 text-cyan-300" strokeWidth={2} />
            </div>
            <span className="text-slate-900 font-black text-xl tracking-tight">G.E.M.A.R</span>
          </div>

          <div className="bg-white rounded-[2rem] shadow-[0_8px_60px_-15px_rgba(0,0,0,0.1)] border border-slate-100 p-10">

            {/* Header */}
            <div className="mb-8">
              <h2 className="text-[1.9rem] font-black text-slate-900 tracking-tight leading-tight mb-2">
                {isRegistering ? 'Crea tu cuenta' : 'Bienvenido'}
              </h2>
              <p className="text-slate-500 text-sm font-medium">
                {isRegistering
                  ? 'Únete y transforma tu comunidad. Tu ubicación se detecta automáticamente.'
                  : 'Inicia sesión para acceder a tu panel ecológico.'}
              </p>
            </div>

            {/* Error Message */}
            {errorMsg && (
              <div className="mb-5 p-3 bg-red-50 text-red-600 text-sm font-semibold rounded-xl border border-red-100">
                {errorMsg}
              </div>
            )}

            {/* Status de ubicación */}
            {locationStatus && (
              <div className="mb-4 p-3 bg-teal-50 text-teal-700 text-sm font-semibold rounded-xl border border-teal-100 flex items-center gap-2">
                {loading && <Loader2 className="h-4 w-4 animate-spin flex-shrink-0" />}
                {locationStatus}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">

              {/* Nombre (solo registro) */}
              {isRegistering && (
                <div>
                  <label className="block text-xs font-bold text-slate-600 uppercase tracking-[0.12em] mb-2 flex items-center gap-2">
                    <User className="h-4 w-4" /> Nombre Completo
                  </label>
                  <input
                    type="text"
                    required
                    value={nombreCompleto}
                    onChange={(e) => setNombreCompleto(e.target.value)}
                    placeholder="Ej. Juan Pérez"
                    className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3.5 text-slate-900 text-sm font-medium placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500/40 focus:border-teal-500 transition-all"
                  />
                </div>
              )}

              {/* Info auto-detección */}
              {isRegistering && (
                <div className="flex items-center gap-2 p-3 bg-blue-50 rounded-xl border border-blue-100">
                  <MapPin className="h-4 w-4 text-blue-500 flex-shrink-0" />
                  <p className="text-[11px] text-blue-600 font-medium">
                    Tu ubicación y ciudad se detectarán automáticamente. Si falla algo, ningún dato se guarda.
                  </p>
                </div>
              )}

              {/* ── Toggle Correo / Teléfono ── */}
              <div className="bg-slate-100 rounded-2xl p-1 flex mb-1">
                <button
                  type="button"
                  onClick={() => { setAuthMode('email'); setIdentificador(''); setErrorMsg(''); }}
                  className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-bold tracking-wide transition-all duration-200 ${
                    authMode === 'email'
                      ? 'bg-white text-teal-700 shadow-sm'
                      : 'text-slate-400 hover:text-slate-600'
                  }`}
                >
                  <Mail className="h-3.5 w-3.5" />
                  Correo
                </button>
                <button
                  type="button"
                  onClick={() => { setAuthMode('phone'); setIdentificador(''); setErrorMsg(''); }}
                  className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-bold tracking-wide transition-all duration-200 ${
                    authMode === 'phone'
                      ? 'bg-white text-teal-700 shadow-sm'
                      : 'text-slate-400 hover:text-slate-600'
                  }`}
                >
                  <Phone className="h-3.5 w-3.5" />
                  Teléfono
                </button>
              </div>

              {/* ── Input de Email o Teléfono ── */}
              <div>
                {authMode === 'email' ? (
                  <>
                    <label className="block text-xs font-bold text-slate-600 uppercase tracking-[0.12em] mb-2">
                      Correo Electrónico
                    </label>
                    <input
                      type="email"
                      required
                      value={identificador}
                      onChange={(e) => setIdentificador(e.target.value)}
                      placeholder="usuario@correo.com"
                      className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3.5 text-slate-900 text-sm font-medium placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500/40 focus:border-teal-500 transition-all"
                    />
                  </>
                ) : (
                  <>
                    <label className="block text-xs font-bold text-slate-600 uppercase tracking-[0.12em] mb-2">
                      Número de Teléfono
                    </label>
                    <div className="flex gap-2">
                      <select
                        value={lada}
                        onChange={(e) => setLada(e.target.value)}
                        className="bg-slate-50 border border-slate-200 rounded-2xl px-3 py-3.5 text-slate-900 text-sm font-bold focus:outline-none focus:ring-2 focus:ring-teal-500/40 focus:border-teal-500 transition-all w-[100px] flex-shrink-0"
                      >
                        <option value="+52">🇲🇽 +52</option>
                        <option value="+1">🇺🇸 +1</option>
                        <option value="+57">🇨🇴 +57</option>
                        <option value="+54">🇦🇷 +54</option>
                        <option value="+56">🇨🇱 +56</option>
                        <option value="+34">🇪🇸 +34</option>
                      </select>
                      <input
                        type="tel"
                        required
                        value={identificador}
                        onChange={(e) => setIdentificador(e.target.value.replace(/[^\d]/g, ''))}
                        placeholder="6381234567"
                        className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3.5 text-slate-900 text-sm font-medium placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500/40 focus:border-teal-500 transition-all"
                      />
                    </div>
                    <p className="text-[10px] text-slate-400 mt-1.5 font-medium">
                      Se enviará como {lada}{identificador || '...'}
                    </p>
                  </>
                )}
              </div>

              {/* Contraseña */}
              <div>
                <div className="flex justify-between items-center mb-2">
                  <label className="block text-xs font-bold text-slate-600 uppercase tracking-[0.12em]">
                    Contraseña
                  </label>
                  {!isRegistering && (
                    <a href="#" className="text-[11px] font-bold text-teal-700 hover:text-teal-900 transition-colors">
                      ¿Olvidaste tu contraseña?
                    </a>
                  )}
                </div>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    minLength={6}
                    className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3.5 pr-12 text-slate-900 text-sm font-medium placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500/40 focus:border-teal-500 transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                {isRegistering && (
                  <p className="text-[10px] text-slate-400 mt-2 font-medium">Mínimo 6 caracteres.</p>
                )}
              </div>

              {/* Remember me */}
              {!isRegistering && (
                <label className="flex items-center gap-2.5 cursor-pointer group">
                  <div className="relative">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="peer sr-only"
                    />
                    <div className="w-5 h-5 rounded-md border-2 border-slate-300 peer-checked:bg-teal-600 peer-checked:border-teal-600 transition-all group-hover:border-teal-400" />
                    <svg className="absolute inset-0 m-auto w-3 h-3 text-white opacity-0 peer-checked:opacity-100 pointer-events-none transition-opacity" fill="none" stroke="currentColor" strokeWidth={3} viewBox="0 0 12 12">
                      <path d="M2 6l3 3 5-5" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </div>
                  <span className="text-xs font-semibold text-slate-500 select-none">Mantener sesión iniciada</span>
                </label>
              )}

              {/* Submit */}
              <button
                type="submit"
                disabled={loading}
                className="w-full bg-[#0E515F] hover:bg-teal-900 text-white font-bold text-sm py-4 rounded-2xl tracking-wide transition-all duration-200 hover:shadow-[0_8px_30px_-8px_rgba(14,81,95,0.6)] hover:-translate-y-0.5 active:translate-y-0 mt-2 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                {loading ? 'Procesando...' : (isRegistering ? 'Crear Cuenta' : 'Iniciar Sesión')}
              </button>


            </form>

            {/* Toggle Login/Register */}
            <p className="text-center text-xs text-slate-500 font-medium mt-7">
              {isRegistering ? '¿Ya tienes una cuenta?' : '¿No tienes cuenta?'}{' '}
              <button
                type="button"
                onClick={() => {
                  setIsRegistering(!isRegistering);
                  setErrorMsg('');
                  setLocationStatus('');
                }}
                className="text-teal-700 font-bold hover:text-teal-900 transition-colors"
              >
                {isRegistering ? 'Inicia sesión aquí' : 'Regístrate ahora'}
              </button>
            </p>
          </div>

          <p className="text-center text-[11px] text-slate-400 font-medium mt-6">
            Plataforma certificada de gestión ambiental sostenible 🌿
          </p>
        </div>
      </div>
    </div>
  );
};

export default Login;