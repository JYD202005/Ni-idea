import { useEffect, useRef, type ReactNode } from 'react';
import { User, HelpCircle, LogOut, X } from 'lucide-react';

interface ProfileOption {
    id: number;
    title: string;
    description: string;
    icon: ReactNode;
    action: () => void;
}

interface ProfilePanelProps {
    onClose: () => void;
}

export const ProfilePanel = ({ onClose }: ProfilePanelProps) => {
    const panelRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const handleClick = (e: MouseEvent) => {
            if (panelRef.current && !panelRef.current.contains(e.target as Node)) {
                onClose();
            }
        };

        document.addEventListener('mousedown', handleClick);
        return () => document.removeEventListener('mousedown', handleClick);
    }, [onClose]);

    const profileOptions: ProfileOption[] = [
        {
            id: 1,
            title: 'Mi perfil',
            description: 'Ver y editar información personal',
            icon: <User className="h-4 w-4 text-slate-500" strokeWidth={2.2} />,
            action: () => {
                console.log('Ir a Mi perfil');
                onClose();
            },
        },
        {
            id: 4,
            title: 'Cerrar sesión',
            description: 'Finalizar sesión de usuario',
            icon: <LogOut className="h-4 w-4 text-red-500" strokeWidth={2.2} />,
            action: () => {
                console.log('Cerrar sesión');
                onClose();
            },
        },
    ];

    return (
        <div
            ref={panelRef}
            className="absolute right-0 top-full mt-3 w-[300px] bg-white rounded-2xl shadow-xl border border-slate-100 overflow-hidden z-50 animate-fade-in"
            style={{ animation: 'slideDown 0.18s ease' }}
            role="menu"
            aria-label="Menú de perfil"
        >
            <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100">
                <div>
                    <p className="text-sm font-semibold text-slate-800">Perfil</p>
                    <p className="text-xs text-slate-400">Accesos rápidos de cuenta</p>
                </div>
                <button
                    onClick={onClose}
                    className="text-slate-400 hover:text-slate-600 transition-colors"
                    aria-label="Cerrar menú de perfil"
                >
                    <X className="h-4 w-4" />
                </button>
            </div>

            <div className="max-h-[280px] overflow-y-auto divide-y divide-slate-100">
                {profileOptions.map(option => (
                    <button
                        key={option.id}
                        onClick={option.action}
                        className="w-full text-left px-4 py-3 hover:bg-slate-50 transition-colors flex items-start gap-3"
                        role="menuitem"
                    >
                        <div className="mt-0.5 flex-shrink-0">{option.icon}</div>
                        <div className="min-w-0">
                            <p className="text-sm font-semibold text-slate-700 truncate">{option.title}</p>
                            <p className="text-xs text-slate-400 truncate mt-0.5">{option.description}</p>
                        </div>
                    </button>
                ))}
            </div>

            <style>{`
                @keyframes slideDown {
                    from { opacity: 0; transform: translateY(-8px); }
                    to   { opacity: 1; transform: translateY(0); }
                }
            `}</style>
        </div>
    );
};
