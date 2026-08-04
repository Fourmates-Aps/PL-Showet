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
  IconMenu2,
  IconMicrophone,
  IconPlane,
  IconSettings,
  IconShoppingBag,
  IconUser,
  IconX,
} from '@tabler/icons-react-native';
import { ComponentType, useEffect, useState } from 'react';
import { Image, Pressable, Text, View, useWindowDimensions } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';

const DARK = '#0E0A16';
const PANEL = '#1C1625';
const GOLD = '#F2C94C';
const GRAY = '#9CA3AF';
const CLOUD = '#FAF9FB';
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

const DESKTOP_BREAKPOINT = 900;

export default function TabLayoutWeb() {
  const { width } = useWindowDimensions();
  const isDesktop = width >= DESKTOP_BREAKPOINT;
  const pathname = usePathname();
  const router = useRouter();
  const userId = useUserProfileId();
  const { data: profile } = useProfile(userId);
  const { signOut } = useSignOut();
  const [drawerOpen, setDrawerOpen] = useState(false);

  // Route change or desktop breakpoint crossing closes the mobile drawer.
  useEffect(() => {
    setDrawerOpen(false);
  }, [pathname, isDesktop]);

  useEffect(() => {
    if (!drawerOpen || typeof document === 'undefined') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDrawerOpen(false);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [drawerOpen]);

  const isActive = (path: string) => pathname === path || (path !== '/' && pathname.startsWith(path));

  const go = (item: NavItem) => {
    if (item.external) {
      if (typeof window !== 'undefined') window.open(item.path, '_blank', 'noopener,noreferrer');
      return;
    }
    setDrawerOpen(false);
    router.push(item.path as any);
  };

  const sidebarOpen = isDesktop || drawerOpen;

  return (
    <View style={[styles.container, !isDesktop && styles.containerMobile]}>
      {!isDesktop && (
        <View style={styles.topbar}>
          <Pressable style={styles.hamburgerBtn} onPress={() => setDrawerOpen(true)} hitSlop={8}>
            <IconMenu2 size={22} color={CLOUD} />
          </Pressable>
          <Pressable style={styles.topbarBrand} onPress={() => router.push('/' as any)}>
            <Image source={{ uri: '/images/pllogo.png' }} style={styles.topbarCrest} resizeMode="contain" />
            <Text style={styles.topbarWordmark}>PL SHOWET</Text>
          </Pressable>
          <Avatar profile={profile ?? null} size="s" />
        </View>
      )}

      {!isDesktop && drawerOpen && <Pressable style={styles.backdrop} onPress={() => setDrawerOpen(false)} />}

      {/* Sidebar — persistent column on desktop, off-canvas drawer on mobile */}
      <View
        style={[
          styles.sidebar,
          !isDesktop && styles.sidebarMobile,
          !isDesktop && (sidebarOpen ? styles.sidebarMobileOpen : styles.sidebarMobileClosed),
        ]}
      >
        <View style={styles.sidebarScroll}>
          <View style={styles.sidebarTopRow}>
            <Pressable style={styles.brand} onPress={() => router.push('/' as any)}>
              <Image source={{ uri: '/images/pllogo.png' }} style={styles.brandCrest} resizeMode="contain" />
              <View>
                <Text style={styles.brandLine}>PL</Text>
                <Text style={styles.brandLine}>SHOWET</Text>
              </View>
            </Pressable>
            {!isDesktop && (
              <Pressable style={styles.closeBtn} onPress={() => setDrawerOpen(false)} hitSlop={8}>
                <IconX size={20} color={GRAY} />
              </Pressable>
            )}
          </View>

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

        <Pressable
          style={styles.userRow}
          onPress={() => {
            setDrawerOpen(false);
            router.push('/settings/account' as any);
          }}
        >
          <Avatar profile={profile ?? null} size="m" />
          <View style={styles.userTextWrap}>
            <Text style={styles.userName} numberOfLines={1}>
              {profile?.public_name ?? '—'}
            </Text>
            <Text style={styles.userTier}>{profile?.is_member ? 'Premium medlem' : 'Gratis bruger'}</Text>
          </View>
          <IconChevronDown size={14} color={GRAY} />
        </Pressable>
      </View>

      {/* Main content */}
      <View style={[styles.main, !isDesktop && styles.mainMobile]}>
        <Slot />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: DARK,
    _web: { minHeight: '100vh' as any },
  },
  containerMobile: {
    flexDirection: 'column',
  },

  // ── Sidebar (shared desktop column + mobile drawer) ────
  sidebar: {
    width: 256,
    backgroundColor: DARK,
    borderRightWidth: 1,
    borderRightColor: BORDER,
    flexDirection: 'column',
    justifyContent: 'space-between',
    _web: { height: '100vh' as any, position: 'sticky' as any, top: 0 },
  },
  sidebarMobile: {
    width: '82%' as any,
    maxWidth: 300,
    borderRightWidth: 1,
    _web: {
      position: 'fixed' as any,
      top: 0,
      left: 0,
      height: '100vh' as any,
      zIndex: 1100,
      transition: 'transform 0.28s cubic-bezier(0.4,0,0.2,1)' as any,
    },
  },
  sidebarMobileOpen: {
    transform: [{ translateX: 0 }],
  },
  sidebarMobileClosed: {
    transform: [{ translateX: -320 }],
  },
  sidebarScroll: {
    padding: 24,
  },
  sidebarTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 40,
  },
  brand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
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
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: PANEL,
    _web: { cursor: 'pointer' as any },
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

  // ── Backdrop (mobile drawer overlay) ───────────────────
  backdrop: {
    _web: {
      position: 'fixed' as any,
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: 'rgba(0,0,0,0.55)',
      zIndex: 1050,
      cursor: 'pointer' as any,
    },
  },

  // ── Main content ────────────────────────────────────
  main: {
    flex: 1,
    backgroundColor: DARK,
    _web: { overflow: 'auto' as any },
  },
  mainMobile: {
    width: '100%',
  },

  // ── Mobile top bar ──────────────────────────────────
  topbar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    height: 56,
    paddingHorizontal: 16,
    backgroundColor: DARK,
    borderBottomWidth: 1,
    borderBottomColor: BORDER,
    _web: { position: 'sticky' as any, top: 0, zIndex: 900 },
  },
  hamburgerBtn: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 8,
    _web: { cursor: 'pointer' as any },
  },
  topbarBrand: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    _web: { cursor: 'pointer' as any },
  },
  topbarCrest: {
    width: 24,
    height: 24,
  },
  topbarWordmark: {
    fontFamily: 'GoboldBold',
    fontSize: 13,
    letterSpacing: 0.5,
    color: CLOUD,
  },
});
