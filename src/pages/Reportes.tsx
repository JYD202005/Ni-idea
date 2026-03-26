import { useRouter } from 'expo-router';
import {
    AlertTriangle,
    Camera,
    CheckCircle, Clock,
    History,
    Info,
    Leaf,
    Loader2,
    MapPin,
    Search,
    Send,
    Trash2, Wind,
    XCircle
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { MainLayout } from '../components/MainLayout';
import { supabase } from '../supabaseClient';
import { getCurrentPosition, reverseGeocode } from '../utils/geoUtils';
import { getFileFromInput, uploadFile } from '../utils/supabaseStorage';

type TipoResiduo = 'contenedor' | 'suelta' | 'ilegal';
type Prioridad = 'Alta' | 'Media' | 'Baja';

interface MiDenuncia {
    id_denuncias: number;
    descripcion: string;
    prioridad: Prioridad;
    estado: string;
    created_at: string;
    link_bucket: string | null;
}

export const Reportes = () => {
    const router = useRouter();
    const navigate = (path: string) => router.push(path as any);
    const fileInputRef = useRef<HTMLInputElement>(null);

    // Form states
    const [tipoSeleccionado, setTipoSeleccionado] = useState<TipoResiduo>('ilegal');
    const [prioridad, setPrioridad] = useState<Prioridad>('Media');
    const [descripcion, setDescripcion] = useState('');
    const [ubicacion, setUbicacion] = useState('');
    const [foto, setFoto] = useState<File | null>(null);
    const [fotoPreview, setFotoPreview] = useState<string | null>(null);
    const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);

    // UI states
    const [loading, setLoading] = useState(false);
    const [success, setSuccess] = useState(false);
    const [error, setError] = useState('');
    const [locationStatus, setLocationStatus] = useState('');
    const [showMisReportes, setShowMisReportes] = useState(false);
    const [misReportes, setMisReportes] = useState<MiDenuncia[]>([]);
    const [loadingReportes, setLoadingReportes] = useState(false);
    const [totalDenuncias, setTotalDenuncias] = useState(0);

    // Auto-detect location on mount
    useEffect(() => {
        detectarUbicacion();
        fetchStats();
    }, []);

    const fetchStats = async () => {
        const { count } = await supabase.from('denuncias').select('*', { count: 'exact', head: true });
        setTotalDenuncias(count || 0);
    };

    const detectarUbicacion = async () => {
        try {
            setLocationStatus('📍 Detectando ubicación...');
            const pos = await getCurrentPosition();
            setCoords({ lat: pos.lat, lng: pos.lng });
            const geo = await reverseGeocode(pos.lat, pos.lng);
            setUbicacion(geo.city || `${pos.lat.toFixed(4)}, ${pos.lng.toFixed(4)}`);
            setLocationStatus('✅ Ubicación detectada');
        } catch {
            setLocationStatus('⚠️ No se pudo detectar. Ingresa manualmente.');
        }
    };

    const handleFotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = getFileFromInput(e);
        if (file) {
            setFoto(file);
            const reader = new FileReader();
            reader.onload = () => setFotoPreview(reader.result as string);
            reader.readAsDataURL(file);
        }
    };

    const fetchMisReportes = async () => {
        setLoadingReportes(true);
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) { setLoadingReportes(false); return; }

        const { data } = await supabase
            .from('denuncias')
            .select('id_denuncias, descripcion, prioridad, estado, created_at, link_bucket')
            .eq('id_user', user.id)
            .order('created_at', { ascending: false });

        setMisReportes(data || []);
        setLoadingReportes(false);
    };

    const handleSubmit = async () => {
        setError('');
        if (!descripcion.trim()) { setError('Agrega una descripción.'); return; }

        setLoading(true);

        try {
            const { data: { user } } = await supabase.auth.getUser();
            if (!user) { setError('Debes iniciar sesión.'); setLoading(false); return; }

            // Get or detect coordinates
            let lat = coords?.lat;
            let lng = coords?.lng;
            if (!lat || !lng) {
                try {
                    const pos = await getCurrentPosition();
                    lat = pos.lat;
                    lng = pos.lng;
                } catch {
                    setError('No se pudo obtener la ubicación. Permite el acceso al GPS.');
                    setLoading(false);
                    return;
                }
            }

            // Upload photo if present
            let photoUrl: string | null = null;
            if (foto) {
                setLocationStatus('📸 Subiendo foto...');
                photoUrl = await uploadFile(foto, 'evidencias', 'denuncias');
            }

            // Get/create localizacion
            const geo = await reverseGeocode(lat, lng);
            const cityName = geo.city || 'Desconocida';

            // Find or create city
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

            // Create localizacion
            const { data: locData } = await supabase
                .from('localizacion')
                .insert({ id_ciudad: cityId, latitud: lat, longitud: lng })
                .select('id_localizacion')
                .single();

            // Create denuncia
            setLocationStatus('💾 Guardando reporte...');
            const { error: denunciaError } = await supabase.from('denuncias').insert({
                id_user: user.id,
                id_localizacion: locData?.id_localizacion,
                descripcion: `[${tipoSeleccionado.toUpperCase()}] ${descripcion.trim()}`,
                prioridad,
                link_bucket: photoUrl,
                estado: 'Pendiente',
            });

            if (denunciaError) throw denunciaError;

            setSuccess(true);
            setLocationStatus('✅ ¡Reporte enviado!');
            setDescripcion('');
            setFoto(null);
            setFotoPreview(null);
            fetchStats();
            setTimeout(() => setSuccess(false), 3000);

        } catch (err: any) {
            setError(err.message || 'Error al enviar el reporte.');
        }

        setLoading(false);
    };

    const statusIcon = (estado: string) => {
        if (estado === 'Pendiente') return <Clock className="h-4 w-4 text-amber-500" />;
        if (estado === 'En Proceso') return <Loader2 className="h-4 w-4 text-blue-500" />;
        if (estado === 'Completado') return <CheckCircle className="h-4 w-4 text-emerald-500" />;
        return <XCircle className="h-4 w-4 text-slate-400" />;
    };

    const statusColor = (estado: string) => {
        if (estado === 'Pendiente') return 'bg-amber-50 text-amber-700 border-amber-200';
        if (estado === 'En Proceso') return 'bg-blue-50 text-blue-700 border-blue-200';
        if (estado === 'Completado') return 'bg-emerald-50 text-emerald-700 border-emerald-200';
        return 'bg-slate-50 text-slate-600 border-slate-200';
    };

    return (
        <MainLayout>
            {/* ── Page Header ── */}
            <div className="flex items-start justify-between mb-8">
                <div>
                    <br />
                    <p className="text-xs font-bold text-teal-700 uppercase tracking-[0.2em] mb-2">Módulo Ciudadano</p>
                    <h1 className="text-4xl font-black text-[#0B2724] leading-tight">
                        Reportes de <span className="italic text-[#22C55E]"> Residuos</span>
                    </h1>
                    <p className="text-slate-500 text-sm max-w-sm leading-relaxed">
                        Ayúdanos a mantener nuestro ecosistema limpio. Tu reporte es vital para la
                        resiliencia urbana de nuestra comunidad.
                    </p>
                </div>

                <button
                    onClick={() => { setShowMisReportes(!showMisReportes); if (!showMisReportes) fetchMisReportes(); }}
                    className="flex items-center gap-2 bg-white border border-slate-200 text-teal-700 font-semibold text-sm px-5 py-3 rounded-2xl shadow-sm hover:shadow-md hover:border-teal-300 transition-all duration-200 shrink-0 mt-2"
                >
                    <History className="h-4 w-4" strokeWidth={2} />
                    {showMisReportes ? 'Cerrar' : 'Ver Mis Reportes'}
                </button>
            </div>

            {/* ── Mis Reportes Panel ── */}
            {showMisReportes && (
                <div className="mb-8 bg-white rounded-3xl border border-slate-100 shadow-sm p-6">
                    <h2 className="text-lg font-black text-slate-900 mb-4">Mis Denuncias</h2>
                    {loadingReportes ? (
                        <div className="flex items-center justify-center gap-2 py-8 text-slate-400">
                            <Loader2 className="h-5 w-5 animate-spin" /> Cargando...
                        </div>
                    ) : misReportes.length === 0 ? (
                        <p className="text-sm text-slate-400 text-center py-8">No has creado ningún reporte aún.</p>
                    ) : (
                        <div className="space-y-3">
                            {misReportes.map((r) => (
                                <div key={r.id_denuncias} className="flex items-center gap-4 p-4 bg-slate-50 rounded-2xl">
                                    {r.link_bucket && (
                                        <img src={r.link_bucket} alt="" className="h-14 w-14 rounded-xl object-cover flex-shrink-0" />
                                    )}
                                    <div className="flex-1 min-w-0">
                                        <p className="text-sm font-semibold text-slate-800 truncate">{r.descripcion}</p>
                                        <p className="text-xs text-slate-400 mt-0.5">
                                            {new Date(r.created_at).toLocaleDateString('es-MX', { day: 'numeric', month: 'short', year: 'numeric' })}
                                        </p>
                                    </div>
                                    <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-[11px] font-bold ${statusColor(r.estado)}`}>
                                        {statusIcon(r.estado)}
                                        {r.estado}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            )}

            {/* ── Success Banner ── */}
            {success && (
                <div className="mb-6 flex items-center gap-3 p-4 bg-emerald-50 border border-emerald-200 rounded-2xl">
                    <CheckCircle className="h-5 w-5 text-emerald-600" />
                    <p className="text-sm font-bold text-emerald-700">¡Reporte enviado exitosamente! Gracias por tu contribución.</p>
                </div>
            )}

            {/* ── Two-Column Layout ── */}
            <div className="grid grid-cols-[1fr_1.5fr] gap-7">

                {/* ── LEFT COLUMN ── */}
                <div className="flex flex-col gap-5">
                    {/* Guía de Reporte */}
                    <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-10">
                        <div className="flex items-center gap-2.5 mb-5">
                            <div className="bg-teal-600 text-white rounded-full h-10 w-10 flex items-center justify-center shrink-0">
                                <Info className="h-4 w-4" strokeWidth={2.5} />
                            </div>
                            <span className="font-bold text-slate-900 text-2xl">Guía de Reporte</span>
                        </div>
                        <ol className="space-y-4">
                            {[
                                'Identifica el tipo de residuo y su ubicación precisa.',
                                'Captura una fotografía clara del problema para agilizar la respuesta.',
                                'Envía el formulario y recibe seguimiento en tiempo real.',
                            ].map((step, i) => (
                                <li key={i} className="flex items-start gap-3">
                                    <span className="shrink-0 h-5 w-5 rounded-full bg-teal-50 border border-teal-200 text-teal-700 text-[10px] font-black flex items-center justify-center mt-0.5">
                                        {i + 1}
                                    </span>
                                    <p className="text-slate-500 text-base leading-relaxed">{step}</p>
                                </li>
                            ))}
                        </ol>
                    </div>

                    {/* Ubicación Auto */}
                    <div className="relative rounded-3xl overflow-hidden border border-slate-100 shadow-sm bg-gradient-to-br from-teal-400 via-teal-500 to-cyan-600 min-h-[120px] flex flex-col justify-end">
                        <svg className="absolute inset-0 w-full h-full opacity-20" xmlns="http://www.w3.org/2000/svg">
                            <defs>
                                <pattern id="grid" width="30" height="30" patternUnits="userSpaceOnUse">
                                    <path d="M 30 0 L 0 0 0 30" fill="none" stroke="white" strokeWidth="0.5" />
                                </pattern>
                            </defs>
                            <rect width="100%" height="100%" fill="url(#grid)" />
                        </svg>
                        <div className="relative w-full flex items-center justify-between px-5 py-4 bg-black/20 backdrop-blur-sm">
                            <div className="flex items-center gap-2 text-white">
                                <MapPin className="h-4 w-4" strokeWidth={2.5} />
                                <span className="text-xs font-semibold">{locationStatus || 'Detectando ubicación...'}</span>
                            </div>
                            <button
                                onClick={detectarUbicacion}
                                className="text-white text-[10px] font-black uppercase tracking-widest hover:text-teal-200 transition-colors"
                            >
                                REDETECTAR
                            </button>
                        </div>
                    </div>

                    {/* Impacto Comunitario */}
                    <div className="bg-teal-800 rounded-3xl p-8 text-white relative overflow-hidden">
                        <div className="absolute top-4 right-5 opacity-20">
                            <Leaf className="h-16 w-16" strokeWidth={1} />
                        </div>
                        <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-teal-300 mb-2">
                            Impacto Comunitario
                        </p>
                        <p className="text-4xl font-black text-white leading-none mb-1">{totalDenuncias}</p>
                        <p className="text-teal-300 text-sm leading-relaxed">
                            Reportes ciudadanos registrados en la plataforma.
                        </p>
                    </div>
                </div>

                {/* ── RIGHT COLUMN (Form) ── */}
                <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-8 flex flex-col gap-6">

                    {/* Tipo de Residuo */}
                    <div>
                        <label className="block text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400 mb-3">
                            Tipo de Residuo
                        </label>
                        <div className="grid grid-cols-3 gap-3">
                            {([
                                { id: 'contenedor', icon: Trash2, label: 'Contenedor lleno' },
                                { id: 'suelta', icon: Wind, label: 'Basura suelta' },
                                { id: 'ilegal', icon: AlertTriangle, label: 'Vertido Ilegal' },
                            ] as { id: TipoResiduo; icon: React.ElementType; label: string }[]).map(({ id, icon: Icon, label }) => (
                                <button
                                    key={id}
                                    onClick={() => setTipoSeleccionado(id)}
                                    className={`flex flex-col items-center justify-center gap-2 py-4 px-3 rounded-2xl border-2 text-xs font-semibold transition-all duration-200 ${tipoSeleccionado === id
                                        ? 'bg-teal-800 border-teal-800 text-white shadow-lg shadow-teal-900/20'
                                        : 'border-slate-200 text-slate-500 hover:border-teal-300 hover:text-teal-700'
                                        }`}
                                >
                                    <Icon className="h-5 w-5" strokeWidth={2} />
                                    {label}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Prioridad */}
                    <div>
                        <label className="block text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400 mb-3">
                            Prioridad
                        </label>
                        <div className="grid grid-cols-3 gap-3">
                            {(['Baja', 'Media', 'Alta'] as Prioridad[]).map((p) => (
                                <button
                                    key={p}
                                    onClick={() => setPrioridad(p)}
                                    className={`py-3 rounded-2xl border-2 text-xs font-bold transition-all duration-200 ${prioridad === p
                                        ? p === 'Alta' ? 'bg-red-600 border-red-600 text-white'
                                            : p === 'Media' ? 'bg-amber-500 border-amber-500 text-white'
                                                : 'bg-emerald-600 border-emerald-600 text-white'
                                        : 'border-slate-200 text-slate-500 hover:border-slate-300'
                                        }`}
                                >
                                    {p}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Ubicación Exacta */}
                    <div>
                        <label className="block text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400 mb-3">
                            Ubicación Exacta
                        </label>
                        <div className="relative">
                            <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" strokeWidth={2} />
                            <input
                                type="text"
                                value={ubicacion}
                                onChange={(e) => setUbicacion(e.target.value)}
                                placeholder="Ingresa la dirección o punto de referencia"
                                className="w-full bg-slate-50 border border-slate-200 rounded-2xl pl-11 pr-5 py-3.5 text-sm text-slate-700 placeholder:text-slate-400 outline-none focus:ring-2 focus:ring-teal-400 focus:border-transparent transition-all"
                            />
                        </div>
                    </div>

                    {/* Descripción */}
                    <div>
                        <label className="block text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400 mb-3">
                            Descripción del Residuo
                        </label>
                        <textarea
                            rows={4}
                            value={descripcion}
                            onChange={(e) => setDescripcion(e.target.value)}
                            placeholder="Detalla lo que observas (ej. cantidad aproximada, riesgos aparentes...)"
                            className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-5 py-3.5 text-sm text-slate-700 placeholder:text-slate-400 outline-none focus:ring-2 focus:ring-teal-400 focus:border-transparent transition-all resize-none leading-relaxed"
                        />
                    </div>

                    {/* Evidencia Fotográfica */}
                    <div>
                        <label className="block text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400 mb-3">
                            Evidencia Fotográfica
                        </label>
                        <input
                            ref={fileInputRef}
                            type="file"
                            accept="image/*"
                            capture="environment"
                            className="hidden"
                            onChange={handleFotoChange}
                        />
                        {fotoPreview ? (
                            <div className="relative rounded-2xl overflow-hidden border border-slate-200">
                                <img src={fotoPreview} alt="Preview" className="w-full h-40 object-cover" />
                                <button
                                    onClick={() => { setFoto(null); setFotoPreview(null); }}
                                    className="absolute top-2 right-2 bg-black/50 text-white rounded-full p-1.5 hover:bg-black/70 transition-colors"
                                >
                                    <XCircle className="h-4 w-4" />
                                </button>
                            </div>
                        ) : (
                            <div
                                onClick={() => fileInputRef.current?.click()}
                                className="border-2 border-dashed border-slate-200 rounded-2xl hover:border-teal-300 transition-colors cursor-pointer group flex flex-col items-center justify-center gap-2 py-8 bg-slate-50 hover:bg-teal-50/30"
                            >
                                <div className="h-12 w-12 rounded-full bg-white shadow-sm flex items-center justify-center group-hover:scale-110 transition-transform">
                                    <Camera className="h-5 w-5 text-teal-600" strokeWidth={2} />
                                </div>
                                <p className="text-sm font-semibold text-slate-600 group-hover:text-teal-700 transition-colors">
                                    Haz clic para subir una foto
                                </p>
                                <p className="text-xs text-slate-400">PNG, JPG hasta 5MB · También puedes usar la cámara</p>
                            </div>
                        )}
                    </div>

                    {/* Error */}
                    {error && (
                        <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-xl">
                            <AlertTriangle className="h-4 w-4 text-red-500 flex-shrink-0" />
                            <p className="text-xs text-red-600 font-semibold">{error}</p>
                        </div>
                    )}

                    {/* Submit */}
                    <button
                        onClick={handleSubmit}
                        disabled={loading}
                        className="w-full bg-teal-800 hover:bg-teal-700 text-white font-bold text-base py-4 rounded-full shadow-lg shadow-teal-900/20 hover:shadow-teal-900/30 hover:-translate-y-0.5 active:translate-y-0 transition-all duration-200 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        {loading ? (
                            <><Loader2 className="h-5 w-5 animate-spin" /> Enviando...</>
                        ) : (
                            <><Send className="h-5 w-5" /> Enviar Reporte</>
                        )}
                    </button>
                </div>
            </div>
        </MainLayout>
    );
};
