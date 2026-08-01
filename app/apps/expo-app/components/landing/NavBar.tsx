import { Image, Pressable, Text, useWindowDimensions, View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';
import { router } from 'expo-router';
import { IconSearch } from '@tabler/icons-react-native';

const NAV_LINKS = ['PODCASTS', 'FIXTURES', 'REJSER', 'NYHEDER', 'VIDEO', 'OM PL SHOWET'];

const navTarget = (link: string) => (link === 'REJSER' ? '/oplev-rejser' : '/auth');

export const NavBar = () => {
  const { width } = useWindowDimensions();
  const isDesktop = width >= 1024;

  return (
    <View style={styles.container}>
      <View style={styles.inner}>
        <Image
          source={{ uri: '/images/plshowetTopLogo.png' }}
          style={styles.logo}
          resizeMode="contain"
        />

        {isDesktop && (
          <View style={styles.navLinks}>
            {NAV_LINKS.map((link) => (
              <Pressable key={link} onPress={() => router.push(navTarget(link) as any)} style={styles.navItem}>
                <Text style={styles.navText}>{link}</Text>
              </Pressable>
            ))}
          </View>
        )}

        <View style={styles.actions}>
          {isDesktop && (
            <Pressable style={styles.searchBtn} onPress={() => router.push('/auth')}>
              <IconSearch size={18} color="rgba(250,249,251,0.6)" />
            </Pressable>
          )}
          <Pressable onPress={() => router.push('/auth')} style={styles.loginBtn}>
            <Text style={styles.loginText}>LOG IND</Text>
          </Pressable>
          <Pressable onPress={() => router.push('/auth')} style={styles.memberBtn}>
            <Text style={styles.memberText}>BLIV MEDLEM</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#0D0013',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.07)',
    zIndex: 100,
    _web: { position: 'sticky' as any, top: 0 },
  },
  inner: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 24,
    height: 68,
    _web: {
      maxWidth: 1280,
      marginHorizontal: 'auto' as any,
      width: '100%',
      paddingHorizontal: 40,
    },
  },
  logo: {
    width: 110,
    height: 44,
  },
  navLinks: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 'auto' as any,
  },
  navItem: {
    paddingHorizontal: 13,
    paddingVertical: 6,
  },
  navText: {
    fontFamily: 'InterSemiBold',
    fontSize: 11,
    color: 'rgba(250,249,251,0.65)',
    letterSpacing: 0.7,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginLeft: 'auto' as any,
  },
  searchBtn: {
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  searchIcon: {
    fontSize: 20,
    color: 'rgba(250,249,251,0.6)',
  },
  loginBtn: {
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.22)',
    borderRadius: 3,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  loginText: {
    fontFamily: 'InterSemiBold',
    fontSize: 11,
    color: '#FAF9FB',
    letterSpacing: 0.8,
  },
  memberBtn: {
    backgroundColor: '#DFB50C',
    borderRadius: 3,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  memberText: {
    fontFamily: 'InterSemiBold',
    fontSize: 11,
    color: '#0D0013',
    letterSpacing: 0.8,
  },
});
