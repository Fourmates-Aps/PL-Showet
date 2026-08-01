import { Image, Pressable, ScrollView, Text, useWindowDimensions, View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';
import { router } from 'expo-router';
import Head from 'expo-router/head';
import { AnnouncementBar } from '@/components/landing/AnnouncementBar';
import { NavBar } from '@/components/landing/NavBar';
import { LandingFooter } from '@/components/landing/LandingFooter';
import { useScrollFade } from '@/components/landing/useScrollFade';

export interface MarketingPageProps {
  metaTitle: string;
  metaDescription: string;
  eyebrow: string;
  /** Supports \n for line breaks. */
  title: string;
  subtitle: string;
  comingSoonTitle: string;
  comingSoonBody: string;
  /** Optional hero background image uri. */
  bgImage?: string;
}

const goToAuth = () => router.push('/auth');

/**
 * Shared template for the public marketing pages linked from the landing nav
 * (podcasts, fixtures, news, video, about). Mobile-first: base styles target
 * small screens, `isDesktop` layers on the wider layout. All CTAs funnel to
 * sign-up; the real member content lives behind auth.
 */
export const MarketingPage = ({
  metaTitle,
  metaDescription,
  eyebrow,
  title,
  subtitle,
  comingSoonTitle,
  comingSoonBody,
  bgImage,
}: MarketingPageProps) => {
  const { width } = useWindowDimensions();
  const isDesktop = width >= 900;

  const heroRef = useScrollFade({ y: 32 });
  const soonRef = useScrollFade({ y: 32, delay: 0.05 });

  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.content}>
      <Head>
        <title>{metaTitle}</title>
        <meta name="description" content={metaDescription} />
        <meta name="theme-color" content="#0D0013" />
        <meta property="og:type" content="website" />
        <meta property="og:site_name" content="PL Showet" />
        <meta property="og:title" content={metaTitle} />
        <meta property="og:description" content={metaDescription} />
      </Head>

      <AnnouncementBar />
      <NavBar />

      <View style={styles.hero}>
        {!!bgImage && <Image source={{ uri: bgImage }} style={styles.heroBg} resizeMode="cover" />}
        {!!bgImage && <View style={styles.heroOverlay} />}

        <View ref={heroRef} style={styles.heroInner}>
          <Text style={styles.eyebrow}>{eyebrow}</Text>
          <Text style={[styles.title, isDesktop && styles.titleDesktop]}>{title}</Text>
          <Text style={styles.subtitle}>{subtitle}</Text>
          <Pressable style={styles.primaryBtn} onPress={goToAuth}>
            <Text style={styles.primaryBtnText}>BLIV MEDLEM</Text>
          </Pressable>
        </View>
      </View>

      <View style={styles.section}>
        <View ref={soonRef} style={styles.soonCard}>
          <Text style={styles.soonBadge}>KOMMER SNART</Text>
          <Text style={styles.soonTitle}>{comingSoonTitle}</Text>
          <Text style={styles.soonBody}>{comingSoonBody}</Text>
          <Pressable style={styles.primaryBtn} onPress={goToAuth}>
            <Text style={styles.primaryBtnText}>BLIV MEDLEM OG FÅ BESKED</Text>
          </Pressable>
        </View>
      </View>

      <LandingFooter />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  page: {
    flex: 1,
    backgroundColor: '#0D0013',
  },
  content: {
    flexGrow: 1,
  },

  // Hero — base styles are mobile; titleDesktop scales up.
  hero: {
    position: 'relative',
    overflow: 'hidden',
    paddingVertical: 72,
    paddingHorizontal: 24,
    minHeight: 380,
    justifyContent: 'center',
  },
  heroBg: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    width: '100%',
    height: '100%',
  },
  heroOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(13,0,19,0.82)',
  },
  heroInner: {
    position: 'relative',
    zIndex: 2,
    _web: {
      maxWidth: 1280,
      marginHorizontal: 'auto' as any,
      width: '100%',
      paddingHorizontal: 16,
    },
  },
  eyebrow: {
    fontFamily: 'InterBold',
    fontSize: 11,
    color: '#DFB50C',
    letterSpacing: 2,
    marginBottom: 16,
  },
  title: {
    fontFamily: 'Anton',
    fontSize: 40,
    color: '#FAF9FB',
    lineHeight: 46,
    marginBottom: 18,
  },
  titleDesktop: {
    fontSize: 60,
    lineHeight: 66,
  },
  subtitle: {
    fontFamily: 'Inter',
    fontSize: 16,
    color: 'rgba(250,249,251,0.6)',
    lineHeight: 27,
    marginBottom: 32,
    maxWidth: 480,
  },
  primaryBtn: {
    backgroundColor: '#DFB50C',
    borderRadius: 3,
    paddingVertical: 14,
    paddingHorizontal: 26,
    alignSelf: 'flex-start',
  },
  primaryBtnText: {
    fontFamily: 'InterBold',
    fontSize: 12,
    color: '#0D0013',
    letterSpacing: 1,
  },

  section: {
    backgroundColor: '#0D0013',
    paddingVertical: 72,
    paddingHorizontal: 24,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.05)',
  },
  soonCard: {
    backgroundColor: '#130019',
    borderWidth: 1,
    borderColor: 'rgba(223,181,12,0.3)',
    borderRadius: 10,
    paddingVertical: 44,
    paddingHorizontal: 28,
    alignItems: 'center',
    _web: {
      maxWidth: 720,
      marginHorizontal: 'auto' as any,
      width: '100%',
    },
  },
  soonBadge: {
    fontFamily: 'InterBold',
    fontSize: 11,
    color: '#DFB50C',
    letterSpacing: 2,
    marginBottom: 14,
  },
  soonTitle: {
    fontFamily: 'Anton',
    fontSize: 26,
    color: '#FAF9FB',
    textAlign: 'center',
    marginBottom: 14,
  },
  soonBody: {
    fontFamily: 'Inter',
    fontSize: 15,
    color: 'rgba(250,249,251,0.5)',
    lineHeight: 25,
    textAlign: 'center',
    maxWidth: 520,
    marginBottom: 28,
  },
});
