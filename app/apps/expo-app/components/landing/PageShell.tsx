import { ReactNode } from 'react';
import { Image, Pressable, ScrollView, Text, useWindowDimensions, View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';
import { router } from 'expo-router';
import Head from 'expo-router/head';
import { AnnouncementBar } from '@/components/landing/AnnouncementBar';
import { NavBar } from '@/components/landing/NavBar';
import { LandingFooter } from '@/components/landing/LandingFooter';
import { useScrollFade } from '@/components/landing/useScrollFade';

const goToAuth = () => router.push('/auth');

interface PageShellProps {
  metaTitle: string;
  metaDescription: string;
  children: ReactNode;
}

/** Shared chrome for the public marketing pages: head + announcement + nav + footer. */
export const PageShell = ({ metaTitle, metaDescription, children }: PageShellProps) => (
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
    {children}
    <LandingFooter />
  </ScrollView>
);

interface PageHeroProps {
  eyebrow?: string;
  /** Supports \n. */
  title: string;
  subtitle?: string;
  ctaLabel?: string;
  bgImage?: string;
  /** Hide the membership CTA (e.g. on the Podcasts page). */
  hideCta?: boolean;
}

/** Mobile-first hero band used at the top of every marketing page. */
export const PageHero = ({ eyebrow, title, subtitle, ctaLabel = 'BLIV MEDLEM', bgImage, hideCta }: PageHeroProps) => {
  const { width } = useWindowDimensions();
  const isDesktop = width >= 900;
  const heroRef = useScrollFade({ y: 32 });

  return (
    <View style={styles.hero}>
      {!!bgImage && <Image source={{ uri: bgImage }} style={styles.heroBg} resizeMode="cover" />}
      {!!bgImage && <View style={styles.heroOverlay} />}
      <View ref={heroRef} style={styles.heroInner}>
        {!!eyebrow && <Text style={styles.eyebrow}>{eyebrow}</Text>}
        <Text style={[styles.title, isDesktop && styles.titleDesktop]}>{title}</Text>
        {!!subtitle && <Text style={styles.subtitle}>{subtitle}</Text>}
        {!hideCta && (
          <Pressable style={styles.cta} onPress={goToAuth}>
            <Text style={styles.ctaText}>{ctaLabel}</Text>
          </Pressable>
        )}
      </View>
    </View>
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
  hero: {
    position: 'relative',
    overflow: 'hidden',
    paddingVertical: 72,
    paddingHorizontal: 24,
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
    color: '#D0AE55',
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
    fontSize: 58,
    lineHeight: 64,
  },
  subtitle: {
    fontFamily: 'Inter',
    fontSize: 16,
    color: 'rgba(250,249,251,0.6)',
    lineHeight: 27,
    marginBottom: 32,
    maxWidth: 520,
  },
  cta: {
    backgroundColor: '#D0AE55',
    borderRadius: 3,
    paddingVertical: 14,
    paddingHorizontal: 26,
    alignSelf: 'flex-start',
  },
  ctaText: {
    fontFamily: 'InterBold',
    fontSize: 12,
    color: '#0D0013',
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
});
