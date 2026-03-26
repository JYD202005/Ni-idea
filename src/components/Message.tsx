import React, { useState } from 'react';
import { Send, Users, Leaf } from 'lucide-react';

interface ChatMessage {
    id: string;
    user: string;
    text: string;
    timestamp: string;
    isOwn: boolean;
    avatar?: string;
}

const INITIAL_MESSAGES: ChatMessage[] = [
    {
        id: '1',
        user: 'María Gómez',
        text: '¡Hola a todos! ¿Alguien tiene ideas sobre cómo podemos mejorar la separación de residuos orgánicos en nuestro sector?',
        timestamp: '10:00 AM',
        isOwn: false,
        avatar: 'https://i.pravatar.cc/150?u=maria'
    },
    {
        id: '2',
        user: 'Carlos Ruiz',
        text: 'Podríamos organizar un taller este fin de semana para crear composteras caseras. Yo puedo aportar los materiales básicos.',
        timestamp: '10:15 AM',
        isOwn: false,
        avatar: 'https://i.pravatar.cc/150?u=carlos'
    },
    {
        id: '3',
        user: 'Ana Silva',
        text: '¡Me encanta la idea! También sugiero que hablemos con el municipio para conseguir más contenedores verdes para reciclaje.',
        timestamp: '10:30 AM',
        isOwn: false,
        avatar: 'https://i.pravatar.cc/150?u=ana'
    }
];

export const Message = () => {
    const [messages, setMessages] = useState<ChatMessage[]>(INITIAL_MESSAGES);
    const [inputText, setInputText] = useState('');

    const handleSendMessage = (e: React.FormEvent) => {
        e.preventDefault();
        if (!inputText.trim()) return;

        const newMessage: ChatMessage = {
            id: Date.now().toString(),
            user: 'Tú',
            text: inputText.trim(),
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            isOwn: true,
            avatar: 'https://i.pravatar.cc/150?img=68'
        };

        setMessages([...messages, newMessage]);
        setInputText('');
    };

    return (
        <div className="flex flex-col h-[calc(100vh-140px)] lg:h-[calc(100vh-120px)] bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
            {/* Chat Header */}
            <div className="p-4 bg-teal-800 text-white flex items-center justify-between shadow-md z-10">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-teal-700 flex items-center justify-center border-2 border-teal-600">
                        <Users size={20} color="white" />
                    </div>
                    <div>
                        <h2 className="font-bold text-lg leading-tight flex items-center gap-2">
                            Comunidad Verde <Leaf size={16} className="text-emerald-400" />
                        </h2>
                        <p className="text-teal-200 text-xs font-medium">128 miembros • Planes de Residuos</p>
                    </div>
                </div>
            </div>

            {/* Chat Messages */}
            <div className="flex-1 overflow-y-auto p-4 bg-slate-50 space-y-4">
                {messages.map((msg) => (
                    <div key={msg.id} className={`flex ${msg.isOwn ? 'justify-end' : 'justify-start'}`}>
                        <div className={`flex max-w-[80%] lg:max-w-[60%] gap-3 ${msg.isOwn ? 'flex-row-reverse' : 'flex-row'}`}>
                            {/* Avatar */}
                            <img 
                                src={msg.avatar} 
                                alt={msg.user} 
                                className="w-8 h-8 rounded-full shadow-sm object-cover"
                            />
                            
                            {/* Message Bubble */}
                            <div className={`flex flex-col ${msg.isOwn ? 'items-end' : 'items-start'}`}>
                                {!msg.isOwn && (
                                    <span className="text-xs text-slate-500 font-semibold mb-1 ml-1">
                                        {msg.user}
                                    </span>
                                )}
                                <div 
                                    className={`px-4 py-2.5 rounded-2xl shadow-sm ${
                                        msg.isOwn 
                                            ? 'bg-teal-600 text-white rounded-tr-none' 
                                            : 'bg-white border border-slate-200 text-slate-800 rounded-tl-none'
                                    }`}
                                >
                                    <p className="text-sm leading-relaxed">{msg.text}</p>
                                </div>
                                <span className="text-[10px] text-slate-400 mt-1 font-medium">
                                    {msg.timestamp}
                                </span>
                            </div>
                        </div>
                    </div>
                ))}
            </div>

            {/* Chat Input */}
            <div className="p-4 bg-white border-t border-slate-200">
                <form 
                    onSubmit={handleSendMessage}
                    className="flex items-center gap-3"
                >
                    <input
                        type="text"
                        value={inputText}
                        onChange={(e) => setInputText(e.target.value)}
                        placeholder="Escribe tu idea o propuesta aquí..."
                        className="flex-1 bg-slate-100 border border-slate-200 text-sm rounded-full px-5 py-3 outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent transition-all"
                    />
                    <button 
                        type="submit"
                        disabled={!inputText.trim()}
                        className="w-12 h-12 rounded-full bg-teal-600 flex items-center justify-center text-white shadow-md hover:bg-teal-700 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                    >
                        <Send size={18} className="mr-0.5" />
                    </button>
                </form>
            </div>
        </div>
    );
};
