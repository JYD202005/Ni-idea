import { useState, useEffect } from 'react';
import { useRouter } from 'expo-router';
import { MainLayout } from '../components/MainLayout';
import {
    Eye,
    Volume2,
    Play,
    HelpCircle,
    Save,
    Activity,
    CheckCircle2
} from 'lucide-react';

const Toggle = ({ enabled, onChange }: { enabled: boolean; onChange: (v: boolean) => void }) => (
    <button
        onClick={() => onChange(!enabled)}
        className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-[#1A6B3C] focus:ring-offset-2 ${enabled ? 'bg-[#1A6B3C]' : 'bg-slate-200'
            }`}
    >
        <span
            className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${enabled ? 'translate-x-6' : 'translate-x-1'
                }`}
        />
    </button>
);

const AccessibilityOption = ({
    title,
    subtitle,
    selected,
    onSelect,
}: {
    title: string;
    subtitle: string;
    selected: boolean;
    onSelect: () => void;
}) => (
    <div
        onClick={onSelect}
        className={`flex items-center justify-between p-3 rounded-2xl cursor-pointer transition-all border ${selected
            ? 'bg-white border-teal-200 shadow-sm'
            : 'border-transparent hover:bg-white/50'
            }`}
    >
        <div>
            <p className={`text-sm font-bold ${selected ? 'text-teal-900' : 'text-slate-600'}`}>
                {title}
            </p>
            <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-widest mt-0.5">
                {subtitle}
            </p>
        </div>
        <div
            className={`h-5 w-5 rounded-full flex items-center justify-center border-2 transition-colors ${selected ? 'border-teal-500 bg-teal-500' : 'border-slate-300'
                }`}
        >
            {selected && <CheckCircle2 className="h-3.5 w-3.5 text-white" strokeWidth={3} />}
        </div>
    </div>
);

export default function Accesibilidad() {
    const router = useRouter();
    const navigate = (path: string) => router.push(path as any);

    const [highContrast, setHighContrast] = useState(false);
    const [fontScale, setFontScale] = useState(100);
    const [reducedMotion, setReducedMotion] = useState(false);
    const [audioDesc, setAudioDesc] = useState(false);
    const [screenReader, setScreenReader] = useState(false);
    const [saved, setSaved] = useState(false);

    // Load from LocalStorage
    useEffect(() => {
        try {
            const prefs = localStorage.getItem('gemar_accessibility');
            if (prefs) {
                const parsed = JSON.parse(prefs);
                setHighContrast(parsed.highContrast || false);
                setFontScale(parsed.fontScale || 100);
                setReducedMotion(parsed.reducedMotion || false);
                setAudioDesc(parsed.audioDesc || false);
                setScreenReader(parsed.screenReader || false);
            }
        } catch (e) { console.error('Error loading prefs', e); }
    }, []);

    const savePreferences = () => {
        const prefs = { highContrast, fontScale, reducedMotion, audioDesc, screenReader };
        localStorage.setItem('gemar_accessibility', JSON.stringify(prefs));
        
        // Optional: Apply visual changes to document here
        if (highContrast) document.documentElement.classList.add('high-contrast-mode');
        else document.documentElement.classList.remove('high-contrast-mode');

        if (reducedMotion) document.documentElement.classList.add('reduced-motion');
        else document.documentElement.classList.remove('reduced-motion');

        document.documentElement.style.fontSize = `${fontScale}%`;

        setSaved(true);
        setTimeout(() => setSaved(false), 3000);
    };

    const ticks = [
        { label: 'Regular', value: 100 },
        { label: 'Mediana', value: 115 },
        { label: 'Grande', value: 125 },
        { label: 'Extra Grande', value: 140 },
    ];

    const sliderPercent = ((fontScale - 100) / (140 - 100)) * 100;

    return (
        <MainLayout>
            <div className="space-y-6">
                {/* Header */}
                <div>
                    <h1 className="text-4xl font-black text-[#0B2724] leading-tight">
                        Inclusión &amp;{' '}
                        <span className="italic text-teal-700">Accesibilidad</span>
                    </h1>
                    <p className="mt-3 text-sm text-slate-500 max-w-lg leading-relaxed">
                        Personaliza tu experiencia en GEMAR según tus necesidades. Creemos que la
                        tecnología debe ser para todos, sin excluir a nadie.
                    </p>
                </div>

                {/* Grid Row 1 */}
                <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
                    {/* Visual Controls */}
                    <div className="md:col-span-7 bg-white rounded-3xl border border-slate-100 shadow-sm p-7">
                        <div className="flex items-center gap-3 mb-6">
                            <div className="h-10 w-10 rounded-full bg-[#EEF7FB] flex items-center justify-center shrink-0">
                                <Eye className="h-5 w-5 text-teal-600" strokeWidth={2} />
                            </div>
                            <div>
                                <h2 className="font-bold text-slate-900 text-base">Controles Visuales</h2>
                                <p className="text-xs text-slate-400">Ajusta cómo se ve la plataforma para mayor claridad.</p>
                            </div>
                        </div>

                        {/* High Contrast */}
                        <div className="flex items-center justify-between bg-[#F4FAF5] rounded-2xl px-5 py-4 mb-6">
                            <div>
                                <p className="font-semibold text-sm text-slate-800">Modo Alto Contraste</p>
                                <p className="text-xs text-slate-400 mt-0.5">Aumenta la visibilidad entre texto y fondos.</p>
                            </div>
                            <Toggle enabled={highContrast} onChange={setHighContrast} />
                        </div>

                        {/* Font Scale */}
                        <div className="px-1">
                            <div className="flex items-center justify-between mb-3">
                                <p className="font-semibold text-sm text-slate-800">Tamaño del Texto Central</p>
                                <p className="font-bold text-[#22C55E] text-sm">{fontScale}%</p>
                            </div>

                            <div className="relative">
                                {/* Track */}
                                <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                                    <div
                                        className="h-full bg-[#1A6B3C] rounded-full transition-all"
                                        style={{ width: `${sliderPercent}%` }}
                                    />
                                </div>
                                {/* Thumb */}
                                <input
                                    type="range"
                                    min={100}
                                    max={140}
                                    step={5}
                                    value={fontScale}
                                    onChange={(e) => setFontScale(Number(e.target.value))}
                                    className="absolute inset-0 w-full opacity-0 cursor-pointer h-2"
                                />
                                {/* Visual thumb */}
                                <div
                                    className="absolute top-1/2 -translate-y-1/2 h-5 w-5 rounded-full bg-[#1A6B3C] border-2 border-white shadow-md transition-all pointer-events-none"
                                    style={{ left: `calc(${sliderPercent}% - 10px)` }}
                                />
                            </div>

                            {/* Tick labels */}
                            <div className="flex justify-between mt-2">
                                {ticks.map((t) => (
                                    <button
                                        key={t.value}
                                        onClick={() => setFontScale(t.value)}
                                        className={`text-[9px] font-semibold tracking-wider transition-colors ${fontScale === t.value ? 'text-[#1A6B3C]' : 'text-slate-400 hover:text-slate-600'
                                            }`}
                                    >
                                        {t.label}
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>

                    {/* Reduced Motion (Replaces Language) */}
                    <div className="md:col-span-5 bg-[#EEF7FB] rounded-3xl p-6 space-y-4">
                        <div className="flex items-center gap-3 mb-2">
                            <div className="h-10 w-10 rounded-full bg-white/60 flex items-center justify-center shrink-0">
                                <Activity className="h-5 w-5 text-teal-700" strokeWidth={2} />
                            </div>
                            <div>
                                <h2 className="font-bold text-slate-900 text-base">Animaciones</h2>
                                <p className="text-xs text-slate-500">Gestión de movimiento en pantalla.</p>
                            </div>
                        </div>

                        <AccessibilityOption
                            title="Desempaño Estándar"
                            subtitle="Animaciones completas"
                            selected={!reducedMotion}
                            onSelect={() => setReducedMotion(false)}
                        />
                        <AccessibilityOption
                            title="Movimiento Reducido"
                            subtitle="Minimiza distracciones"
                            selected={reducedMotion}
                            onSelect={() => setReducedMotion(true)}
                        />
                        
                        {reducedMotion && (
                            <div className="mt-2 bg-white/60 rounded-xl p-3">
                                <p className="text-[11px] text-teal-800 font-medium">Se detendrán los deslizamientos, transiciones complejas y efectos de carga flotantes.</p>
                            </div>
                        )}
                    </div>
                </div>

                {/* Grid Row 2 */}
                <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
                    {/* Audio Support */}
                    <div className="md:col-span-6 bg-[#EEF7FB] rounded-3xl p-6">
                        <div className="flex items-center gap-3 mb-5">
                            <div className="h-10 w-10 rounded-full bg-white/60 flex items-center justify-center shrink-0">
                                <Volume2 className="h-5 w-5 text-slate-700" strokeWidth={2} />
                            </div>
                            <h2 className="font-bold text-slate-900 text-base">Asistencia de Lectura</h2>
                        </div>

                        <div className="space-y-4">
                            <div className="flex items-center justify-between">
                                <p className="text-sm font-medium text-slate-700">Descripciones de Audio (Imágenes)</p>
                                <Toggle enabled={audioDesc} onChange={setAudioDesc} />
                            </div>
                            <div className="flex items-center justify-between">
                                <p className="text-sm font-medium text-slate-700">Filtros para Lector de Pantalla</p>
                                <Toggle enabled={screenReader} onChange={setScreenReader} />
                            </div>
                        </div>

                        <div className="mt-5 bg-white/60 rounded-2xl p-4">
                            <p className="text-xs text-slate-500 italic leading-relaxed">
                                {audioDesc ? 
                                    '"Descripciones automáticas activadas para fotos de denuncias y áreas recuperadas."' : 
                                    '"Activa las opciones arriba para interactuar con VoiceOver / TalkBack de manera optimizada."'}
                            </p>
                        </div>
                    </div>

                    {/* Tutorial Panel */}
                    <div className="md:col-span-6 bg-white rounded-3xl border border-slate-100 shadow-sm p-6 flex flex-col justify-between">
                        <div className="flex items-start justify-between">
                            <div>
                                <p className="text-[10px] font-bold tracking-widest text-slate-400 uppercase mb-1">Tutorial Rápido</p>
                                <h3 className="font-black text-slate-900 text-xl leading-tight">Uso del App con Accesibilidad</h3>
                                <p className="text-xs text-slate-400 mt-2 leading-relaxed max-w-sm">
                                    Conoce cómo enviar denuncias ambientales de forma sencilla con comandos de voz y gestos simplificados.
                                </p>
                            </div>
                            <div className="h-12 w-12 rounded-xl bg-teal-50 flex items-center justify-center shadow-sm shrink-0">
                                <Play className="h-5 w-5 text-teal-600 ml-0.5" fill="currentColor" />
                            </div>
                        </div>
                        <div className="mt-6 flex flex-wrap gap-2">
                            <span className="px-3 py-1.5 bg-slate-50 text-slate-600 font-semibold text-xs rounded-lg border border-slate-100">Visión Limitada</span>
                            <span className="px-3 py-1.5 bg-slate-50 text-slate-600 font-semibold text-xs rounded-lg border border-slate-100">Motricidad</span>
                            <span className="px-3 py-1.5 bg-slate-50 text-slate-600 font-semibold text-xs rounded-lg border border-slate-100">Dislexia</span>
                        </div>
                    </div>
                </div>

                {/* Footer Buttons */}
                <div className="flex flex-col-reverse md:flex-row items-center justify-between bg-transparent pt-4 gap-4">
                    <div className="text-center md:text-left">
                        <p className="font-bold text-slate-800 text-sm">¿Encontraste un problema de accesibilidad?</p>
                        <p className="text-xs text-slate-400 mt-0.5">
                            Tu retroalimentación nos ayuda a mejorar GEMAR para todos.
                        </p>
                    </div>
                    <div className="flex flex-col sm:flex-row items-center gap-3 w-full md:w-auto">
                        <button className="w-full sm:w-auto flex justify-center items-center gap-2 px-6 py-3 rounded-2xl bg-[#EEF7FB] text-teal-800 text-sm font-semibold hover:bg-teal-50 transition-colors border border-teal-100">
                            <HelpCircle className="h-4 w-4" />
                            <span>Reportar Barrera</span>
                        </button>
                        <button 
                            onClick={savePreferences}
                            className={`w-full sm:w-auto flex justify-center items-center gap-2 px-6 py-3 rounded-2xl text-white text-sm font-semibold transition-all shadow-md ${saved ? 'bg-emerald-500 scale-95' : 'bg-[#0B2724] hover:bg-teal-900 hover:shadow-lg hover:-translate-y-0.5'}`}
                        >
                            {saved ? <CheckCircle2 className="h-4 w-4" /> : <Save className="h-4 w-4" />}
                            <span>{saved ? 'Guardado' : 'Guardar Preferencias'}</span>
                        </button>
                    </div>
                </div>
            </div>
        </MainLayout>
    );
}
