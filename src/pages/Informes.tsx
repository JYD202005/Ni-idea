import { useRouter } from 'expo-router';
import {
    AlertTriangle,
    CheckCircle,
    ClipboardList, FileText,
    Loader2,
    Package,
    Plus,
    Trash2,
    Upload,
    X
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { MainLayout } from '../components/MainLayout';
import { supabase } from '../supabaseClient';
import { getFileFromInput, uploadFile } from '../utils/supabaseStorage';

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

interface Reporte {
    id_reportes: number;
    descripcion: string;
    cantidad_basura_total: number;
    created_at: string;
    link_bucket: string | null;
    estado?: string;
}

export default function Informes() {
    const router = useRouter();

    // KPI states
    const [totalWaste, setTotalWaste] = useState(0);
    const [totalReportes, setTotalReportes] = useState(0);
    const [totalDenuncias, setTotalDenuncias] = useState(0);
    const [wasteByType, setWasteByType] = useState<{ nombre: string; total: number; abreviatura: string }[]>([]);

    // Form states
    const [showForm, setShowForm] = useState(false);
    const [tipos, setTipos] = useState<TipoDesecho[]>([]);
    const [descripcion, setDescripcion] = useState('');
    const [desechos, setDesechos] = useState<DesechoRow[]>([]);
    const [foto, setFoto] = useState<File | null>(null);
    const [fotoPreview, setFotoPreview] = useState<string | null>(null);
    const [ticketFile, setTicketFile] = useState<File | null>(null);
    const [empresaResiduo, setEmpresaResiduo] = useState('');
    const [loading, setLoading] = useState(false);
    const [success, setSuccess] = useState(false);
    const [error, setError] = useState('');

    // Table
    const [reportes, setReportes] = useState<Reporte[]>([]);
    const [loadingData, setLoadingData] = useState(true);

    useEffect(() => {
        fetchAll();
    }, []);

    const fetchAll = async () => {
        setLoadingData(true);
        await Promise.all([fetchKPIs(), fetchTipos(), fetchReportes()]);
        setLoadingData(false);
    };

    const fetchKPIs = async () => {
        // Total waste
        const { data: wasteData } = await supabase
            .from('reportes')
            .select('cantidad_basura_total');
        const total = (wasteData || []).reduce((acc, r) => acc + (r.cantidad_basura_total || 0), 0);
        setTotalWaste(total);

        // Total reports
        const { count: rCount } = await supabase.from('reportes').select('*', { count: 'exact', head: true });
        setTotalReportes(rCount || 0);

        // Total denuncias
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
            .select('id_reportes, descripcion, cantidad_basura_total, created_at, link_bucket')
            .order('created_at', { ascending: false })
            .limit(20);
        setReportes(data || []);
    };

    const addDesechoRow = () => {
        if (tipos.length === 0) return;
        setDesechos([...desechos, { id_tipo: tipos[0].id_tipos_desechos, nombre: tipos[0].nombre, cantidad: 0, abreviatura: tipos[0].abreviatura }]);
    };

    const updateDesecho = (index: number, field: string, value: any) => {
        const updated = [...desechos];
        if (field === 'id_tipo') {
            const tipo = tipos.find(t => t.id_tipos_desechos === value);
            updated[index] = { ...updated[index], id_tipo: value, nombre: tipo?.nombre || '', abreviatura: tipo?.abreviatura || 'Kg' };
        } else {
            updated[index] = { ...updated[index], [field]: value };
        }
        setDesechos(updated);
    };

    const removeDesecho = (index: number) => {
        setDesechos(desechos.filter((_, i) => i !== index));
    };

    const handleSubmit = async () => {
        setError('');
        if (!descripcion.trim()) { setError('Agrega una descripción.'); return; }
        if (desechos.length === 0) { setError('Agrega al menos un tipo de desecho.'); return; }

        setLoading(true);
        try {
            const { data: { user } } = await supabase.auth.getUser();
            if (!user) throw new Error('Debes iniciar sesión.');

            // Upload photo
            let photoUrl: string | null = null;
            if (foto) {
                photoUrl = await uploadFile(foto, 'evidencias', 'reportes');
            }

            // Calculate total
            const cantidadTotal = desechos.reduce((acc, d) => acc + d.cantidad, 0);

            // Create report
            const { data: reporte, error: repErr } = await supabase.from('reportes').insert({
                id_user: user.id,
                descripcion: descripcion.trim(),
                cantidad_basura_total: cantidadTotal,
                link_bucket: photoUrl,
            }).select('id_reportes').single();

            if (repErr) throw repErr;

            // Create desechos rows
            const desechosInsert = desechos.map(d => ({
                id_reporte: reporte.id_reportes,
                id_tipo_desecho: d.id_tipo,
                cantidad: d.cantidad,
            }));
            await supabase.from('desechos').insert(desechosInsert);

            // Upload ticket if present
            if (ticketFile && empresaResiduo.trim()) {
                const ticketUrl = await uploadFile(ticketFile, 'evidencias', 'tickets');
                await supabase.from('tickets').insert({
                    id_user: user.id,
                    empresa_residuo: empresaResiduo.trim(),
                    cantidad: cantidadTotal,
                    link_ticket: ticketUrl,
                });
            }

            setSuccess(true);
            setShowForm(false);
            setDescripcion('');
            setDesechos([]);
            setFoto(null);
            setFotoPreview(null);
            setTicketFile(null);
            setEmpresaResiduo('');
            fetchAll();
            setTimeout(() => setSuccess(false), 3000);

        } catch (err: any) {
            setError(err.message);
        }
        setLoading(false);
    };

    const maxWaste = Math.max(...wasteByType.map(w => w.total), 1);

    return (
        <MainLayout>
            <div className="bg-[#f5f7f9] min-h-screen rounded-[2.5rem] p-6 lg:p-10 shadow-inner">

                {/* Header */}
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-10 gap-6">
                    <div>
                        <p className="text-xs font-bold text-teal-700 uppercase tracking-[0.2em] mb-2">Módulo Administrativo</p>
                        <h1 className="text-4xl font-black text-[#0B2724] leading-tight">
                            Informes &amp; <span className="italic text-[#22C55E]">Manifiestos</span>
                        </h1>
                    </div>
                    <button
                        onClick={() => setShowForm(!showForm)}
                        className="flex items-center gap-2 bg-teal-800 text-white font-bold text-sm px-6 py-3.5 rounded-2xl shadow-lg hover:bg-teal-700 transition-all"
                    >
                        <Plus className="h-4 w-4" />
                        {showForm ? 'Cerrar Formulario' : 'Nuevo Informe'}
                    </button>
                </div>

                {/* Success */}
                {success && (
                    <div className="mb-6 flex items-center gap-3 p-4 bg-emerald-50 border border-emerald-200 rounded-2xl">
                        <CheckCircle className="h-5 w-5 text-emerald-600" />
                        <p className="text-sm font-bold text-emerald-700">¡Informe registrado correctamente!</p>
                    </div>
                )}

                {/* KPI Cards */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
                    <div className="bg-[#0e515f] rounded-3xl p-6 lg:p-8 flex flex-col justify-between text-white shadow-xl shadow-teal-900/10">
                        <p className="text-[10px] font-bold tracking-widest uppercase text-teal-200/80 mb-3">Score de Resiliencia</p>
                        <h2 className="text-5xl font-bold tracking-tighter">{totalReportes > 0 ? Math.min(Math.round(totalReportes * 8.8), 100) : 0}</h2>
                        <p className="text-xs text-teal-100/80 mt-6 font-medium leading-relaxed">Basado en la actividad de reportes e informes.</p>
                    </div>

                    <div className="bg-white rounded-3xl p-6 lg:p-8 flex flex-col justify-between border border-slate-100 shadow-sm">
                        <div className="flex items-center gap-2 mb-3">
                            <ClipboardList className="h-4 w-4 text-slate-400" />
                            <p className="text-[10px] font-bold tracking-widest uppercase text-slate-400">Basura Total</p>
                        </div>
                        <div className="flex items-baseline gap-1 mt-1">
                            <h2 className="text-4xl font-black text-slate-900 tracking-tighter">{totalWaste.toLocaleString()}</h2>
                            <span className="text-sm font-bold text-slate-400">Kg</span>
                        </div>
                        <p className="text-[11px] text-[#043d42] mt-6 font-semibold">Histórico acumulado GEMAR</p>
                    </div>

                    <div className="bg-white rounded-3xl p-6 lg:p-8 flex flex-col justify-between border border-slate-100 shadow-sm">
                        <div className="flex items-center gap-2 mb-3">
                            <FileText className="h-4 w-4 text-slate-400" />
                            <p className="text-[10px] font-bold tracking-widest uppercase text-slate-400">Informes</p>
                        </div>
                        <h2 className="text-4xl font-black text-slate-900 tracking-tighter mt-1">{totalReportes}</h2>
                        <p className="text-[11px] text-emerald-600 font-bold mt-6">Informes registrados</p>
                    </div>

                    <div className="bg-white rounded-3xl p-6 lg:p-8 flex flex-col justify-between border border-slate-100 shadow-sm">
                        <div className="flex items-center gap-2 mb-3">
                            <AlertTriangle className="h-4 w-4 text-slate-400" />
                            <p className="text-[10px] font-bold tracking-widest uppercase text-slate-400">Denuncias</p>
                        </div>
                        <h2 className="text-4xl font-black text-slate-900 tracking-tighter mt-1">{totalDenuncias}</h2>
                        <p className="text-[11px] text-amber-600 font-bold mt-6">Denuncias ciudadanas</p>
                    </div>
                </div>

                {/* New Informe Form */}
                {showForm && (
                    <div className="bg-white rounded-3xl p-8 border border-slate-100 shadow-sm mb-8">
                        <h2 className="text-xl font-black text-slate-900 mb-6">Nuevo Informe de Residuos</h2>

                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                            {/* Left: Description + Photo */}
                            <div className="space-y-5">
                                <div>
                                    <label className="block text-[10px] font-bold uppercase tracking-[0.15em] text-slate-400 mb-2">Descripción</label>
                                    <textarea
                                        rows={4}
                                        value={descripcion}
                                        onChange={e => setDescripcion(e.target.value)}
                                        placeholder="Describe el informe de recolección..."
                                        className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 text-sm text-slate-700 placeholder:text-slate-400 outline-none focus:ring-2 focus:ring-teal-400 resize-none"
                                    />
                                </div>

                                <div>
                                    <label className="block text-[10px] font-bold uppercase tracking-[0.15em] text-slate-400 mb-2">Evidencia Fotográfica</label>
                                    <input type="file" accept="image/*" className="hidden" id="informe-foto" onChange={(e) => {
                                        const f = getFileFromInput(e);
                                        if (f) { setFoto(f); const r = new FileReader(); r.onload = () => setFotoPreview(r.result as string); r.readAsDataURL(f); }
                                    }} />
                                    {fotoPreview ? (
                                        <div className="relative rounded-2xl overflow-hidden border border-slate-200">
                                            <img src={fotoPreview} alt="" className="w-full h-32 object-cover" />
                                            <button onClick={() => { setFoto(null); setFotoPreview(null); }} className="absolute top-2 right-2 bg-black/50 text-white rounded-full p-1"><X className="h-3 w-3" /></button>
                                        </div>
                                    ) : (
                                        <label htmlFor="informe-foto" className="border-2 border-dashed border-slate-200 rounded-2xl hover:border-teal-300 cursor-pointer flex items-center justify-center gap-2 py-6 bg-slate-50 hover:bg-teal-50/30 transition-all">
                                            <Upload className="h-4 w-4 text-teal-600" />
                                            <span className="text-sm font-semibold text-slate-500">Subir foto</span>
                                        </label>
                                    )}
                                </div>

                                {/* Ticket Upload */}
                                <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
                                    <label className="block text-[10px] font-bold uppercase tracking-[0.15em] text-slate-400 mb-2">📄 Manifiesto / Ticket (Opcional)</label>
                                    <input
                                        type="text"
                                        value={empresaResiduo}
                                        onChange={e => setEmpresaResiduo(e.target.value)}
                                        placeholder="Empresa de residuos (ej. CleanCity SA)"
                                        className="w-full bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-sm mb-2 outline-none focus:ring-2 focus:ring-teal-400"
                                    />
                                    <input type="file" accept="image/*,application/pdf" className="text-xs text-slate-500" onChange={(e) => {
                                        const f = getFileFromInput(e);
                                        if (f) setTicketFile(f);
                                    }} />
                                </div>
                            </div>

                            {/* Right: Waste Breakdown */}
                            <div>
                                <div className="flex items-center justify-between mb-3">
                                    <label className="text-[10px] font-bold uppercase tracking-[0.15em] text-slate-400">Desglose de Desechos</label>
                                    <button onClick={addDesechoRow} className="flex items-center gap-1 text-xs font-bold text-teal-700 hover:text-teal-900 transition-colors">
                                        <Plus className="h-3.5 w-3.5" /> Agregar
                                    </button>
                                </div>

                                {desechos.length === 0 ? (
                                    <div className="border-2 border-dashed border-slate-200 rounded-2xl p-8 text-center">
                                        <Package className="h-8 w-8 text-slate-300 mx-auto mb-2" />
                                        <p className="text-sm text-slate-400">Agrega los tipos de desecho recolectados</p>
                                        <button onClick={addDesechoRow} className="mt-3 text-xs font-bold text-teal-700 bg-teal-50 px-4 py-2 rounded-xl hover:bg-teal-100 transition-colors">
                                            + Primer desecho
                                        </button>
                                    </div>
                                ) : (
                                    <div className="space-y-3">
                                        {desechos.map((d, i) => (
                                            <div key={i} className="flex items-center gap-2 p-3 bg-slate-50 rounded-2xl">
                                                <select
                                                    value={d.id_tipo}
                                                    onChange={e => updateDesecho(i, 'id_tipo', parseInt(e.target.value))}
                                                    className="flex-1 bg-white border border-slate-200 rounded-xl px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-teal-400"
                                                >
                                                    {tipos.map(t => (
                                                        <option key={t.id_tipos_desechos} value={t.id_tipos_desechos}>{t.nombre}</option>
                                                    ))}
                                                </select>
                                                <input
                                                    type="number"
                                                    min={0}
                                                    step={0.1}
                                                    value={d.cantidad || ''}
                                                    onChange={e => updateDesecho(i, 'cantidad', parseFloat(e.target.value) || 0)}
                                                    placeholder="0"
                                                    className="w-24 bg-white border border-slate-200 rounded-xl px-3 py-2.5 text-sm text-right outline-none focus:ring-2 focus:ring-teal-400"
                                                />
                                                <span className="text-xs font-bold text-slate-400 w-6">{d.abreviatura}</span>
                                                <button onClick={() => removeDesecho(i)} className="text-slate-300 hover:text-red-500 transition-colors">
                                                    <X className="h-4 w-4" />
                                                </button>
                                            </div>
                                        ))}
                                        <div className="flex justify-between items-center pt-3 border-t border-slate-200">
                                            <span className="text-xs font-bold text-slate-500">Total:</span>
                                            <span className="text-lg font-black text-slate-900">
                                                {desechos.reduce((acc, d) => acc + d.cantidad, 0).toFixed(1)} unidades
                                            </span>
                                        </div>
                                    </div>
                                )}

                                {error && (
                                    <div className="mt-4 flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-xl">
                                        <AlertTriangle className="h-4 w-4 text-red-500" />
                                        <p className="text-xs text-red-600 font-semibold">{error}</p>
                                    </div>
                                )}

                                <button
                                    onClick={handleSubmit}
                                    disabled={loading}
                                    className="w-full mt-6 bg-teal-800 hover:bg-teal-700 text-white font-bold py-3.5 rounded-2xl shadow-lg transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                                >
                                    {loading ? <><Loader2 className="h-4 w-4 animate-spin" /> Guardando...</> : 'Registrar Informe'}
                                </button>
                            </div>
                        </div>
                    </div>
                )}

                {/* Waste Breakdown + Recent Reports */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {/* Waste by Type */}
                    <div className="bg-white rounded-3xl p-8 border border-slate-100 shadow-sm">
                        <div className="flex items-center gap-2 mb-6">
                            <Trash2 className="h-5 w-5 text-teal-700" />
                            <h3 className="text-base font-black text-slate-900">Residuos por Categoría</h3>
                        </div>
                        {wasteByType.length === 0 ? (
                            <p className="text-sm text-slate-400 text-center py-8">Sin datos aún</p>
                        ) : (
                            <div className="space-y-4">
                                {wasteByType.slice(0, 8).map((w, i) => (
                                    <div key={i}>
                                        <div className="flex justify-between items-center mb-1.5">
                                            <span className="text-[11px] font-semibold text-slate-600">{w.nombre}</span>
                                            <span className="text-[11px] font-bold text-slate-800">{w.total.toLocaleString()} {w.abreviatura}</span>
                                        </div>
                                        <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                                            <div
                                                className="h-full rounded-full bg-teal-500 transition-all duration-1000"
                                                style={{ width: `${(w.total / maxWaste) * 100}%` }}
                                            />
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Recent Reports Table */}
                    <div className="lg:col-span-2 bg-white rounded-3xl p-8 border border-slate-100 shadow-sm">
                        <h3 className="text-base font-black text-slate-900 mb-6">Informes Recientes</h3>
                        {reportes.length === 0 ? (
                            <p className="text-sm text-slate-400 text-center py-8">No hay informes registrados</p>
                        ) : (
                            <div className="space-y-3">
                                {reportes.map((r) => (
                                    <div key={r.id_reportes} className="flex items-center gap-4 p-4 bg-slate-50 rounded-2xl hover:bg-slate-100 transition-colors">
                                        {r.link_bucket ? (
                                            <img src={r.link_bucket} alt="" className="h-12 w-12 rounded-xl object-cover flex-shrink-0" />
                                        ) : (
                                            <div className="h-12 w-12 rounded-xl bg-teal-50 flex items-center justify-center flex-shrink-0">
                                                <FileText className="h-5 w-5 text-teal-600" />
                                            </div>
                                        )}
                                        <div className="flex-1 min-w-0">
                                            <p className="text-sm font-semibold text-slate-800 truncate">{r.descripcion}</p>
                                            <p className="text-xs text-slate-400 mt-0.5">
                                                {new Date(r.created_at).toLocaleDateString('es-MX', { day: 'numeric', month: 'short', year: 'numeric' })}
                                            </p>
                                        </div>
                                        <div className="text-right">
                                            <p className="text-sm font-black text-slate-900">{r.cantidad_basura_total?.toLocaleString() || 0}</p>
                                            <p className="text-[10px] font-bold text-slate-400 uppercase">Kg total</p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </MainLayout>
    );
}