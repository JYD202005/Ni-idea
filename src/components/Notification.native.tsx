import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Animated,
  Dimensions,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

const { width } = Dimensions.get('window');

export interface Notification {
  id: number;
  type: 'success' | 'warning' | 'info';
  title: string;
  description: string;
  time: string;
  read: boolean;
}

export const SAMPLE_NOTIFICATIONS: Notification[] = [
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
  success: { name: 'checkmark-circle' as const, color: '#10b981', bg: '#ecfdf5' },
  warning: { name: 'warning' as const, color: '#f59e0b', bg: '#fffbeb' },
  info: { name: 'information-circle' as const, color: '#14b8a6', bg: '#f0fdfa' },
};

interface NotificationPanelProps {
  notifications: Notification[];
  onClose: () => void;
  onMarkAllAsRead: () => void;
  onDelete: (id: number) => void;
}

export const NotificationPanel = ({ 
  notifications, 
  onClose, 
  onMarkAllAsRead, 
  onDelete 
}: NotificationPanelProps) => {
  const fadeAnim = React.useRef(new Animated.Value(0)).current;
  const slideAnim = React.useRef(new Animated.Value(-10)).current;

  React.useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 200,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 250,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <Animated.View
      style={[
        styles.container,
        {
          opacity: fadeAnim,
          transform: [{ translateY: slideAnim }],
        },
      ]}
    >
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerTitle}>
          <Text style={styles.titleText}>Notificaciones</Text>
          {unreadCount > 0 && (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{unreadCount}</Text>
            </View>
          )}
        </View>
        <View style={styles.headerActions}>
          <TouchableOpacity onPress={onMarkAllAsRead}>
            <Text style={styles.actionText}>Marcar todo</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
            <Ionicons name="close" size={20} color="#94a3b8" />
          </TouchableOpacity>
        </View>
      </View>

      {/* List */}
      <ScrollView style={styles.list} showsVerticalScrollIndicator={false}>
        {notifications.map((notification) => {
          const icon = iconMap[notification.type];
          return (
            <View
              key={notification.id}
              style={[
                styles.item,
                !notification.read && styles.unreadItem,
              ]}
            >
              <View style={[styles.iconContainer, { backgroundColor: icon.bg }]}>
                <Ionicons name={icon.name} size={18} color={icon.color} />
              </View>
              <View style={styles.content}>
                <View style={styles.itemHeader}>
                  <Text
                    style={[
                      styles.itemTitle,
                      !notification.read && styles.unreadTitle,
                    ]}
                  >
                    {notification.title}
                  </Text>
                  {!notification.read && <View style={styles.dot} />}
                </View>
                <Text style={styles.itemDescription} numberOfLines={2}>
                  {notification.description}
                </Text>
                <Text style={styles.itemTime}>{notification.time}</Text>
              </View>
              <TouchableOpacity
                onPress={() => onDelete(notification.id)}
                style={styles.deleteBtn}
              >
                <Ionicons name="trash-outline" size={16} color="#cbd5e1" />
              </TouchableOpacity>
            </View>
          );
        })}
      </ScrollView>

      {/* Footer */}
      <TouchableOpacity style={styles.footer}>
        <Text style={styles.footerText}>Ver todas las notificaciones →</Text>
      </TouchableOpacity>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 100 : 80,
    right: 20,
    width: width - 40,
    maxHeight: 450,
    backgroundColor: '#fff',
    borderRadius: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.1,
    shadowRadius: 20,
    elevation: 10,
    zIndex: 100,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#f1f5f9',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  headerTitle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  titleText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1e293b',
  },
  badge: {
    backgroundColor: '#10b981',
    borderRadius: 10,
    paddingHorizontal: 6,
    paddingVertical: 2,
    justifyContent: 'center',
    alignItems: 'center',
  },
  badgeText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '800',
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  actionText: {
    fontSize: 12,
    color: '#0d9488',
    fontWeight: '600',
  },
  closeBtn: {
    padding: 4,
  },
  list: {
    maxHeight: 320,
  },
  item: {
    flexDirection: 'row',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f8fafc',
    alignItems: 'flex-start',
  },
  unreadItem: {
    backgroundColor: '#f8fafc',
  },
  iconContainer: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  content: {
    flex: 1,
  },
  itemHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 2,
  },
  itemTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: '#64748b',
    flexShrink: 1,
  },
  unreadTitle: {
    color: '#1e293b',
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#10b981',
  },
  itemDescription: {
    fontSize: 11,
    color: '#94a3b8',
    lineHeight: 16,
  },
  itemTime: {
    fontSize: 10,
    color: '#cbd5e1',
    marginTop: 4,
    fontWeight: '500',
  },
  deleteBtn: {
    padding: 4,
    marginLeft: 8,
  },
  footer: {
    padding: 12,
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
    alignItems: 'center',
    backgroundColor: '#f8fafc',
  },
  footerText: {
    fontSize: 12,
    color: '#0d9488',
    fontWeight: '700',
  },
});
