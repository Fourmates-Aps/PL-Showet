import { getNotificationsLogs } from '@/lib/notifications';
import NotificationsListingWrapper from './notifications-listing-wrapper';
import { columns } from './notifications-tables/columns';
import { ErrorBoundary } from '@/components/ui/error-boundary';

export default async function NotificationsListingPage() {
  try {
    const { logs, total } = await getNotificationsLogs();

    return (
      <NotificationsListingWrapper
        data={logs}
        totalItems={total}
        columns={columns}
      />
    );
  } catch (error) {
    return (
      <ErrorBoundary
        error={error instanceof Error ? error : new Error('Failed to load notifications')}
      />
    );
  }
}


