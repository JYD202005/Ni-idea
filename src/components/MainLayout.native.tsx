import { useLocalSearchParams, usePathname, useRouter } from 'expo-router';
import React from 'react';
import {
  Animated,
  Dimensions,
  Easing,
  Image,
  Platform,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import { Ionicons } from '@expo/vector-icons';
import { NotificationPanel, SAMPLE_NOTIFICATIONS, Notification } from './Notification.native';

type TabKey = 'inicio' | 'reportes' | 'informes' | 'metricas' | 'mas' | 'mensajes';

const tabs: { key: TabKey; label: string; icon: keyof typeof Ionicons.glyphMap; route: string }[] = [
  { key: 'inicio', label: 'Inicio', icon: 'home-outline', route: '/' },
  { key: 'reportes', label: 'Reportes', icon: 'clipboard-outline', route: '/reportes' },
  { key: 'informes', label: 'Informes', icon: 'document-text-outline', route: '/informes' },
  { key: 'metricas', label: 'Métricas', icon: 'stats-chart-outline', route: '/estadisticas' },
  { key: 'mensajes', label: 'Comunidad', icon: 'chatbubbles-outline', route: '/mensajes' },
  { key: 'mas', label: 'Más', icon: 'grid-outline', route: '/configuracion' },
];

const routeToTab: Record<string, TabKey> = {
  '/': 'inicio',
  '/reportes': 'reportes',
  '/informes': 'informes',
  '/estadisticas': 'metricas',
  '/mensajes': 'mensajes',
  '/configuracion': 'mas',
};

const { width } = Dimensions.get('window');

export const MainLayout = ({ children, scrollEnabled = true }: { children: React.ReactNode, scrollEnabled?: boolean }) => {
  const router = useRouter();
  const pathname = usePathname();
  const { dir } = useLocalSearchParams<{ dir?: 'left' | 'right' }>();

  const activeTab = routeToTab[pathname] || 'inicio'; // Determine active tab based on pathname
  const currentIndex = tabs.findIndex(t => t.key === activeTab);

  const [showNotifications, setShowNotifications] = React.useState(false);
  const [notifications, setNotifications] = React.useState<Notification[]>(SAMPLE_NOTIFICATIONS);

  const unreadCount = notifications.filter((n: Notification) => !n.read).length;

  const markAllAsRead = () => {
    setNotifications(notifications.map((n: Notification) => ({ ...n, read: true })));
  };

  const deleteNotification = (id: number) => {
    setNotifications(notifications.filter((n: Notification) => n.id !== id));
  };

  // Animation values
  const slideAnim = React.useRef(new Animated.Value(dir === 'right' ? -width : (dir === 'left' ? width : 0))).current;
  const indicatorAnim = React.useRef(new Animated.Value(currentIndex)).current;
  const scaleAnims = React.useRef(tabs.map(() => new Animated.Value(1))).current;

  React.useEffect(() => {
    // Page transition
    Animated.timing(slideAnim, {
      toValue: 0,
      duration: 350,
      easing: Easing.out(Easing.back(1.5)),
      useNativeDriver: true,
    }).start();

    // Indicator transition
    Animated.spring(indicatorAnim, {
      toValue: currentIndex,
      friction: 8,
      tension: 50,
      useNativeDriver: true,
    }).start();
  }, [currentIndex, dir]);

  const onPressIn = (index: number) => {
    Animated.spring(scaleAnims[index], {
      toValue: 0.9,
      useNativeDriver: true,
    }).start();
  };

  const onPressOut = (index: number) => {
    Animated.spring(scaleAnims[index], {
      toValue: 1,
      friction: 4,
      tension: 40,
      useNativeDriver: true,
    }).start();
  };

  // Swipe detection logic
  const [touchStartX, setTouchStartX] = React.useState(0);

  const handleTouchStart = (e: any) => {
    setTouchStartX(e.nativeEvent.pageX);
  };

  const handleTouchEnd = (e: any) => {
    const touchEndX = e.nativeEvent.pageX;
    const distanceX = touchEndX - touchStartX;
    const swipeThreshold = 80;

    if (Math.abs(distanceX) > swipeThreshold) {
      const currentIndex = tabs.findIndex(t => t.key === activeTab);
      if (distanceX > swipeThreshold) {
        // Swiped right
        if (currentIndex > 0) {
          router.replace({ pathname: tabs[currentIndex - 1].route as any, params: { dir: 'right' } });
        }
      } else if (distanceX < -swipeThreshold) {
        // Swiped left
        if (currentIndex < tabs.length - 1) {
          router.replace({ pathname: tabs[currentIndex + 1].route as any, params: { dir: 'left' } });
        }
      }
    }
  };

  return (
    <Animated.View style={[styles.wrapper, { transform: [{ translateX: slideAnim }] }]}>
      <SafeAreaView
        style={styles.container}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        <StatusBar barStyle="dark-content" backgroundColor="#f8fafc" />

        {/* Top Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.logo}>GEMAR</Text>
          </View>
          <View style={styles.headerRight}>
            <TouchableOpacity 
              style={styles.iconBtn} 
              activeOpacity={0.6}
              onPress={() => setShowNotifications(!showNotifications)}
            >
              <Ionicons name="notifications-outline" size={24} color="#134e4a" />
              {unreadCount > 0 && (
                <View style={styles.badge}>
                  <Text style={styles.badgeTextSmall}>{unreadCount}</Text>
                </View>
              )}
            </TouchableOpacity>
            <TouchableOpacity activeOpacity={0.8}>
              <View style={styles.avatarWrap}>
                <Image
                  source={{ uri: 'https://i.pravatar.cc/150?img=68' }}
                  style={styles.avatar}
                />
              </View>
            </TouchableOpacity>
          </View>
        </View>

        {showNotifications && (
          <NotificationPanel 
            notifications={notifications}
            onClose={() => setShowNotifications(false)} 
            onMarkAllAsRead={markAllAsRead}
            onDelete={deleteNotification}
          />
        )}

        {/* Main Scrollable Content */}
        {scrollEnabled ? (
          <ScrollView
            style={styles.scrollView}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
          >
            {children}
          </ScrollView>
        ) : (
          <View style={[styles.scrollView, styles.scrollContent]}>
            {children}
          </View>
        )}

        {/* Bottom Navigation */}
        <View style={styles.bottomNav}>
          {/* Sliding Indicator Background */}
          <Animated.View
            style={[
              styles.indicator,
              {
                transform: [{
                  translateX: indicatorAnim.interpolate({
                    inputRange: [0, 5],
                    outputRange: [0, (width - 64) * (5/6)] // (width-40 (margins) - 24 (paddingHorizontal)) * 5/6
                  })
                }]
              }
            ]}
          />

          {tabs.map((tab, index) => {
            const isActive = activeTab === tab.key;
            return (
              <TouchableOpacity
                key={tab.key}
                style={styles.tabBtn}
                onPressIn={() => onPressIn(index)}
                onPressOut={() => onPressOut(index)}
                onPress={() => {
                  if (!isActive) {
                    const moveDir = index > currentIndex ? 'left' : 'right';
                    router.replace({ pathname: tab.route as any, params: { dir: moveDir } });
                  }
                }}
                activeOpacity={1}
              >
                <Animated.View style={[
                  styles.tabContent,
                  { transform: [{ scale: scaleAnims[index] }] }
                ]}>
                  <Ionicons
                    name={isActive ? tab.icon.replace('-outline', '') as any : tab.icon}
                    size={24}
                    color={isActive ? '#fff' : 'rgba(255,255,255,0.5)'}
                  />
                  <Text style={[styles.tabLabel, isActive && styles.tabLabelActive]}>
                    {tab.label}
                  </Text>
                </Animated.View>
              </TouchableOpacity>
            );
          })}
        </View>
      </SafeAreaView>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    paddingTop: Platform.OS === 'android' ? (StatusBar.currentHeight || 0) + 12 : 12,
    paddingBottom: 16,
    backgroundColor: '#f8fafc',
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  logoPrefix: {
    fontSize: 10,
    fontWeight: '700',
    color: '#94a3b8',
    letterSpacing: 2,
    marginBottom: -4,
  },
  logo: {
    fontSize: 24,
    fontWeight: '900',
    color: '#134e4a',
    letterSpacing: -1,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#f1f5f9',
  },
  badge: {
    position: 'absolute',
    top: 6,
    right: 6,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#ef4444',
    borderWidth: 1.5,
    borderColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 2,
  },
  badgeTextSmall: {
    color: '#fff',
    fontSize: 8,
    fontWeight: '900',
    marginTop: -1,
  },
  avatarWrap: {
    padding: 2,
    borderRadius: 22,
    borderWidth: 2,
    borderColor: '#165A54',
  },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 130,
    paddingTop: 16,
  },
  bottomNav: {
    position: 'absolute',
    bottom: 24,
    left: 20,
    right: 20,
    flexDirection: 'row',
    height: 72,
    backgroundColor: '#165A54',
    borderRadius: 36,
    alignItems: 'center',
    paddingHorizontal: 12,
    shadowColor: '#165A54',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 8,
  },
  indicator: {
    position: 'absolute',
    width: (width - 64) / 6,
    height: 56,
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderRadius: 28,
    left: 12,
    top: 8,
  },
  tabBtn: {
    flex: 1,
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabContent: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  tabLabel: {
    fontSize: 10,
    fontWeight: '600',
    color: 'rgba(255,255,255,0.5)',
  },
  tabLabelActive: {
    color: '#fff',
    fontWeight: '800',
  },
});
