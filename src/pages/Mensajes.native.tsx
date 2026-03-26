import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { MainLayout } from '../components/MainLayout';
import { Message } from '../components/Message';

export const Mensajes = () => {
    return (
        <MainLayout scrollEnabled={false}>
            <View style={styles.header}>
                <Text style={styles.labelMuted}>COMUNICACIÓN</Text>
                <Text style={styles.title}>Comunidad</Text>
            </View>
            <View style={styles.chatContainer}>
                <Message />
            </View>
        </MainLayout>
    );
};

const styles = StyleSheet.create({
    header: {
        marginTop: 20,
        marginBottom: 16,
    },
    labelMuted: {
        fontSize: 9,
        fontWeight: '900',
        color: '#0d9488',
        letterSpacing: 1.5,
        marginBottom: 4,
    },
    title: {
        fontSize: 32,
        fontWeight: '900',
        color: '#0f172a',
        letterSpacing: -1,
    },
    chatContainer: {
        minHeight: 500,
        height: '100%',
        flex: 1,
    }
});
