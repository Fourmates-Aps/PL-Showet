import { useProfile, useUserProfileId } from '@/api/profile';
import { useSignOut } from '@/auth/signOut';
import { Avatar } from '@/components/Avatar';
import { Slot, usePathname, useRouter } from 'expo-router';
import {
  IconCalendar,
  IconChevronDown,
  IconCreditCard,
  IconHelpCircle,
  IconLogout,
  IconMicrophone,
  IconPlane,
  IconSettings,
  IconShoppingBag,
  IconUser,
} from '@tabler/icons-react-native';
import { ComponentType } from 'react';
import { Image, Pressable, Text, View, useWindowDimensions } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';

const DARK = '#0E0A16';
const PANEL = '#1C1625';
const GOLD = '#F2C94C';
const GRAY = '#9CA3AF';
const BORDER = 'rgba(255,255,255,0.08)';

interface NavItem {
  label: string;
  path: string;
  Icon: ComponentType<{ size?: number; color?: string }>;
  external?: boolean;
}

const PRIMARY_NAV: NavItem[] = [
  { label: 'Profil', path: '/', Icon: IconUser },
  { label: 'Podcasts', path: '/podcasts', Icon: IconMicrophone },
  { label: 'Fixtures', path: '/fixtures', Icon: IconCalendar },
  { label: 'Rejser', path: '/rejser', Icon: IconPlane },
  { label: 'Shop', path: 'https://beatdown.dk/collections/pl-showet', Icon: IconShoppingBag, external: true },
];

const SECONDARY_NAV: NavItem[] = [
  { label: 'Indstillinger', path: '/settings', Icon: IconSettings },
  { label: 'Abonnement', path: '/settings/subscription', Icon: IconCreditCard },
  { label: 'Support', path: '/settings/contact', Icon: IconHelpCircle },
];

// Mobile keeps the existing four-tab bottom bar — only the palette is updated
// to match the new dashboard; the richer sidebar nav is a desktop pattern.
const MOBILE_NAV: NavItem[] = [
  { label: 'Hjem', path: '/', Icon: IconUser },
  { label: 'Fixtures', path: '/fixtures', Icon: IconCalendar },
  { label: 'Rejser', path: '/rejser', Icon: IconPlane },
  { label: 'Konto', path: '/account', Icon: IconSettings },
];

export default function TabLayoutWeb() {
  const { width } = useWindowDimensions();
  const isDesktop = width >= 900;
  const pathname = usePathname();
  const router = useRouter();
  const userId = useUserProfileId();
  const { data: profile } = useProfile(userId);
  const { signOut } = useSignOut();

  const isActive = (path: string) => pathname === path || (path !== '/' && pathname.startsWith(path));

  const go = (item: NavItem) => {
    if (item.external) {
      if (typeof window !== 'undefined') window.open(item.path, '_blank', 'noopener,noreferrer');
      return;
    }
    router.push(item.path as any);
  };

  if (!isDesktop) {
    return (
      <View style={styles.mobileContainer}>
        <View style={styles.mobileContent}>
          <Slot />
        </View>
        <View style={styles.bottomNav}>
          {MOBILE_NAV.map((item) => {
            const active = isActive(item.path);
            return (
              <Pressable key={item.path} style={styles.bottomNavItem} onPress={() => go(item)}>
                <item.Icon size={20} color={active ? GOLD : GRAY} />
                <Text style={[styles.bottomNavLabel, active && styles.bottomNavLabelActive]}>{item.label}</Text>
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
        <View style={styles.sidebarScroll}>
          <Pressable style={styles.brand} onPress={() => router.push('/' as any)}>
            <Image source={{ uri: '/images/pllogo.png' }} style={styles.brandCrest} resizeMode="contain" />
            <View>
              <Text style={styles.brandLine}>PL</Text>
              <Text style={styles.brandLine}>SHOWET</Text>
            </View>
          </Pressable>

          <View style={styles.nav}>
            {PRIMARY_NAV.map((item) => {
              const active = !item.external && isActive(item.path);
              return (
                <Pressable key={item.label} style={[styles.navItem, active && styles.navItemActive]} onPress={() => go(item)}>
                  {active && <View style={styles.navActiveBar} />}
                  <item.Icon size={18} color={active ? GOLD : GRAY} />
                  <Text style={[styles.navLabel, active && styles.navLabelActive]}>{item.label}</Text>
                </Pressable>
              );
            })}

            <View style={styles.divider} />

            {SECONDARY_NAV.map((item) => {
              const active = isActive(item.path);
              return (
                <Pressable key={item.label} style={[styles.navItem, active && styles.navItemActive]} onPress={() => go(item)}>
                  {active && <View style={styles.navActiveBar} />}
                  <item.Icon size={18} color={active ? GOLD : GRAY} />
                  <Text style={[styles.navLabel, active && styles.navLabelActive]}>{item.label}</Text>
                </Pressable>
              );
            })}

            <Pressable style={[styles.navItem, styles.logoutItem]} onPress={signOut}>
              <IconLogout size={18} color="#EF4444" />
              <Text style={styles.logoutLabel}>Log ud</Text>
            </Pressable>
          </View>
        </View>

        <Pressable style={styles.userRow} onPress={() => router.push('/settings/account' as any)}>
          <Avatar profile={profile ?? null} size="m" />
          <View style={styles.userTextWrap}>
            <Text style={styles.userName} numberOfLines={1}>
              {profile?.public_name ?? '—'}
            </Text>
            <Text style={styles.userTier}>{profile?.is_member ? 'Premium medlem' : 'Gratis medlem'}</Text>
          </View>
          <IconChevronDown size={14} color={GRAY} />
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
    backgroundColor: DARK,
  },
  sidebar: {
    width: 256,
    backgroundColor: DARK,
    borderRightWidth: 1,
    borderRightColor: BORDER,
    flexDirection: 'column',
    justifyContent: 'space-between',
    _web: { height: '100vh' as any, position: 'sticky' as any, top: 0 },
  },
  sidebarScroll: {
    padding: 24,
  },
  brand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 40,
    _web: { cursor: 'pointer' as any },
  },
  brandCrest: {
    width: 40,
    height: 40,
  },
  brandLine: {
    fontFamily: 'GoboldBold',
    fontSize: 15,
    lineHeight: 17,
    letterSpacing: 0.5,
    color: '#FAF9FB',
  },
  nav: {
    gap: 4,
  },
  navItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    position: 'relative',
    _web: { cursor: 'pointer' as any, transition: 'background-color 0.15s ease' as any },
  },
  navItemActive: {
    backgroundColor: PANEL,
  },
  navActiveBar: {
    position: 'absolute',
    left: 0,
    top: '50%' as any,
    transform: [{ translateY: -16 }],
    width: 3,
    height: 32,
    borderTopRightRadius: 4,
    borderBottomRightRadius: 4,
    backgroundColor: GOLD,
  },
  navLabel: {
    fontFamily: 'Lato',
    fontSize: 14,
    color: GRAY,
  },
  navLabelActive: {
    fontFamily: 'LatoBold',
    color: GOLD,
  },
  divider: {
    borderTopWidth: 1,
    borderTopColor: BORDER,
    marginVertical: 16,
  },
  logoutItem: {
    marginTop: 16,
  },
  logoutLabel: {
    fontFamily: 'Lato',
    fontSize: 14,
    color: '#EF4444',
  },
  userRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    margin: 16,
    padding: 16,
    borderRadius: 12,
    backgroundColor: PANEL,
    _web: { cursor: 'pointer' as any },
  },
  userTextWrap: {
    flex: 1,
  },
  userName: {
    fontFamily: 'LatoBold',
    fontSize: 13,
    color: '#FAF9FB',
  },
  userTier: {
    fontFamily: 'Lato',
    fontSize: 11,
    color: GRAY,
    marginTop: 2,
  },
  main: {
    flex: 1,
    backgroundColor: DARK,
    _web: { overflow: 'auto' as any },
  },

  // ── Mobile ──────────────────────────────────────────
  mobileContainer: {
    flex: 1,
    flexDirection: 'column',
    backgroundColor: DARK,
  },
  mobileContent: { flex: 1 },
  bottomNav: {
    flexDirection: 'row',
    backgroundColor: PANEL,
    borderTopWidth: 1,
    borderTopColor: BORDER,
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
    color: GRAY,
  },
  bottomNavLabelActive: {
    fontFamily: 'LatoBold',
    color: GOLD,
  },
});
