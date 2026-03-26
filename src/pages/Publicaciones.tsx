import { MainLayout } from '../components/MainLayout';
import { useState, lazy, Suspense, useEffect } from 'react';
import { useRouter } from 'expo-router';
import { supabase } from '../supabaseClient';
import { ClientOnly } from '../components/ClientOnly';
import { MapPin, Calendar, Eye, Plus, Search, Loader2 } from 'lucide-react';

const MapaReportes = lazy(() => import('../components/mapa').then(m => ({ default: m.MapaReportes })));

interface Localizacion {
    latitud: number;
    longitud: number;
    ciudad: { nombre: string } | null;
}

interface Denuncia {
    id_denuncias: number;
    descripcion: string;
    estado: string;
    prioridad: string;
    localizacion: Localizacion | null;
    link_bucket: string | null;
    created_at: string;
}

interface Reporte {
    id_reportes: number;
    descripcion: string;
    cantidad_basura_total: number;
    localizacion: Localizacion | null;
    link_bucket: string | null;
    created_at: string;
}

export default function Publicaciones() {
    const router = useRouter();
    const navigate = (path: string) => router.push(path as any);
    const [searchTerm, setSearchTerm] = useState('');
    const [filterStatus, setFilterStatus] = useState<'all' | 'Completado' | 'En Proceso' | 'Pendiente'>('all');
    
    const [denuncias, setDenuncias] = useState<Denuncia[]>([]);
    const [reportes, setReportes] = useState<Reporte[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        setLoading(true);
        const [resDenuncias, resReportes] = await Promise.all([
            supabase.from('denuncias').select(`
                id_denuncias, descripcion, estado, prioridad, link_bucket, created_at,
                localizacion (latitud, longitud, ciudad (nombre))
            `).order('created_at', { ascending: false }),
            supabase.from('reportes').select(`
                id_reportes, descripcion, cantidad_basura_total, link_bucket, created_at,
                localizacion (latitud, longitud, ciudad (nombre))
            `).order('created_at', { ascending: false })
        ]);

        if (resDenuncias.data) setDenuncias(resDenuncias.data as unknown as Denuncia[]);
        if (resReportes.data) setReportes(resReportes.data as unknown as Reporte[]);
        setLoading(false);
    };

    // Filter logic
    const filteredDenuncias = denuncias.filter(d => {
        const matchesSearch = d.descripcion.toLowerCase().includes(searchTerm.toLowerCase());
        const matchesStatus = filterStatus === 'all' || d.estado === filterStatus;
        return matchesSearch && matchesStatus;
    });

    const filteredReportes = reportes.filter(r => {
        const matchesSearch = r.descripcion.toLowerCase().includes(searchTerm.toLowerCase());
        // Reportes are always implicitly "Completado" as they represent cleaned areas
        const matchesStatus = filterStatus === 'all' || filterStatus === 'Completado';
        return matchesSearch && matchesStatus;
    });

    // Unified List for Cards
    const mixedList: any[] = [
        ...filteredDenuncias.map(d => ({ ...d, isReporte: false })),
        ...filteredReportes.map(r => ({ ...r, isReporte: true }))
    ].sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

    const statusConfig: any = {
        'Completado': { label: 'Completado', color: 'bg-emerald-100 text-emerald-700' },
        'En Proceso': { label: 'En Proceso', color: 'bg-amber-100 text-amber-700' },
        'Pendiente': { label: 'Pendiente', color: 'bg-red-100 text-red-700' },
    };

    return (
        <MainLayout>
            <div className="space-y-6">
                {/* Header */}
                <div>
                    <h1 className="text-4xl font-black text-[#0B2724] leading-tight">
                        Historial &amp; <span className="italic text-[#22C55E]">Mapa Público</span>
                    </h1>
                    <p className="mt-3 text-sm text-slate-500 max-w-lg leading-relaxed">
                        Visualiza todas las denuncias comunitarias y las áreas que hemos recuperado y limpiado conjuntamente.
                    </p>
                </div>
                
                {/* Zona de mapa */}
                <div className="bg-white rounded-3xl border border-slate-100 shadow-lg p-5">
                    <div className="flex items-center justify-between mb-4">
                        <div>
                            <h2 className="text-xl font-bold text-[#0B2724]">Mapa interactivo</h2>
                            <p className="text-xs text-slate-500">Los marcadores reflejan los filtros aplicados abajo.</p>
                        </div>
                    </div>
                    <ClientOnly>
                        <Suspense fallback={<div className="h-[400px] flex items-center justify-center bg-slate-100 text-slate-400 font-bold rounded-2xl"><Loader2 className="animate-spin h-6 w-6 mr-2" /> Cargando Mapa...</div>}>
                            <MapaReportes denuncias={filteredDenuncias} reportes={filteredReportes} />
                        </Suspense>
                    </ClientOnly>
                </div>

                {/* Controls Section */}
                <div className="flex flex-col lg:flex-row items-center justify-between gap-4">
                    {/* Search Bar */}
                    <div className="flex-1 w-full relative">
                        <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                            <Search className="h-4 w-4 text-slate-400" />
                        </div>
                        <input
                            type="text"
                            placeholder="Buscar en la descripción o título..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full pl-10 pr-4 py-3 bg-white border border-slate-200 text-slate-700 placeholder:text-slate-400 text-sm font-medium rounded-2xl outline-none focus:ring-2 focus:ring-teal-500 transition-all"
                        />
                    </div>

                    {/* Filter Buttons */}
                    <div className="flex items-center gap-2 overflow-x-auto w-full lg:w-auto pb-2 lg:pb-0">
                        {['all', 'Pendiente', 'En Proceso', 'Completado'].map(status => (
                            <button
                                key={status}
                                onClick={() => setFilterStatus(status as any)}
                                className={`px-5 py-3 rounded-2xl text-sm font-bold whitespace-nowrap transition-all ${
                                    filterStatus === status
                                        ? 'bg-[#1A6B3C] text-white shadow-lg shadow-teal-900/20'
                                        : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                                }`}
                            >
                                {status === 'all' ? 'Todos Unidos' : statusConfig[status]?.label || status}
                            </button>
                        ))}
                    </div>

                    <button
                        onClick={() => navigate('/reportes')}
                        className="flex items-center gap-2 px-6 py-3 shrink-0 rounded-2xl bg-[#22C55E] text-white text-sm font-bold hover:bg-emerald-600 transition-all shadow-lg shadow-emerald-900/20 hover:-translate-y-0.5"
                    >
                        <Plus className="h-5 w-5" />
                        <span>Levantar Denuncia</span>
                    </button>
                </div>

                {/* Reports Grid */}
                <div>
                    {loading ? (
                        <div className="flex justify-center py-20 text-slate-400">
                            <Loader2 className="h-8 w-8 animate-spin" />
                        </div>
                    ) : mixedList.length > 0 ? (
                        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                            {mixedList.map((item, idx) => (
                                <div key={idx} className="group bg-white rounded-3xl overflow-hidden border border-slate-100 shadow-sm hover:shadow-xl transition-all duration-300 hover:-translate-y-1">
                                    <div className="relative h-48 bg-slate-100 flex items-center justify-center">
                                        {item.link_bucket && typeof item.link_bucket === 'string' && item.link_bucket.trim() !== '' ? (
                                            <img 
                                                src={item.link_bucket} 
                                                alt="Foto de la zona" 
                                                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" 
                                                onError={(e) => {
                                                    // Fallback to placeholder if original image is broken or fails to load
                                                    const target = e.target as HTMLImageElement;
                                                    target.onerror = null; // prevent infinite loop
                                                    target.src = item.isReporte 
                                                        ? "https://images.unsplash.com/photo-1532996122724-e3c354a0b15b?q=80&w=600&auto=format&fit=crop"
                                                        : "https://images.unsplash.com/photo-1528323273322-d81458248d40?q=80&w=600&auto=format&fit=crop";
                                                    target.className = "w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 opacity-90";
                                                }}
                                            />
                                        ) : item.isReporte ? (
                                            <img src="https://images.unsplash.com/photo-1532996122724-e3c354a0b15b?q=80&w=600&auto=format&fit=crop" alt="Área limpia" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 opacity-90" />
                                        ) : (
                                            <img src="https://images.unsplash.com/photo-1528323273322-d81458248d40?q=80&w=600&auto=format&fit=crop" alt="Problema reportado" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 opacity-90" />
                                        )}
                                        <div className="absolute top-4 right-4">
                                            {item.isReporte ? (
                                                <span className="px-3 py-1.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-emerald-100 text-emerald-800 shadow-sm">
                                                    Área Limpia
                                                </span>
                                            ) : (
                                                <span className={`px-3 py-1.5 rounded-full text-[10px] font-black uppercase tracking-wider shadow-sm ${statusConfig[item.estado]?.color || 'bg-slate-100 text-slate-700'}`}>
                                                    Denuncia: {item.estado}
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                    <div className="p-6">
                                        <div className="flex items-start gap-3 mb-4">
                                            <MapPin className="h-5 w-5 text-teal-600 shrink-0 mt-0.5" />
                                            <div>
                                                <p className="font-bold text-slate-700 text-sm">
                                                    {item.localizacion?.ciudad?.nombre || 'Ciudad no especificada'}
                                                </p>
                                                <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider mt-0.5">
                                                    {item.localizacion?.latitud?.toFixed(4)}, {item.localizacion?.longitud?.toFixed(4)}
                                                </p>
                                            </div>
                                        </div>
                                        <p className="text-sm text-slate-600 mb-6 leading-relaxed line-clamp-3 min-h-[60px]">
                                            {item.descripcion}
                                        </p>
                                        <div className="flex items-center justify-between pt-4 border-t border-slate-100">
                                            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-400">
                                                <Calendar className="h-4 w-4" />
                                                <span>{new Date(item.created_at).toLocaleDateString('es-MX')}</span>
                                            </div>
                                            {item.isReporte && (
                                                <span className="text-xs font-black text-teal-700 bg-teal-50 px-2.5 py-1 rounded-lg">
                                                    {item.cantidad_basura_total} Kg
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="flex flex-col items-center justify-center py-20 text-center bg-white rounded-3xl border border-dashed border-slate-200">
                            <div className="h-16 w-16 rounded-full bg-slate-50 flex items-center justify-center mb-4">
                                <Search className="h-6 w-6 text-slate-400" />
                            </div>
                            <p className="text-base font-bold text-slate-700 mb-1">No se encontraron resultados</p>
                            <p className="text-sm text-slate-500">Intenta utilizar otra palabra o filtro diferente.</p>
                        </div>
                    )}
                </div>
            </div>
        </MainLayout>
    );
}
