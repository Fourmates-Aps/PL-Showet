import { getNotificationStats } from '@/lib/notifications';
import { PushTokensDonutChart } from './push-tokens-donut-chart';
import { NotificationPreferencesBarChart } from './notification-preferences-bar-chart';

export async function NotificationsStats() {
  const stats = await getNotificationStats();

  return (
    <div className='grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-7'>
      <div className='col-span-1 md:col-span-1 lg:col-span-2'>
        <PushTokensDonutChart
          members={stats.donut.members}
          nonMembers={stats.donut.nonMembers}
          total={stats.donut.total}
        />
      </div>
      <div className='col-span-1 md:col-span-1 lg:col-span-5'>
        <NotificationPreferencesBarChart preferences={stats.preferences} />
      </div>
    </div>
  );
}


