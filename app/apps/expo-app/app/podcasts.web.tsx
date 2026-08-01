import { PageHero, PageShell } from '@/components/landing/PageShell';
import { ContentGridSection } from '@/components/landing/ContentGrid';
import { usePublicPodcasts } from '@/api/content';

export default function PodcastsPage() {
  const { data, isLoading } = usePublicPodcasts();

  return (
    <PageShell
      metaTitle="Podcasts — PL Showet"
      metaDescription="Ugentlige Premier League-podcasts fra PL Showet: dybe analyser, skarpe meninger og masser af passion."
    >
      <PageHero
        eyebrow="LYT MED"
        title={'PODCASTS\nFRA PL SHOWET'}
        subtitle="Ugentlige afsnit med dybe analyser, skarpe meninger og masser af Premier League-passion."
      />
      <ContentGridSection
        items={data}
        isLoading={isLoading}
        heading="ALLE AFSNIT"
        emptyText="Der er ingen afsnit at vise lige nu — kom snart tilbage."
      />
    </PageShell>
  );
}
