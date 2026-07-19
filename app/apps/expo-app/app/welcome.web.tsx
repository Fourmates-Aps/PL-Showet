import { ScrollView } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';
import Head from 'expo-router/head';
import { NavBar } from '@/components/landing/NavBar';
import { Hero } from '@/components/landing/Hero';
import { FeatureRow } from '@/components/landing/FeatureRow';
import { Faq } from '@/components/landing/Faq';
import { FinalCta } from '@/components/landing/FinalCta';
import { LandingFooter } from '@/components/landing/LandingFooter';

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
        <meta name="theme-color" content="#130019" />
        <meta property="og:type" content="website" />
        <meta property="og:site_name" content="PL Showet" />
        <meta property="og:title" content={TITLE} />
        <meta property="og:description" content={DESCRIPTION} />
        <meta property="og:image" content={OG_IMAGE} />
        <meta name="twitter:card" content="summary_large_image" />
      </Head>
      <NavBar />
      <Hero />
      <FeatureRow
        imageUri="/images/app/episode-1.webp"
        label="Podcast"
        headline="Ugentlig analyse du rent faktisk gider høre."
        body="Ingen klichéer. Bare Premier League, grundigt dækket — hver uge hele sæsonen."
        ctaText="Lyt nu"
      />
      <FeatureRow
        imageUri="/images/app/fixtures-1.png"
        label="Tipkonkurrence"
        headline="Bevis at du kender PL bedst."
        body="Privat liga, ugeresultater og et leaderboard der skaber diskussion i vennekredsen."
        ctaText="Prøv nu"
        reverse
        dark
      />
      <FeatureRow
        imageUri="/images/app/prize1.png"
        label="Præmier"
        headline="Medlemsfordele der rykker."
        body="Trøjer, billetter og oplevelser du ikke finder andre steder — eksklusive trækninger for medlemmer."
        ctaText="Bliv medlem"
      />
      <Faq />
      <FinalCta />
      <LandingFooter />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
    backgroundColor: '#130019',
  },
  content: {
    flexGrow: 1,
  },
});
