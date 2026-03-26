import React from 'react';
import { MainLayout } from '../components/MainLayout';
import { Message } from '../components/Message';

export const Mensajes = () => {
    return (
        <MainLayout scrollEnabled={false}>
            <div className="flex flex-col gap-3 pt-6 lg:pt-10 mb-8">
                <h1 className="text-[2.6rem] font-black text-slate-900 tracking-tight leading-tight">
                    Comunidad <span className="text-teal-700 italic font-serif">Verde</span>
                </h1>
                <p className="text-slate-500 text-sm mt-2 max-w-md leading-relaxed">
                    Comunícate con otros usuarios para organizar planes de tratamiento y reciclaje de residuos orgánicos.
                </p>
            </div>
            <Message />
        </MainLayout>
    );
};
