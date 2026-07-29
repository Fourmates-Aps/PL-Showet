import { useProfile, useUserProfileId } from '@/api/profile';
import { Avatar } from '@/components/Avatar';
import { Icon } from '@/components/icon/Icon';
import { IconOutline } from '@/components/icon/list';
import { Text } from '@/components/text/Text';
import { Slot, usePathname, useRouter } from 'expo-router';
import { Image, Pressable, View, useWindowDimensions } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';

const NAV_ITEMS: { label: string; path: string; icon: IconOutline }[] = [
  { label: 'Hjem', path: '/', icon: 'Home' },
  { label: 'Fixtures', path: '/fixtures', icon: 'Trophy' },
  { label: 'Rejser', path: '/rejser', icon: 'Plane' },
  { label: 'Konto', path: '/account', icon: 'User' },
];

export default function TabLayoutWeb() {
  const { width } = useWindowDimensions();
  const isDesktop = width >= 900;
  const pathname = usePathname();
  const router = useRouter();
  const userId = useUserProfileId();
  const { data: profile } = useProfile(userId);

  if (!isDesktop) {
    return (
      <View style={styles.mobileContainer}>
        <View style={styles.mobileContent}>
          <Slot />
        </View>
        <View style={styles.bottomNav}>
          {NAV_ITEMS.map((item) => {
            const isActive =
              pathname === item.path ||
              (item.path !== '/' && pathname.startsWith(item.path));
            return (
              <Pressable
                key={item.path}
                style={styles.bottomNavItem}
                onPress={() => router.push(item.path as any)}
              >
                <Icon
                  name={item.icon}
                  variant="outline"
                  color={isActive ? 'primary' : 'secondary'}
                  size="s"
                />
                <Text
                  style={[
                    styles.bottomNavLabel,
                    isActive && styles.bottomNavLabelActive,
                  ]}
                >
                  {item.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Sidebar */}
      <View style={styles.sidebar}>
        <Pressable style={styles.logoWrap} onPress={() => router.push('/' as any)}>
          <Image
            source={{ uri: '/images/plshowetTopLogo.png' }}
            style={styles.logo}
            resizeMode="contain"
          />
        </Pressable>

        <View style={styles.nav}>
          {NAV_ITEMS.map((item) => {
            const isActive =
              pathname === item.path ||
              (item.path !== '/' && pathname.startsWith(item.path));
            return (
              <Pressable
                key={item.path}
                style={[styles.navItem, isActive && styles.navItemActive]}
                onPress={() => router.push(item.path as any)}
              >
                <Icon
                  name={item.icon}
                  variant="outline"
                  color={isActive ? 'primary' : 'secondary'}
                  size="s"
                />
                <Text
                  style={[
                    styles.navLabel,
                    isActive && styles.navLabelActive,
                  ]}
                >
                  {item.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.spacer} />

        <Pressable
          style={styles.userRow}
          onPress={() => router.push('/account' as any)}
        >
          <Avatar profile={profile ?? null} size="m" />
          <Text style={styles.userName} numberOfLines={1}>
            {profile?.public_name ?? '—'}
          </Text>
        </Pressable>
      </View>

      {/* Main content */}
      <View style={styles.main}>
        <Slot />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  // ── Desktop ─────────────────────────────────────────
  container: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: '#0D0013',
  },
  sidebar: {
    width: 220,
    backgroundColor: '#130019',
    borderRightWidth: 1,
    borderRightColor: 'rgba(255,255,255,0.07)',
    flexDirection: 'column',
    paddingTop: 28,
    paddingBottom: 24,
  },
  logoWrap: {
    paddingHorizontal: 20,
    marginBottom: 36,
  },
  logo: {
    width: 120,
    height: 32,
  },
  nav: {
    gap: 2,
    paddingHorizontal: 10,
  },
  navItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 11,
    paddingHorizontal: 12,
    borderRadius: 6,
    borderLeftWidth: 3,
    borderLeftColor: 'transparent',
    _web: { cursor: 'pointer' as any },
  },
  navItemActive: {
    backgroundColor: 'rgba(223,181,12,0.08)',
    borderLeftColor: '#DFB50C',
  },
  navLabel: {
    fontFamily: 'Lato',
    fontSize: 14,
    color: 'rgba(250,249,251,0.5)',
  },
  navLabelActive: {
    fontFamily: 'LatoBold',
    color: '#FAF9FB',
  },
  spacer: { flex: 1 },
  userRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 18,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.06)',
    _web: { cursor: 'pointer' as any },
  },
  userName: {
    fontFamily: 'Lato',
    fontSize: 13,
    color: 'rgba(250,249,251,0.6)',
    flex: 1,
  },
  main: {
    flex: 1,
    backgroundColor: '#0D0013',
    _web: { overflow: 'auto' as any },
  },

  // ── Mobile ──────────────────────────────────────────
  mobileContainer: {
    flex: 1,
    flexDirection: 'column',
    backgroundColor: '#0D0013',
  },
  mobileContent: { flex: 1 },
  bottomNav: {
    flexDirection: 'row',
    backgroundColor: '#130019',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.07)',
    paddingVertical: 8,
    paddingBottom: 20,
  },
  bottomNavItem: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
    paddingVertical: 4,
    _web: { cursor: 'pointer' as any },
  },
  bottomNavLabel: {
    fontFamily: 'Lato',
    fontSize: 10,
    color: 'rgba(250,249,251,0.4)',
  },
  bottomNavLabelActive: {
    fontFamily: 'LatoBold',
    color: '#DFB50C',
  },
});
