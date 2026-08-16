import { ScrollView } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';
import Head from 'expo-router/head';
// Competition promo bars temporarily removed — restore these two imports + their
// JSX below to bring the KONKURRENCE bars back.
// import { AnnouncementBar } from '@/components/landing/AnnouncementBar';
import { NavBar } from '@/components/landing/NavBar';
import { Hero } from '@/components/landing/Hero';
import { MemberBenefits } from '@/components/landing/MemberBenefits';
import { PodcastSection } from '@/components/landing/PodcastSection';
import { FixturesSection } from '@/components/landing/FixturesSection';
import { TravelSection } from '@/components/landing/TravelSection';
import { LandingFooter } from '@/components/landing/LandingFooter';
// import { CompetitionBar } from '@/components/landing/CompetitionBar';

const TITLE = 'PL Showet — Danmarks hyggeligste PL-klubhus';
const DESCRIPTION =
  'PL Showet er dit Premier League-fællesskab: ugentlig podcast, tipkonkurrence, venneligaer og medlemsfordele. Spil med på nettet.';
const OG_IMAGE = 'https://plshowet.dk/images/app/become-member-2.jpg';

export default function LandingPage() {
  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.content}>
      <Head>
        <title>{TITLE}</title>
        <meta name="description" content={DESCRIPTION} />
        <meta name="theme-color" content="#0D0013" />
        <meta property="og:type" content="website" />
        <meta property="og:site_name" content="PL Showet" />
        <meta property="og:title" content={TITLE} />
        <meta property="og:description" content={DESCRIPTION} />
        <meta property="og:image" content={OG_IMAGE} />
        <meta name="twitter:card" content="summary_large_image" />
      </Head>
      {/* Top KONKURRENCE bar removed for now. */}
      <NavBar />
      <Hero />
      <MemberBenefits />
      <PodcastSection />
      <FixturesSection />
      <TravelSection />
      {/* Bottom KONKURRENCE bar removed for now. */}
      <LandingFooter />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
    backgroundColor: '#0D0013',
  },
  content: {
    flexGrow: 1,
  },
});
