import { IconCreditCard, IconUser, IconUserCheck, IconUsers } from '@tabler/icons-react';
import { getMemberStats, getMembershipRevenue } from '@/lib/members';
import { StatCard } from './stat-card';
import { RevenueCard } from './revenue-card';
import { TeamsChart } from './teams-chart';

export async function MembersOverview() {
  const [stats, revenue] = await Promise.all([getMemberStats(), getMembershipRevenue()]);

  const membersPct =
    stats.totalUsers > 0 ? ((stats.members / stats.totalUsers) * 100).toFixed(1) : '0';

  return (
    <div className='flex flex-col gap-4'>
      <div className='grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4'>
        <StatCard
          title='Total members'
          value={stats.members.toLocaleString('en-US')}
          subtitle={`${membersPct}% of all users`}
          icon={<IconUserCheck className='h-5 w-5' />}
          accent
        />
        <StatCard
          title='By provider'
          rows={[
            { label: 'RevenueCat', value: stats.revenueCat.toLocaleString('en-US') },
            { label: 'Legacy (Reepay)', value: stats.legacy.toLocaleString('en-US') }
          ]}
          icon={<IconCreditCard className='h-5 w-5' />}
        />
        <StatCard
          title='Total users'
          value={stats.totalUsers.toLocaleString('en-US')}
          subtitle='Free + members'
          icon={<IconUsers className='h-5 w-5' />}
        />
        <StatCard
          title='Free users'
          value={stats.freeUsers.toLocaleString('en-US')}
          subtitle='Not subscribed'
          icon={<IconUser className='h-5 w-5' />}
        />
      </div>

      <div className='grid grid-cols-1 gap-4 lg:grid-cols-3'>
        <div className='lg:col-span-1'>
          <RevenueCard revenue={revenue} />
        </div>
        <div className='lg:col-span-2'>
          <TeamsChart teams={stats.teams} totalFans={stats.totalFans} />
        </div>
      </div>
    </div>
  );
}
