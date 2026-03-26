import { MainLayout } from '../components/MainLayout';
import { useState, useEffect } from 'react';
import { useRouter } from 'expo-router';
import { Bell, Shield, User, LogOut, Loader2, Database, Save, CheckCircle2, ShieldAlert } from 'lucide-react';
import { supabase } from '../supabaseClient';

function Toggle({ enabled, onChange }: { enabled: boolean; onChange: (v: boolean) => void }) {
    return (
        <button
            role="switch"
            aria-checked={enabled}
            onClick={() => onChange(!enabled)}
            className={`relative inline-flex h-7 w-12 items-center rounded-full transition-colors duration-200 focus:outline-none ${enabled ? 'bg-[#1A6B3C]' : 'bg-slate-200'}`}
        >
            <span className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition-transform duration-200 ${enabled ? 'translate-x-6' : 'translate-x-1'}`} />
        </button>
    );
}

export default function Settings() {
    const router = useRouter();
    const navigate = (path: string) => router.push(path as any);
    
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    
    // User state
    const [userAuth, setUserAuth] = useState<any>(null);
    const [profile, setProfile] = useState<any>(null);
    
    // Dummy preferences (since there are no DB columns for these)
    const [emailNotifications, setEmailNotifications] = useState(true);
    const [pushNotifications, setPushNotifications] = useState(false);
    const [dataSharing, setDataSharing] = useState(true);

    // Admin state
    const [allUsers, setAllUsers] = useState<any[]>([]);

    useEffect(() => {
        loadUserProfile();
    }, []);

    const loadUserProfile = async () => {
        setLoading(true);
        const { data: { user }, error: authError } = await supabase.auth.getUser();
        
        if (authError || !user) {
            navigate('/');
            return;
        }
        
        setUserAuth(user);

        // Fetch custom profile from public.users table
        const { data: userData, error: dbError } = await supabase
            .from('users')
            .select('*')
            .eq('id_user', user.id)
            .single();

        if (!dbError && userData) {
            setProfile(userData);
            
            // If admin, load all users for the panel
            if (userData.administrador) {
                const { data: adminUsers } = await supabase
                    .from('users')
                    .select('id_user, nombre_completo, email, telefono, administrador, activo')
                    .order('nombre_completo', { ascending: true });
                if (adminUsers) setAllUsers(adminUsers);
            }
        }
        
        setLoading(false);
    };

    const handleSignOut = async () => {
        await supabase.auth.signOut();
        navigate('/');
    };

    const toggleAdminStatus = async (userId: string, currentStatus: boolean) => {
        const { error } = await supabase
            .from('users')
            .update({ administrador: !currentStatus })
            .eq('id_user', userId);
            
        if (!error) {
            setAllUsers(prev => prev.map(u => u.id_user === userId ? { ...u, administrador: !currentStatus } : u));
        }
    };

    const handleSaveProfile = async () => {
        setSaving(true);
        // We simulate saving preferences as there are no columns for notifications
        await new Promise(resolve => setTimeout(resolve, 800));
        setSaving(false);
    };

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
            <div className="space-y-6 max-w-5xl mx-auto">
                {/* Header */}
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end mb-8 gap-4">
                    <div>
                        <h1 className="text-4xl font-black text-[#0B2724] leading-tight">
                            Perfil &amp; <span className="italic text-teal-700">Ajustes</span>
                        </h1>
                        <p className="mt-3 text-sm text-slate-500 max-w-lg leading-relaxed">
                            Gestiona tu información personal, preferencias de notificaciones y sesión en la plataforma GEMAR.
                        </p>
                    </div>
                    {profile?.administrador && (
                        <div className="flex items-center gap-2 bg-amber-50 border border-amber-200 text-amber-800 px-4 py-2 rounded-xl text-sm font-bold shadow-sm">
                            <ShieldAlert className="h-4 w-4" /> Modo Administrador
                        </div>
                    )}
                </div>

                {/* Grid Row 1 */}
                <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
                    {/* User Profile Info */}
                    <div className="md:col-span-5 bg-white rounded-3xl border border-slate-100 shadow-sm p-8 flex flex-col items-center text-center">
                        <div className="h-24 w-24 rounded-full bg-[#EEF7FB] flex items-center justify-center mb-4 border-4 border-white shadow-lg overflow-hidden relative">
                            <User className="h-10 w-10 text-teal-700" strokeWidth={1.5} />
                            {profile?.administrador && (
                                <div className="absolute bottom-0 w-full bg-amber-400 h-5 flex items-center justify-center">
                                    <span className="text-[9px] font-black uppercase tracking-widest text-amber-900">Admin</span>
                                </div>
                            )}
                        </div>
                        <h2 className="text-xl font-black text-slate-900">{profile?.nombre_completo || 'Usuario sin nombre'}</h2>
                        <p className="text-sm text-slate-500 mt-1">{userAuth?.email || userAuth?.phone || 'Sin contacto'}</p>
                        
                        <div className="w-full mt-8 space-y-3 text-left">
                            <div className="bg-slate-50 rounded-xl p-3 border border-slate-100">
                                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-0.5">Localidad</span>
                                <span className="text-sm font-semibold text-slate-700">{profile?.localidad || 'Reconocimiento automático'}</span>
                            </div>
                            <div className="bg-slate-50 rounded-xl p-3 border border-slate-100">
                                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-0.5">ID de Usuario</span>
                                <span className="text-xs font-mono text-slate-500 truncate block">{userAuth?.id}</span>
                            </div>
                        </div>

                        <button 
                            onClick={handleSignOut}
                            className="mt-8 w-full flex items-center justify-center gap-2 px-4 py-3 bg-rose-50 text-rose-600 rounded-xl font-bold hover:bg-rose-100 transition-colors"
                        >
                            <LogOut className="h-4 w-4" /> Cerrar Sesión
                        </button>
                    </div>

                    {/* Preferences & Privacy */}
                    <div className="md:col-span-7 flex flex-col gap-6">
                        <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-7">
                            <div className="flex items-center gap-3 mb-6">
                                <div className="h-10 w-10 rounded-full bg-[#EEF7FB] flex items-center justify-center">
                                    <Bell className="h-5 w-5 text-teal-600" strokeWidth={2} />
                                </div>
                                <div>
                                    <h2 className="font-bold text-slate-900 text-base">Notificaciones</h2>
                                    <p className="text-xs text-slate-400">Controla cómo interactúas con la plataforma.</p>
                                </div>
                            </div>

                            <div className="space-y-3">
                                <div className="flex items-center justify-between bg-slate-50 rounded-2xl px-5 py-4">
                                    <div>
                                        <p className="font-semibold text-sm text-slate-800">Alertas de Estado</p>
                                        <p className="text-xs text-slate-400 mt-0.5">Cuando tus reportes cambian de estado.</p>
                                    </div>
                                    <Toggle enabled={emailNotifications} onChange={setEmailNotifications} />
                                </div>
                                <div className="flex items-center justify-between bg-slate-50 rounded-2xl px-5 py-4">
                                    <div>
                                        <p className="font-semibold text-sm text-slate-800">Notificaciones Push</p>
                                        <p className="text-xs text-slate-400 mt-0.5">Alertas importantes en tiempo real.</p>
                                    </div>
                                    <Toggle enabled={pushNotifications} onChange={setPushNotifications} />
                                </div>
                            </div>
                        </div>

                        <div className="bg-[#EEF7FB] rounded-3xl p-7 flex-1">
                            <div className="flex items-center gap-3 mb-6">
                                <div className="h-10 w-10 rounded-full bg-white flex items-center justify-center shadow-sm">
                                    <Shield className="h-5 w-5 text-teal-700" strokeWidth={2} />
                                </div>
                                <div>
                                    <h2 className="font-bold text-slate-900 text-base">Privacidad</h2>
                                    <p className="text-xs text-teal-800/60">Gestionas qué información se reporta.</p>
                                </div>
                            </div>

                            <div className="space-y-4">
                                <div className="flex items-center justify-between">
                                    <div>
                                        <p className="text-sm font-medium text-slate-800">Compartir Datos Anónimos</p>
                                        <p className="text-[11px] text-teal-800/60 mt-0.5 max-w-[200px]">Usamos esto para alimentar las gráficas públicas.</p>
                                    </div>
                                    <Toggle enabled={dataSharing} onChange={setDataSharing} />
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* --- ADMIN PANEL --- */}
                {profile?.administrador && (
                    <div className="bg-[#0B2724] rounded-3xl shadow-xl shadow-teal-900/10 p-8 text-white mt-10">
                        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-8">
                            <div className="flex items-center gap-4">
                                <div className="bg-teal-500/20 p-3 rounded-2xl border border-teal-400/30">
                                    <Database className="h-6 w-6 text-teal-300" />
                                </div>
                                <div>
                                    <h2 className="text-xl font-black text-white">Panel de Administración</h2>
                                    <p className="text-teal-200/70 text-sm">Gestiona usuarios y roles del sistema.</p>
                                </div>
                            </div>
                            <div className="bg-teal-900/50 px-4 py-2 rounded-xl text-teal-200 font-bold text-sm border border-teal-700">
                                {allUsers.length} Usuarios Totales
                            </div>
                        </div>

                        <div className="bg-teal-950/40 rounded-2xl border border-teal-800/50 overflow-hidden">
                            <div className="overflow-x-auto">
                                <table className="w-full text-left text-sm">
                                    <thead className="bg-teal-900/30 border-b border-teal-800/50 text-teal-300">
                                        <tr>
                                            <th className="px-6 py-4 font-bold tracking-wider">Nombre</th>
                                            <th className="px-6 py-4 font-bold tracking-wider">Contacto</th>
                                            <th className="px-6 py-4 font-bold tracking-wider">Rol</th>
                                            <th className="px-6 py-4 font-bold tracking-wider text-right">Acción</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-teal-800/30">
                                        {allUsers.map((u) => (
                                            <tr key={u.id_user} className="hover:bg-teal-900/20 transition-colors">
                                                <td className="px-6 py-4">
                                                    <span className="font-semibold text-white">{u.nombre_completo || 'Sin nombre'}</span>
                                                </td>
                                                <td className="px-6 py-4 text-teal-200/80">
                                                    {u.email || u.telefono || 'N/A'}
                                                </td>
                                                <td className="px-6 py-4">
                                                    {u.administrador ? (
                                                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-500/20 text-amber-300 text-[10px] font-black uppercase tracking-widest border border-amber-500/30">
                                                            <ShieldAlert className="h-3 w-3" /> Admin
                                                        </span>
                                                    ) : (
                                                        <span className="inline-flex items-center px-2.5 py-1 rounded-lg bg-teal-500/10 text-teal-200 text-[10px] font-black uppercase tracking-widest border border-teal-800">
                                                            Usuario
                                                        </span>
                                                    )}
                                                </td>
                                                <td className="px-6 py-4 text-right">
                                                    {u.id_user !== userAuth.id && (
                                                        <button 
                                                            onClick={() => toggleAdminStatus(u.id_user, u.administrador)}
                                                            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${u.administrador ? 'bg-rose-500/10 text-rose-300 hover:bg-rose-500/20 border border-rose-500/30' : 'bg-teal-500/10 text-teal-300 hover:bg-teal-500/20 border border-teal-600/30'}`}
                                                        >
                                                            {u.administrador ? 'Revocar Admin' : 'Hacer Admin'}
                                                        </button>
                                                    )}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>
                )}

                {/* Footer Save Button */}
                <div className="flex justify-end pt-4">
                    <button 
                        onClick={handleSaveProfile}
                        disabled={saving}
                        className="flex items-center gap-2 px-8 py-3.5 rounded-2xl bg-[#0B2724] text-white text-sm font-bold shadow-lg hover:-translate-y-0.5 hover:shadow-xl hover:bg-teal-900 transition-all disabled:opacity-70 disabled:hover:translate-y-0"
                    >
                        {saving ? <Loader2 className="h-5 w-5 animate-spin" /> : <Save className="h-5 w-5" />}
                        <span>{saving ? 'Guardando...' : 'Guardar Preferencias'}</span>
                    </button>
                </div>
            </div>
        </MainLayout>
    );
}
