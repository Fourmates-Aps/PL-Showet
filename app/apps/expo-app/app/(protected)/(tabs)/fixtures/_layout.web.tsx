import { Slot, usePathname, useRouter } from 'expo-router';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';
import { GOLD } from '@/components/fixtures/palette';

// Order and wording are the client's (Aug 2026): play first, then how you are
// doing, then who you are doing it against, and the reference pages last.
const TABS = [
  { label: 'Spil', path: '/fixtures' },
  { label: 'Dashboard', path: '/fixtures/dashboard' },
  { label: 'Stillingen', path: '/fixtures/leaderboard' },
  { label: 'Venneligaer', path: '/fixtures/league' },
  { label: 'Præmier', path: '/fixtures/prizes' },
  { label: 'Regler', path: '/fixtures/rules' },
  // { label: 'Udfordring', path: '/fixtures/challenge' },
];

export default function FixturesLayoutWeb() {
  const pathname = usePathname();
  const router = useRouter();

  return (
    <View style={styles.container}>
      {/* Horizontal pill tabs */}
      <View style={styles.tabBar}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.tabBarInner}
        >
          {TABS.map((tab) => {
            const isActive =
              pathname === tab.path ||
              (tab.path !== '/fixtures' && pathname.startsWith(tab.path));
            return (
              <Pressable
                key={tab.path}
                style={[styles.pill, isActive && styles.pillActive]}
                onPress={() => router.push(tab.path as any)}
              >
                <Text style={[styles.pillText, isActive && styles.pillTextActive]}>
                  {tab.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {/* Content */}
      <View style={styles.content}>
        <Slot />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    flexDirection: 'column',
    backgroundColor: '#0D0013',
  },
  tabBar: {
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.06)',
    backgroundColor: '#0D0013',
  },
  tabBarInner: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 28,
    paddingVertical: 16,
  },
  pill: {
    borderRadius: 20,
    paddingVertical: 8,
    paddingHorizontal: 18,
    backgroundColor: 'rgba(255,255,255,0.05)',
    _web: { cursor: 'pointer' as any },
  },
  pillActive: {
    backgroundColor: GOLD,
  },
  pillText: {
    fontFamily: 'InterSemiBold',
    fontSize: 11,
    color: 'rgba(250,249,251,0.55)',
    letterSpacing: 0.5,
  },
  pillTextActive: {
    color: '#0D0013',
  },
  content: {
    flex: 1,
    _web: { overflow: 'auto' as any },
  },
});
