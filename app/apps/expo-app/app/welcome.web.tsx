import { ScrollView } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';
import { NavBar } from '@/components/landing/NavBar';
import { Hero } from '@/components/landing/Hero';
import { FeatureRow } from '@/components/landing/FeatureRow';
import { Faq } from '@/components/landing/Faq';
import { FinalCta } from '@/components/landing/FinalCta';
import { LandingFooter } from '@/components/landing/LandingFooter';

export default function LandingPage() {
  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.content}>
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
