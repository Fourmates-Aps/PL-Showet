import { IconBallFootball, IconTargetArrow, IconUser, IconUsers } from '@tabler/icons-react';
import { getFixturesStats } from '@/lib/fixtures-stats';
import { StatCard } from '@/features/members/components/stat-card';
import { RoundsBarChart } from './rounds-bar-chart';

const fmtDate = (iso: string | null) =>
  iso
    ? new Date(iso).toLocaleString('da-DK', {
        day: 'numeric',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit'
      })
    : '—';

export async function FixturesReporting() {
  const stats = await getFixturesStats();
  const cr = stats.currentRound;

  return (
    <div className='flex flex-col gap-4'>
      <div className='grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4'>
        <StatCard
          title='Total users'
          value={stats.totalUsers.toLocaleString('en-US')}
          subtitle='Free + members'
          icon={<IconUsers className='h-5 w-5' />}
        />
        <StatCard
          title='Members'
          value={stats.members.toLocaleString('en-US')}
          subtitle='RevenueCat + legacy'
          icon={<IconUser className='h-5 w-5' />}
        />
        <StatCard
          title='Free users'
          value={stats.freeUsers.toLocaleString('en-US')}
          subtitle='Not subscribed'
          icon={<IconUser className='h-5 w-5' />}
        />
        <StatCard
          title='Guesses this round'
          value={cr ? cr.submissions.toLocaleString('en-US') : '—'}
          subtitle={
            cr
              ? `Round ${cr.number}${cr.published ? '' : ' (draft)'} · deadline ${fmtDate(cr.endsAt)}`
              : 'No active round'
          }
          icon={<IconTargetArrow className='h-5 w-5' />}
          accent
        />
      </div>

      <div className='flex items-center gap-2'>
        <IconBallFootball className='text-muted-foreground h-4 w-4' />
        <span className='text-muted-foreground text-sm'>
          {stats.seasonName ? `Season: ${stats.seasonName}` : 'No active season'}
        </span>
      </div>

      <RoundsBarChart rounds={stats.rounds} />
    </div>
  );
}
