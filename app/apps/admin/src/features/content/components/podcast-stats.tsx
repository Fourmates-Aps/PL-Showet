import { IconClock, IconHeadphones, IconHourglass, IconMicrophone, IconPlayerPlay, IconUsers } from '@tabler/icons-react';
import { getPodcastCatalogue, getPodcastEngagement } from '@/lib/podcast-stats';
import { StatCard } from '@/features/members/components/stat-card';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { CountBar, SharePie, ViewsAreaChart } from './podcast-charts';

const nf = (n: number) => n.toLocaleString('da-DK');

export async function PodcastStats() {
  const [cat, eng] = await Promise.all([getPodcastCatalogue(), getPodcastEngagement(30)]);

  return (
    <div className='flex flex-col gap-6'>
      {/* ── KPIs ─────────────────────────────────────── */}
      <div className='grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4'>
        <StatCard
          title='Afspilninger'
          value={eng.available ? nf(eng.totalViews) : '—'}
          subtitle={`Seneste ${eng.days} dage`}
          icon={<IconPlayerPlay className='h-5 w-5' />}
          accent
        />
        <StatCard
          title='Samlet lyttetid'
          value={eng.available ? `${nf(eng.totalWatchHours)} t` : '—'}
          subtitle={eng.available ? `Gns. ${eng.avgListenMinutes} min/afspilning` : 'Seneste 30 dage'}
          icon={<IconClock className='h-5 w-5' />}
        />
        <StatCard
          title='Afsnit i alt'
          value={nf(cat.totalEpisodes)}
          subtitle={`${nf(cat.published)} udgivet · ${nf(cat.premium)} premium`}
          icon={<IconMicrophone className='h-5 w-5' />}
        />
        <StatCard
          title='Katalog'
          value={`${nf(cat.totalHours)} t`}
          subtitle={`${nf(cat.audio)} audio · ${nf(cat.video)} video`}
          icon={<IconHourglass className='h-5 w-5' />}
        />
      </div>

      {/* ── Engagement ───────────────────────────────── */}
      <div>
        <div className='mb-3 flex items-center gap-2'>
          <IconHeadphones className='text-muted-foreground h-4 w-4' />
          <span className='text-muted-foreground text-sm'>Engagement (Mux Data)</span>
        </div>

        {!eng.available && (
          <Card className='mb-4 border-dashed'>
            <CardContent className='text-muted-foreground py-6 text-center text-sm'>
              Ingen afspilningsdata endnu. {eng.note ?? ''} Når afspillerne er instrumenteret med Mux
              Data, vises afspilninger, lyttetid og medlem-vs-gratis her.
            </CardContent>
          </Card>
        )}

        <div className='grid grid-cols-1 gap-4 lg:grid-cols-3'>
          <div className='lg:col-span-2'>
            <ViewsAreaChart data={eng.viewsOverTime} />
          </div>
          <SharePie
            title='Medlem vs. gratis'
            description='Afspilninger fordelt på medlemskab'
            data={eng.byMembership.map((m) => ({ label: m.label, value: m.views }))}
          />
        </div>

        {/* Top episodes */}
        <Card className='@container/card mt-4'>
          <CardHeader>
            <CardTitle>Mest afspillede afsnit</CardTitle>
            <CardDescription>Top 10 efter afspilninger i perioden</CardDescription>
          </CardHeader>
          <CardContent>
            {eng.topEpisodes.length === 0 ? (
              <p className='text-muted-foreground py-8 text-center text-sm'>Ingen data endnu.</p>
            ) : (
              <div className='overflow-x-auto'>
                <table className='w-full text-sm'>
                  <thead>
                    <tr className='text-muted-foreground border-b text-left'>
                      <th className='py-2 pr-4 font-medium'>Afsnit</th>
                      <th className='py-2 pr-4 text-right font-medium'>Afspilninger</th>
                      <th className='py-2 text-right font-medium'>Lyttetid</th>
                    </tr>
                  </thead>
                  <tbody>
                    {eng.topEpisodes.map((e, i) => (
                      <tr key={`${e.label}-${i}`} className='border-b last:border-0'>
                        <td className='max-w-[420px] truncate py-2 pr-4'>{e.label}</td>
                        <td className='py-2 pr-4 text-right tabular-nums'>{nf(e.views)}</td>
                        <td className='py-2 text-right tabular-nums'>{nf(e.watchHours)} t</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* ── Catalogue ────────────────────────────────── */}
      <div>
        <div className='mb-3 flex items-center gap-2'>
          <IconUsers className='text-muted-foreground h-4 w-4' />
          <span className='text-muted-foreground text-sm'>Katalog</span>
        </div>
        <div className='grid grid-cols-1 gap-4 lg:grid-cols-2'>
          <SharePie
            title='Audio vs. video'
            description='Fordeling af afsnit'
            data={[
              { label: 'Audio', value: cat.audio },
              { label: 'Video', value: cat.video }
            ]}
          />
          <SharePie
            title='Premium vs. gratis'
            description='Betalingsmur på afsnit'
            data={[
              { label: 'Premium', value: cat.premium },
              { label: 'Gratis', value: cat.free }
            ]}
          />
          <CountBar title='Afsnit pr. serie' description='Top serier efter antal afsnit' data={cat.byCollection} />
          <CountBar
            title='Udgivelsestempo'
            description='Nye afsnit pr. måned (12 mdr.)'
            data={cat.publishCadence.map((c) => ({ label: c.month.slice(5), count: c.count }))}
            color='var(--chart-3)'
          />
        </div>
      </div>
    </div>
  );
}
