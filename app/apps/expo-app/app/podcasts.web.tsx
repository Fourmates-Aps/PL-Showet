import { useState } from 'react';
import { View } from 'react-native';
import { PageHero, PageShell } from '@/components/landing/PageShell';
import { ContentGridSection } from '@/components/landing/ContentGrid';
import { PodcastPlayer } from '@/components/landing/PodcastPlayer';
import { usePublicPodcasts } from '@/api/content';
import { Episode } from '@/types/Content';

export default function PodcastsPage() {
  const { data, isLoading } = usePublicPodcasts();
  const [playing, setPlaying] = useState<Episode | null>(null);

  return (
    <>
      <PageShell
        metaTitle="Podcasts — PL Showet"
        metaDescription="Ugentlige Premier League-podcasts fra PL Showet: dybe analyser, skarpe meninger og masser af passion."
      >
        <PageHero
          eyebrow="LYT MED"
          title={'PODCASTS\nFRA PL SHOWET'}
          subtitle="Ugentlige afsnit med dybe analyser, skarpe meninger og masser af Premier League-passion. Lyt gratis — premium-afsnit får en 30 sekunders forhåndsvisning."
        />
        <ContentGridSection
          items={data}
          isLoading={isLoading}
          heading="ALLE AFSNIT"
          emptyText="Der er ingen afsnit at vise lige nu — kom snart tilbage."
          onItemPress={setPlaying}
        />
        {/* Keep the last row clear of the docked player. */}
        {!!playing && <View style={{ height: 150 }} />}
      </PageShell>

      {!!playing && <PodcastPlayer episode={playing} onClose={() => setPlaying(null)} />}
    </>
  );
}
