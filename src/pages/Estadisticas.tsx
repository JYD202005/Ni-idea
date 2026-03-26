import { useRouter } from 'expo-router';
import {
    AlertTriangle,
    CheckCircle2,
    Leaf,
    Loader2,
    MapPin,
    Trash2,
    TrendingDown,
    TrendingUp,
    Users,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { MainLayout } from '../components/MainLayout';
import { supabase } from '../supabaseClient';

// --- Reusable Sub-Components ---
const StatBadge = ({ value, positive = true }: { value: string; positive?: boolean }) => (
    <span className={`inline-flex items-center gap-1 text-[10px] font-bold px-2.5 py-1 rounded-full uppercase tracking-wider ${positive ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-600'}`}>
        {positive ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
        {value}
    </span>
);

const MiniBar = ({ height, color }: { height: string; color: string }) => (
    <div className={`w-[10px] rounded-full transition-all duration-700 ${color}`} style={{ height }} />
);

const DonutChart = ({ value, total, color, trackColor }: { value: number; total: number; color: string; trackColor: string; }) => {
    const r = 36;
    const circ = 2 * Math.PI * r;
    const pct = total > 0 ? value / total : 0;
    const dash = pct * circ;
    return (
        <svg width="90" height="90" viewBox="0 0 90 90" className="-rotate-90">
            <circle cx="45" cy="45" r={r} fill="none" strokeWidth="10" className={trackColor} />
            <circle cx="45" cy="45" r={r} fill="none" strokeWidth="10" className={color} strokeDasharray={`${dash} ${circ}`} strokeLinecap="round" style={{ transition: 'stroke-dasharray 1s ease' }} />
        </svg>
    );
};

const ProgressBar = ({ label, value, max, color, unit }: { label: string; value: number; max: number; color: string; unit: string; }) => (
    <div>
        <div className="flex justify-between items-center mb-1.5">
            <span className="text-[11px] font-semibold text-slate-600">{label}</span>
            <span className="text-[11px] font-bold text-slate-800">{value.toLocaleString()}{unit}</span>
        </div>
        <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
            <div className={`h-full rounded-full ${color} transition-all duration-1000`} style={{ width: `${max > 0 ? (value / max) * 100 : 0}%` }} />
        </div>
    </div>
);

// --- Main Page ---
export const Estadisticas = () => {
    const router = useRouter();
    const navigate = (path: string) => router.push(path as any);
    const [loading, setLoading] = useState(true);
    const [totalUsers, setTotalUsers] = useState(0);
    const [totalWaste, setTotalWaste] = useState(0);
    const [totalReports, setTotalReports] = useState(0);
    const [totalDenuncias, setTotalDenuncias] = useState(0);
    const [wasteByType, setWasteByType] = useState<any[]>([]);
    const [monthlyData, setMonthlyData] = useState<any[]>([]);
    const [localitiesActive, setLocalitiesActive] = useState(0);

    useEffect(() => {
        fetchStats();
    }, []);

    const fetchStats = async () => {
        setLoading(true);

        // 1. Users
        const { count: usersCount } = await supabase.from('users').select('*', { count: 'exact', head: true });
        setTotalUsers(usersCount || 0);

        // 2. Denuncias & Reportes
        const { count: dCount } = await supabase.from('denuncias').select('*', { count: 'exact', head: true });
        const { count: rCount } = await supabase.from('reportes').select('*', { count: 'exact', head: true });
        setTotalDenuncias(dCount || 0);
        setTotalReports(rCount || 0);

        // 3. Basura total y por mes
        const { data: reportes } = await supabase.from('reportes').select('cantidad_basura_total, created_at, id_localizacion');
        let wasteSum = 0;
        const monthsMap: Record<string, number> = {
            'E': 0, 'F': 0, 'M': 0, 'A': 0, 'My': 0, 'J': 0,
            'Jl': 0, 'Ag': 0, 'S': 0, 'O': 0, 'N': 0, 'D': 0
        };
        const monthNames = ['E', 'F', 'M', 'A', 'My', 'J', 'Jl', 'Ag', 'S', 'O', 'N', 'D'];
        const uniqueLocs = new Set<number>();

        (reportes || []).forEach(r => {
            wasteSum += (r.cantidad_basura_total || 0);
            if (r.id_localizacion) uniqueLocs.add(r.id_localizacion);
            const d = new Date(r.created_at);
            const m = monthNames[d.getMonth()];
            monthsMap[m] += 1; // Count of reports per month, or we could sum waste. Let's do count of reports.
        });
        setTotalWaste(wasteSum);
        setLocalitiesActive(uniqueLocs.size);
        setMonthlyData(Object.entries(monthsMap).map(([month, value]) => ({ month, value })));

        // 4. Waste Breakdown
        const { data: desechos } = await supabase.from('desechos').select('cantidad, tipos_desechos(nombre, abreviatura)');
        const byType: Record<string, { total: number; abr: string }> = {};
        (desechos || []).forEach((d: any) => {
            const name = d.tipos_desechos?.nombre || 'Otro';
            if (!byType[name]) byType[name] = { total: 0, abr: d.tipos_desechos?.abreviatura || 'Kg' };
            byType[name].total += (d.cantidad || 0);
        });

        // Convert to array and assign nice colors
        const bgColors = ['bg-teal-500', 'bg-cyan-400', 'bg-blue-400', 'bg-slate-400', 'bg-emerald-400', 'bg-amber-400', 'bg-rose-400'];
        const typeArr = Object.entries(byType)
            .sort((a, b) => b[1].total - a[1].total)
            .map(([label, val], i) => ({
                label,
                value: val.total,
                unit: ' ' + val.abr,
                color: bgColors[i % bgColors.length]
            }));
        setWasteByType(typeArr);

        setLoading(false);
    };

    const maxChartVal = Math.max(...monthlyData.map(d => d.value), 1);
    const maxWasteVal = wasteByType.length > 0 ? wasteByType[0].value : 1;

    // Organic vs Non-Organic for Donut (assuming 'Orgánico' is in the names)
    const organicWaste = wasteByType.find(w => w.label.includes('Orgánic'))?.value || 0;
    const plasticWaste = wasteByType.find(w => w.label.includes('Plástic'))?.value || 0;
    const recycledWaste = (organicWaste + plasticWaste); // Simplified for visual
    const donutPct = totalWaste > 0 ? Math.round((recycledWaste / totalWaste) * 100) : 0;

    if (loading) {
        return (
            <MainLayout>
                <div className="flex items-center justify-center h-[60vh] text-slate-400">
                    <Loader2 className="h-8 w-8 animate-spin" />
                </div>
            </MainLayout>
        );
    }

    return (
        <MainLayout>
            {/* Header */}
            <div className="flex flex-col lg:flex-row justify-between items-start lg:items-end mb-14 gap-6">
                <div className="flex flex-col gap-3 pt-10">
                    <h1 className="text-[2.6rem] font-black text-slate-900 tracking-tight leading-tight">
                        Estadísticas de <span className="text-teal-700 italic font-serif">Impacto</span>
                    </h1>
                    <p className="text-slate-500 text-sm mt-3 max-w-md leading-relaxed">
                        Métricas en tiempo real del rendimiento y participación comunitaria basadas en la base de datos de GEMAR.
                    </p>
                </div>
                {/* Summary pills */}
                <div className="flex flex-col gap-3">
                    <div className="flex items-center gap-2 bg-emerald-50 border border-emerald-100 rounded-2xl px-5 py-3 shadow-sm">
                        <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                        <span className="text-xs font-bold text-emerald-700">Sistema operando óptimamente</span>
                    </div>
                </div>
            </div>

            {/* ---- ROW 1: KPI Cards ---- */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 mb-10">
                <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm flex flex-col justify-between min-h-[160px]">
                    <div className="flex justify-between items-start">
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest leading-tight">Basura Total<br />Procesada</span>
                        <div className="bg-teal-50 p-2 rounded-xl"><Trash2 className="h-4 w-4 text-teal-600" /></div>
                    </div>
                    <div>
                        <span className="text-4xl font-black text-slate-900 tracking-tight">{totalWaste < 1000 ? totalWaste.toFixed(1) : (totalWaste / 1000).toFixed(1)}</span>
                        <span className="text-sm font-semibold text-slate-400 ml-1.5">{totalWaste < 1000 ? 'Kg' : 'Ton'}</span>
                    </div>
                </div>

                <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm flex flex-col justify-between min-h-[160px]">
                    <div className="flex justify-between items-start">
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest leading-tight">Usuarios<br />Registrados</span>
                        <div className="bg-blue-50 p-2 rounded-xl"><Users className="h-4 w-4 text-blue-500" /></div>
                    </div>
                    <div>
                        <span className="text-4xl font-black text-slate-900 tracking-tight">{totalUsers}</span>
                        <span className="text-sm font-semibold text-slate-400 ml-1.5">activos</span>
                    </div>
                </div>

                <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm flex flex-col justify-between min-h-[160px]">
                    <div className="flex justify-between items-start">
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest leading-tight">Reportes &<br />Manifiestos</span>
                        <div className="bg-cyan-50 p-2 rounded-xl"><Leaf className="h-4 w-4 text-cyan-600" /></div>
                    </div>
                    <div>
                        <span className="text-4xl font-black text-slate-900 tracking-tight">{totalReports}</span>
                        <span className="text-sm font-semibold text-slate-400 ml-1.5">completados</span>
                    </div>
                </div>

                <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm flex flex-col justify-between min-h-[160px]">
                    <div className="flex justify-between items-start">
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest leading-tight">Localidades<br />Activas</span>
                        <div className="bg-amber-50 p-2 rounded-xl"><MapPin className="h-4 w-4 text-amber-500" /></div>
                    </div>
                    <div>
                        <span className="text-4xl font-black text-slate-900 tracking-tight">{localitiesActive}</span>
                        <span className="text-sm font-semibold text-slate-400 ml-1.5">zonas</span>
                    </div>
                </div>
            </div>

            {/* ---- ROW 2: Activity Chart + Waste Breakdown ---- */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-10">
                {/* Trend Chart */}
                <div className="lg:col-span-2 bg-white rounded-3xl p-8 border border-slate-100 shadow-sm">
                    <div className="flex justify-between items-start mb-8">
                        <div>
                            <h3 className="text-lg font-black text-slate-900 tracking-tight">Actividad de Recolección</h3>
                            <p className="text-xs text-slate-400 font-medium mt-1">Reportes completados por mes (año actual)</p>
                        </div>
                    </div>

                    <div className="flex items-end gap-2 h-44">
                        {monthlyData.map((d, i) => {
                            const pct = maxChartVal > 0 ? d.value / maxChartVal : 0;
                            const isLast = i === new Date().getMonth();
                            return (
                                <div key={i} className="flex-1 flex flex-col items-center gap-1.5 group">
                                    <span className={`text-[9px] font-bold transition-opacity ${isLast || d.value > 0 ? 'opacity-100 text-teal-700' : 'opacity-0 group-hover:opacity-60 text-slate-500'}`}>
                                        {d.value}
                                    </span>
                                    <div className={`w-full rounded-t-xl transition-all duration-700 ${isLast ? 'bg-teal-600' : d.value > 0 ? 'bg-teal-300' : 'bg-slate-100 group-hover:bg-slate-200'}`} style={{ height: `${pct * 160 + (d.value ? 10 : 0)}px` }} />
                                    <span className={`text-[9px] font-bold ${isLast ? 'text-teal-700' : 'text-slate-400'}`}>{d.month}</span>
                                </div>
                            );
                        })}
                    </div>
                </div>

                {/* Waste Breakdown */}
                <div className="bg-[#DCEAEF] rounded-3xl p-8 flex flex-col shadow-inner">
                    <div className="flex items-center gap-3 mb-6">
                        <div className="bg-white/60 p-2.5 rounded-xl"><Trash2 className="h-5 w-5 text-teal-800" /></div>
                        <h3 className="text-base font-black text-slate-900 leading-tight">Top Residuos<br />por Categoría</h3>
                    </div>
                    <div className="flex flex-col gap-5 flex-1 justify-center">
                        {wasteByType.length > 0 ? (
                            wasteByType.slice(0, 5).map((item, i) => (
                                <ProgressBar key={i} label={item.label} value={item.value} max={maxWasteVal} color={item.color} unit={item.unit} />
                            ))
                        ) : (
                            <p className="text-sm text-teal-800/60 font-medium text-center">Aún no hay desglose de residuos registrado.</p>
                        )}
                    </div>
                </div>
            </div>

            {/* ---- ROW 3: Extra Stats ---- */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Ratio Donut */}
                <div className="bg-white rounded-3xl p-8 border border-slate-100 shadow-sm flex flex-col">
                    <h3 className="text-base font-black text-slate-900 mb-1">Tasa de Residuos Objetivo</h3>
                    <p className="text-xs text-slate-400 font-medium mb-6">Proporción de material orgánico + reciclable clave</p>

                    <div className="flex items-center justify-around flex-1 py-4">
                        <div className="relative flex items-center justify-center">
                            <DonutChart value={donutPct} total={100} color="stroke-emerald-500" trackColor="stroke-slate-100" />
                            <div className="absolute flex flex-col items-center">
                                <span className="text-2xl font-black text-slate-900 leading-none">{donutPct}%</span>
                            </div>
                        </div>

                        <div className="flex flex-col gap-4">
                            <div className="flex items-center gap-3">
                                <div className="h-3 w-3 rounded-full bg-emerald-500" />
                                <div>
                                    <span className="text-[11px] font-semibold text-slate-600 block">Orgánico/Plástico</span>
                                    <span className="text-[11px] font-bold text-slate-800">{recycledWaste.toLocaleString()} Kg</span>
                                </div>
                            </div>
                            <div className="flex items-center gap-3">
                                <div className="h-3 w-3 rounded-full bg-slate-200" />
                                <div>
                                    <span className="text-[11px] font-semibold text-slate-600 block">Otros (Mixtos)</span>
                                    <span className="text-[11px] font-bold text-slate-800">{(totalWaste - recycledWaste).toLocaleString()} Kg</span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Status Box */}
                <div className="bg-[#0e515f] rounded-3xl p-8 text-white flex flex-col justify-between shadow-xl shadow-teal-900/20 relative overflow-hidden">
                    <div className="absolute -top-24 -right-24 w-64 h-64 bg-teal-400 rounded-full opacity-20 blur-[60px]" />
                    <div className="relative z-10">
                        <div className="bg-teal-800/50 w-fit p-3 rounded-xl mb-4 border border-teal-700/50">
                            <AlertTriangle className="h-6 w-6 text-teal-300" />
                        </div>
                        <h3 className="text-2xl font-black mb-2 leading-tight">Denuncias Ciudadanas Activas</h3>
                        <p className="text-teal-200/80 text-sm font-medium leading-relaxed max-w-sm">
                            El involucramiento ciudadano es clave. Se han recibido <strong>{totalDenuncias}</strong> reportes a través de la aplicación GEMAR.
                        </p>
                    </div>

                    <div className="mt-8 pt-6 border-t border-teal-700/50 flex items-center justify-between relative z-10">
                        <div>
                            <span className="text-[10px] uppercase tracking-widest font-bold text-teal-300 block mb-1">Estado de Atención</span>
                            <span className="text-2xl font-black tracking-tight">{totalDenuncias > 0 ? Math.round((totalReports / totalDenuncias) * 100) : 0}% <span className="text-sm font-medium text-teal-200">resueltas</span></span>
                        </div>
                        <button onClick={() => navigate('/publicaciones')} className="px-5 py-2.5 bg-teal-400 hover:bg-teal-300 text-[#0e515f] text-xs font-black uppercase tracking-wider rounded-xl transition-colors">
                            Ver Mapa
                        </button>
                    </div>
                </div>
            </div>
        </MainLayout>
    );
};