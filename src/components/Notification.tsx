import { X, CheckCircle2, AlertTriangle, Info, Trash2 } from 'lucide-react';
import { useEffect, useRef } from 'react';

interface Notification {
    id: number;
    type: 'success' | 'warning' | 'info';
    title: string;
    description: string;
    time: string;
    read: boolean;
}

const SAMPLE_NOTIFICATIONS: Notification[] = [
    {
        id: 1,
        type: 'success',
        title: 'Recolección completada',
        description: 'La ruta de recolección #RU-204 finalizó con éxito.',
        time: 'Hace 5 min',
        read: false,
    },
    {
        id: 2,
        type: 'warning',
        title: 'Contenedor al 90%',
        description: 'El contenedor C-12 en Zona Norte requiere atención pronto.',
        time: 'Hace 23 min',
        read: false,
    },
    {
        id: 3,
        type: 'info',
        title: 'Nuevo reporte disponible',
        description: 'El informe mensual de marzo 2026 está listo para revisar.',
        time: 'Hace 1 h',
        read: true,
    },
    {
        id: 4,
        type: 'success',
        title: 'Reciclaje registrado',
        description: '150 kg de materiales reciclables fueron procesados hoy.',
        time: 'Hace 3 h',
        read: true,
    },
];

const iconMap = {
    success: <CheckCircle2 className="h-4 w-4 text-emerald-500" strokeWidth={2.5} />,
    warning: <AlertTriangle className="h-4 w-4 text-amber-500" strokeWidth={2.5} />,
    info: <Info className="h-4 w-4 text-teal-500" strokeWidth={2.5} />,
};

const bgMap = {
    success: 'bg-emerald-50 border-emerald-100',
    warning: 'bg-amber-50 border-amber-100',
    info: 'bg-teal-50 border-teal-100',
};

interface NotificationPanelProps {
    onClose: () => void;
}

export const NotificationPanel = ({ onClose }: NotificationPanelProps) => {
    const panelRef = useRef<HTMLDivElement>(null);

    // Close on click outside
    useEffect(() => {
        const handleClick = (e: MouseEvent) => {
            if (panelRef.current && !panelRef.current.contains(e.target as Node)) {
                onClose();
            }
        };
        document.addEventListener('mousedown', handleClick);
        return () => document.removeEventListener('mousedown', handleClick);
    }, [onClose]);

    const unreadCount = SAMPLE_NOTIFICATIONS.filter(n => !n.read).length;

    return (
        <div
            ref={panelRef}
            className="absolute right-0 top-full mt-3 w-[360px] bg-white rounded-2xl shadow-xl border border-slate-100 overflow-hidden z-50 animate-fade-in"
            style={{ animation: 'slideDown 0.18s ease' }}
        >
            {/* Header */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
                <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-slate-800">Notificaciones</span>
                    {unreadCount > 0 && (
                        <span className="text-[10px] font-bold bg-emerald-500 text-white rounded-full px-1.5 py-0.5 leading-none">
                            {unreadCount}
                        </span>
                    )}
                </div>
                <div className="flex items-center gap-2">
                    <button className="text-xs text-teal-600 hover:text-teal-800 font-medium transition-colors">
                        Marcar todo como leído
                    </button>
                    <button
                        onClick={onClose}
                        className="text-slate-400 hover:text-slate-600 transition-colors ml-1"
                    >
                        <X className="h-4 w-4" />
                    </button>
                </div>
            </div>

            {/* Notification List */}
            <ul className="max-h-[360px] overflow-y-auto divide-y divide-slate-50">
                {SAMPLE_NOTIFICATIONS.map(notification => (
                    <li
                        key={notification.id}
                        className={`flex items-start gap-3 px-5 py-4 hover:bg-slate-50 transition-colors group ${!notification.read ? 'bg-slate-50/60' : 'bg-white'}`}
                    >
                        {/* Type Icon */}
                        <div className={`mt-0.5 flex-shrink-0 p-1.5 rounded-full border ${bgMap[notification.type]}`}>
                            {iconMap[notification.type]}
                        </div>

                        {/* Content */}
                        <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2">
                                <p className={`text-xs font-semibold truncate ${!notification.read ? 'text-slate-800' : 'text-slate-500'}`}>
                                    {notification.title}
                                </p>
                                {!notification.read && (
                                    <span className="flex-shrink-0 h-1.5 w-1.5 bg-emerald-500 rounded-full" />
                                )}
                            </div>
                            <p className="text-[11px] text-slate-400 mt-0.5 leading-snug">
                                {notification.description}
                            </p>
                            <p className="text-[10px] text-slate-300 mt-1 font-medium">{notification.time}</p>
                        </div>

                        {/* Delete */}
                        <button className="text-slate-300 hover:text-red-400 transition-colors opacity-0 group-hover:opacity-100 mt-0.5">
                            <Trash2 className="h-3.5 w-3.5" />
                        </button>
                    </li>
                ))}
            </ul>

            {/* Footer */}
            <div className="px-5 py-3 border-t border-slate-100 bg-slate-50/50">
                <button className="w-full text-xs text-center text-teal-600 hover:text-teal-800 font-semibold transition-colors">
                    Ver todas las notificaciones →
                </button>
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
