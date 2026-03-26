import { useState } from 'react';
import { useWindowDimensions } from 'react-native';
import { usePathname, useRouter } from 'expo-router';
import { NotificationPanel } from './Notification';
import { ProfilePanel } from './Profile';
import { Bell, Search, Home as HomeIcon, Blocks, NotebookPenIcon, GaugeCircle, Settings, Newspaper, LogIn, MessageSquare } from 'lucide-react';

const GEMARLogo = require('../../assets/GEMAR.png');

export const MainLayout = ({ children, scrollEnabled = true }: { children: React.ReactNode, scrollEnabled?: boolean }) => {
    const [showNotifications, setShowNotifications] = useState(false);
    const [showProfileMenu, setShowProfileMenu] = useState(false);
    
    const pathname = usePathname();
    const router = useRouter();

    const navigate = (path: string) => {
        router.push(path as any);
    };

    // lg breakpoint in Tailwind is 1024px
    const { width } = useWindowDimensions();
    const isDesktop = width >= 1024;

    const navItems = [
        { path: "/", id: "inicio", label: "Inicio", icon: <HomeIcon className="w-4 h-4" /> },
        { path: "/reportes", id: "reportes", label: "Reportes", icon: <Blocks className="w-4 h-4" /> },
        { path: "/informes", id: "informes", label: "Informes", icon: <NotebookPenIcon className="w-4 h-4" /> },
        { path: "/publicaciones", id: "publicaciones", label: "Publicaciones", icon: <Newspaper className="w-4 h-4" /> },
        { path: "/estadisticas", id: "estadisticas", label: "Estadísticas", icon: <GaugeCircle className="w-4 h-4" /> },
        { path: "/mensajes", id: "mensajes", label: "Comunidad", icon: <MessageSquare className="w-4 h-4" /> }
    ];

    const routeToNav: Record<string, string> = {
        "/": "inicio",
        "/reportes": "reportes",
        "/estadisticas": "estadisticas",
        "/publicaciones": "publicaciones",
        "/informes": "informes",
        "/mensajes": "mensajes",
    };
    const activeNav = routeToNav[pathname] ?? "inicio";

    return (
        <div className="min-h-screen bg-slate-50 flex flex-col font-sans overflow-x-hidden">
            {/* ══════ Single-Row AppBar ══════ */}
            <header 
                style={{ 
                    background: 'linear-gradient(135deg, #0f766e 0%, #115e59 40%, #064e3b 100%)',
                    height: isDesktop ? 72 : 56,
                    paddingLeft: isDesktop ? 40 : 16,
                    paddingRight: isDesktop ? 40 : 16,
                    position: 'sticky',
                    top: 0,
                    zIndex: 50,
                    display: 'flex',
                    alignItems: 'center',
                    gap: isDesktop ? 24 : 12,
                    boxShadow: '0 4px 24px rgba(0,0,0,0.15)',
                }}
            >
                {/* Logo */}
                <div 
                    style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer', flexShrink: 0 }}
                    onClick={() => navigate("/")}
                >
                    <div style={{ backgroundColor: 'rgba(255,255,255,0.15)', padding: 6, borderRadius: 10, border: '1px solid rgba(255,255,255,0.1)' }}>
                        <img 
                            src={typeof GEMARLogo === 'string' ? GEMARLogo : (GEMARLogo?.uri || '')}
                            alt="GEMAR logo" 
                            style={{ height: 28, width: 28 }}
                        />
                    </div>
                    {isDesktop && (
                        <span style={{ fontWeight: 800, fontSize: 20, color: '#fff', letterSpacing: -0.5 }}>
                            G.E.M.A.R
                        </span>
                    )}
                </div>

                {/* Navigation Links */}
                {isDesktop && (
                    <nav style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                        {navItems.map((item) => {
                            const isActive = activeNav === item.id;
                            return (
                                <button
                                    key={item.id}
                                    onClick={() => navigate(item.path)}
                                    style={{
                                        padding: '8px 18px',
                                        fontSize: 14,
                                        fontWeight: isActive ? 700 : 600,
                                        color: isActive ? '#ffffff' : 'rgba(255,255,255,0.6)',
                                        backgroundColor: isActive ? 'rgba(255,255,255,0.15)' : 'transparent',
                                        borderRadius: 10,
                                        border: 'none',
                                        cursor: 'pointer',
                                        transition: 'all 0.2s',
                                        letterSpacing: 0.3,
                                    }}
                                    onMouseEnter={(e) => {
                                        if (!isActive) {
                                            (e.target as HTMLElement).style.color = '#ffffff';
                                            (e.target as HTMLElement).style.backgroundColor = 'rgba(255,255,255,0.1)';
                                        }
                                    }}
                                    onMouseLeave={(e) => {
                                        if (!isActive) {
                                            (e.target as HTMLElement).style.color = 'rgba(255,255,255,0.6)';
                                            (e.target as HTMLElement).style.backgroundColor = 'transparent';
                                        }
                                    }}
                                >
                                    {item.label}
                                </button>
                            );
                        })}
                    </nav>
                )}

                {/* Spacer */}
                <div style={{ flex: 1 }} />

                {/* Search Bar */}
                {isDesktop && (
                    <div style={{ position: 'relative', width: 220 }}>
                        <div style={{ position: 'absolute', top: 0, bottom: 0, left: 12, display: 'flex', alignItems: 'center', pointerEvents: 'none' }}>
                            <Search size={14} color="rgba(255,255,255,0.5)" strokeWidth={2.5} />
                        </div>
                        <input
                            type="text"
                            placeholder="Buscar..."
                            style={{
                                width: '100%',
                                paddingLeft: 34,
                                paddingRight: 12,
                                paddingTop: 8,
                                paddingBottom: 8,
                                backgroundColor: 'rgba(255,255,255,0.1)',
                                border: '1px solid rgba(255,255,255,0.15)',
                                color: '#ffffff',
                                fontSize: 13,
                                fontWeight: 500,
                                borderRadius: 50,
                                outline: 'none',
                            }}
                        />
                    </div>
                )}

                {/* Register CTA */}
                {isDesktop && (
                    <button
                        style={{
                            backgroundColor: '#10b981',
                            color: '#ffffff',
                            borderRadius: 50,
                            padding: '9px 22px',
                            fontSize: 12,
                            fontWeight: 900,
                            border: 'none',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            gap: 8,
                            flexShrink: 0,
                            boxShadow: '0 2px 8px rgba(16,185,129,0.25)',
                        }}
                        onClick={() => navigate("/login")}
                    >
                        <LogIn size={14} color="#ffffff" strokeWidth={2.5} />
                        REGISTRARSE
                    </button>
                )}

                {/* Notifications */}
                <div style={{ position: 'relative' }}>
                    <button
                        onClick={() => setShowNotifications(prev => !prev)}
                        style={{
                            padding: 8,
                            color: '#ffffff',
                            backgroundColor: 'transparent',
                            border: 'none',
                            borderRadius: '50%',
                            cursor: 'pointer',
                            position: 'relative',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                        }}
                        aria-label="Notificaciones"
                    >
                        <Bell size={20} color="#ffffff" strokeWidth={2} />
                        <span style={{
                            position: 'absolute', top: 4, right: 4,
                            height: 8, width: 8,
                            backgroundColor: '#34d399',
                            borderRadius: '50%',
                            border: '2px solid #115e59',
                        }} />
                    </button>
                    {showNotifications && (
                        <div style={{ position: 'absolute', right: 0, top: '100%', marginTop: 8, width: 320, zIndex: 50 }}>
                            <NotificationPanel onClose={() => setShowNotifications(false)} />
                        </div>
                    )}
                </div>

                {/* Profile */}
                <div style={{ position: 'relative' }}>
                    <button
                        onClick={() => {
                            setShowProfileMenu(prev => !prev);
                            setShowNotifications(false);
                        }}
                        style={{
                            height: 38, width: 38,
                            borderRadius: '50%',
                            overflow: 'hidden',
                            border: '2px solid rgba(255,255,255,0.35)',
                            cursor: 'pointer',
                            flexShrink: 0,
                            padding: 0,
                            backgroundColor: 'transparent',
                        }}
                    >
                        <img src="https://i.pravatar.cc/150?img=68" alt="Profile" style={{ height: '100%', width: '100%', objectFit: 'cover' }} />
                    </button>
                    {showProfileMenu && (
                        <div style={{ position: 'absolute', right: 0, top: '100%', marginTop: 8, width: 224, zIndex: 50 }}>
                            <ProfilePanel onClose={() => setShowProfileMenu(false)} />
                        </div>
                    )}
                </div>
            </header>

            {/* Main Content Area */}
            <main className="flex-1 px-4 lg:px-8 pb-32 lg:pb-12 overflow-auto relative w-full">
                <div className="w-full max-w-[1400px] mx-auto pt-6 lg:pt-8 min-h-screen">
                    {children}
                </div>
            </main>

            {/* Mobile Bottom Navigation (Preserved unchanged) */}
            {!isDesktop && (
                <div className="fixed bottom-0 left-0 right-0 bg-[#165A54] flex justify-around items-center px-2 py-2 rounded-t-[2.5rem] z-50 pb-8 shadow-[0_-4px_20px_rgba(0,0,0,0.1)]">
                    <button onClick={() => navigate("/")} className="flex flex-col items-center gap-1 p-2">
                        <div className={`p-2 rounded-xl mb-0.5 ${activeNav === 'inicio' ? 'bg-white/20' : ''}`}>
                            <HomeIcon className={`h-6 w-6 text-white ${activeNav !== 'inicio' ? 'opacity-60' : ''}`} strokeWidth={2.5} />
                        </div>
                        <span className={`text-[10px] text-white ${activeNav === 'inicio' ? 'font-bold' : 'font-semibold opacity-60'}`}>Inicio</span>
                    </button>
                    <button onClick={() => navigate("/reportes")} className="flex flex-col items-center gap-1 p-2">
                        <div className={`p-2 rounded-xl mb-0.5 ${activeNav === 'reportes' ? 'bg-white/20' : ''}`}>
                            <Blocks className={`h-6 w-6 text-white ${activeNav !== 'reportes' ? 'opacity-60' : ''}`} strokeWidth={activeNav === 'reportes' ? 2.5 : 2} />
                        </div>
                        <span className={`text-[10px] text-white ${activeNav === 'reportes' ? 'font-bold' : 'font-semibold opacity-60'}`}>Reportes</span>
                    </button>
                    <button onClick={() => navigate("/informes")} className="flex flex-col items-center gap-1 p-2">
                        <div className={`p-2 rounded-xl mb-0.5 ${activeNav === 'informes' ? 'bg-white/20' : ''}`}>
                            <NotebookPenIcon className={`h-6 w-6 text-white ${activeNav !== 'informes' ? 'opacity-60' : ''}`} strokeWidth={activeNav === 'informes' ? 2.5 : 2} />
                        </div>
                        <span className={`text-[10px] text-white ${activeNav === 'informes' ? 'font-bold' : 'font-semibold opacity-60'}`}>Informes</span>
                    </button>
                    <button onClick={() => navigate("/estadisticas")} className="flex flex-col items-center gap-1 p-2">
                        <div className={`p-2 rounded-xl mb-0.5 ${activeNav === 'estadisticas' ? 'bg-white/20' : ''}`}>
                            <GaugeCircle className={`h-6 w-6 text-white ${activeNav !== 'estadisticas' ? 'opacity-60' : ''}`} strokeWidth={activeNav === 'estadisticas' ? 2.5 : 2} />
                        </div>
                        <span className={`text-[10px] text-white ${activeNav === 'estadisticas' ? 'font-bold' : 'font-semibold opacity-60'}`}>Métricas</span>
                    </button>
                    <button onClick={() => navigate("/mensajes")} className="flex flex-col items-center gap-1 p-2">
                        <div className={`p-2 rounded-xl mb-0.5 ${activeNav === 'mensajes' ? 'bg-white/20' : ''}`}>
                            <MessageSquare className={`h-6 w-6 text-white ${activeNav !== 'mensajes' ? 'opacity-60' : ''}`} strokeWidth={activeNav === 'mensajes' ? 2.5 : 2} />
                        </div>
                        <span className={`text-[10px] text-white ${activeNav === 'mensajes' ? 'font-bold' : 'font-semibold opacity-60'}`}>Comunidad</span>
                    </button>
                    <button onClick={() => navigate("/configuracion")} className="flex flex-col items-center gap-1 p-2">
                        <div className={`p-2 rounded-xl mb-0.5 ${activeNav === 'configuracion' ? 'bg-white/20' : ''}`}>
                            <Settings className={`h-6 w-6 text-white ${activeNav !== 'configuracion' ? 'opacity-60' : ''}`} strokeWidth={activeNav === 'configuracion' ? 2.5 : 2} />
                        </div>
                        <span className={`text-[10px] text-white ${activeNav === 'configuracion' ? 'font-bold' : 'font-semibold opacity-60'}`}>Más</span>
                    </button>
                </div>
            )}
        </div>
    );
};