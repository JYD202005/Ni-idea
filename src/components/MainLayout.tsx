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
            {/* ══════ Single-Row AppBar — Gradient ══════ */}
            <header 
                style={{ 
                    background: 'linear-gradient(135deg, #1a5c52 0%, #17504a 25%, #134a43 50%, #0f3f38 75%, #0b352f 100%)',
                    height: isDesktop ? 72 : 56,
                    paddingLeft: isDesktop ? 40 : 16,
                    paddingRight: isDesktop ? 40 : 16,
                    position: 'sticky',
                    top: 0,
                    zIndex: 50,
                    display: 'flex',
                    alignItems: 'center',
                    gap: isDesktop ? 24 : 12,
                    boxShadow: '0 4px 24px rgba(0,0,0,0.2), 0 1px 0 rgba(255,255,255,0.05) inset',
                }}
            >
                {/* Logo */}
                <div 
                    style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer', flexShrink: 0 }}
                    onClick={() => navigate("/")}
                >
                    <div style={{ backgroundColor: 'rgba(255,255,255,0.12)', padding: 6, borderRadius: 12, border: '1px solid rgba(255,255,255,0.08)' }}>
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

                {/* Navigation Links with Icons */}
                {isDesktop && (
                    <nav style={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                        {navItems.map((item) => {
                            const isActive = activeNav === item.id;
                            return (
                                <button
                                    key={item.id}
                                    onClick={() => navigate(item.path)}
                                    style={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: 7,
                                        padding: '8px 18px',
                                        fontSize: 13,
                                        fontWeight: isActive ? 700 : 600,
                                        color: isActive ? '#ffffff' : 'rgba(255,255,255,0.55)',
                                        backgroundColor: isActive ? 'rgba(255,255,255,0.13)' : 'transparent',
                                        borderRadius: 12,
                                        border: 'none',
                                        cursor: 'pointer',
                                        transition: 'all 0.25s ease',
                                        letterSpacing: 0.3,
                                    }}
                                    onMouseEnter={(e) => {
                                        if (!isActive) {
                                            const btn = e.currentTarget as HTMLElement;
                                            btn.style.color = '#ffffff';
                                            btn.style.backgroundColor = 'rgba(255,255,255,0.08)';
                                        }
                                    }}
                                    onMouseLeave={(e) => {
                                        if (!isActive) {
                                            const btn = e.currentTarget as HTMLElement;
                                            btn.style.color = 'rgba(255,255,255,0.55)';
                                            btn.style.backgroundColor = 'transparent';
                                        }
                                    }}
                                >
                                    <span style={{ display: 'flex', alignItems: 'center', opacity: isActive ? 1 : 0.7 }}>
                                        {item.icon}
                                    </span>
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

            {/* Mobile Bottom Navigation — Floating Gradient Pill */}
            {!isDesktop && (
                <div
                    style={{
                        position: 'fixed',
                        bottom: 12,
                        left: 12,
                        right: 12,
                        background: 'linear-gradient(135deg, #1a5c52 0%, #17504a 25%, #134a43 50%, #0f3f38 75%, #0b352f 100%)',
                        borderRadius: 28,
                        display: 'flex',
                        justifyContent: 'space-around',
                        alignItems: 'center',
                        padding: '10px 6px 14px 6px',
                        zIndex: 50,
                        boxShadow: '0 8px 32px rgba(0,0,0,0.35), 0 2px 8px rgba(0,0,0,0.2), inset 0 1px 0 rgba(255,255,255,0.08)',
                        backdropFilter: 'blur(20px)',
                    }}
                >
                    {[
                        { path: "/", id: "inicio", label: "Inicio", Icon: HomeIcon },
                        { path: "/reportes", id: "reportes", label: "Reportes", Icon: Blocks },
                        { path: "/informes", id: "informes", label: "Informes", Icon: NotebookPenIcon },
                        { path: "/estadisticas", id: "estadisticas", label: "Métricas", Icon: GaugeCircle },
                        { path: "/mensajes", id: "mensajes", label: "Comunidad", Icon: MessageSquare },
                        { path: "/configuracion", id: "configuracion", label: "Más", Icon: Settings },
                    ].map((item) => {
                        const isActive = activeNav === item.id;
                        return (
                            <button
                                key={item.id}
                                onClick={() => navigate(item.path)}
                                style={{
                                    display: 'flex',
                                    flexDirection: 'column',
                                    alignItems: 'center',
                                    gap: 4,
                                    padding: '6px 10px',
                                    borderRadius: 16,
                                    backgroundColor: isActive ? 'rgba(255,255,255,0.15)' : 'transparent',
                                    border: 'none',
                                    cursor: 'pointer',
                                    transition: 'all 0.25s ease',
                                    position: 'relative',
                                }}
                            >
                                <item.Icon
                                    size={22}
                                    color="#ffffff"
                                    strokeWidth={isActive ? 2.5 : 1.8}
                                    style={{
                                        opacity: isActive ? 1 : 0.55,
                                        transition: 'all 0.25s ease',
                                    }}
                                />
                                <span
                                    style={{
                                        fontSize: 10,
                                        fontWeight: isActive ? 700 : 500,
                                        color: '#ffffff',
                                        opacity: isActive ? 1 : 0.55,
                                        letterSpacing: 0.2,
                                        transition: 'all 0.25s ease',
                                    }}
                                >
                                    {item.label}
                                </span>
                                {/* Active indicator dot */}
                                {isActive && (
                                    <div
                                        style={{
                                            position: 'absolute',
                                            bottom: 0,
                                            width: 4,
                                            height: 4,
                                            borderRadius: '50%',
                                            backgroundColor: '#34d399',
                                            boxShadow: '0 0 6px rgba(52,211,153,0.6)',
                                        }}
                                    />
                                )}
                            </button>
                        );
                    })}
                </div>
            )}
        </div>
    );
};