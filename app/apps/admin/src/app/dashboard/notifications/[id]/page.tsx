import PageContainer from '@/components/layout/page-container';
import { Heading } from '@/components/ui/heading';
import { Separator } from '@/components/ui/separator';
import { notFound } from 'next/navigation';
import { getNotificationLogById } from '@/lib/notifications';
import { formatNotificationType } from '@/lib/utils';

type PageProps = {
  params: Promise<{ id: string }>;
};

export default async function NotificationDetailPage(props: PageProps) {
  const { id } = await props.params;
  const numericId = Number(id);
  if (!Number.isFinite(numericId)) {
    notFound();
  }

  const log = await getNotificationLogById(numericId);
  if (!log) {
    notFound();
  }

  return (
    <PageContainer scrollable={true}>
      <div className='flex flex-1 flex-col space-y-4'>
        <div className='flex items-start justify-between'>
          <Heading
            title={`${formatNotificationType(log.type)} Notification`}
            description={new Date(log.created_at).toLocaleString("de-DE")}
          />
        </div>
        <Separator />
        <div className='grid gap-4 md:grid-cols-2 lg:grid-cols-3'>
          <DetailItem label='Sent' value={String(log.sent)} />
          <DetailItem label='Errors' value={String(log.errors)} />
        </div>
        {Array.isArray((log as any).payload) && (log as any).payload.length > 0 && (
          <>
            <Separator />
            <div className='space-y-3'>
              {(log as any).payload.map((item: any, idx: number) => (
                <div key={idx} className='rounded-lg border bg-card p-4'>
                  <div className='flex items-center justify-between'>
                    <div className='text-base font-medium'>{item.title}</div>
                    <div className='text-xs text-muted-foreground'>{item.to}</div>
                  </div>
                  <div className='mt-2 text-sm whitespace-pre-wrap'>{item.body}</div>
                  {item.data && (
                    <pre className='mt-3 overflow-x-auto rounded bg-muted p-3 text-xs'>
                      {JSON.stringify(JSON.parse(item.data), null, 2)}
                    </pre>
                  )}
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </PageContainer>
  );
}

function DetailItem({ label, value }: { label: string; value: string }) {
  return (
    <div className='rounded-lg border bg-card p-4'>
      <div className='text-sm text-muted-foreground'>{label}</div>
      <div className='mt-1 text-base font-medium'>{value}</div>
    </div>
  );
}


