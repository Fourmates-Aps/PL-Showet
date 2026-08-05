'use client';

import { IconAlertTriangle, IconCoin } from '@tabler/icons-react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle
} from '@/components/ui/card';
import type { RevenueResponse } from '@/lib/members';

const fmt = (v: number, unit?: string | null) => {
  const n = v.toLocaleString('en-US', { maximumFractionDigits: 0 });
  if (!unit) return n;
  return unit.length <= 1 ? `${unit}${n}` : `${n} ${unit}`;
};

export function RevenueCard({ revenue }: { revenue: RevenueResponse }) {
  const {
    revenueCatConfigured,
    revenueCatError,
    currency,
    revenueCatMrr,
    revenueCatActiveSubs,
    revenueCat28dRevenue,
    legacyMrr,
    legacyActive,
    legacyAmountsSynced
  } = revenue;

  return (
    <Card className='@container/card'>
      <CardHeader>
        <div className='flex items-center gap-2'>
          <IconCoin className='text-primary h-5 w-5' />
          <CardTitle>Monthly membership revenue</CardTitle>
        </div>
        <CardDescription>Recurring revenue across both providers</CardDescription>
      </CardHeader>
      <CardContent className='space-y-5'>
        {/* RevenueCat */}
        {!revenueCatConfigured ? (
          <div className='bg-muted/40 rounded-lg border border-dashed p-4'>
            <div className='flex items-center gap-2 text-sm font-medium'>
              <IconAlertTriangle className='h-4 w-4' /> RevenueCat not connected
            </div>
            <p className='text-muted-foreground mt-1 text-xs'>
              Set <code>REVENUECAT_API_KEY</code> (v2 secret) and <code>REVENUECAT_PROJECT_ID</code> in the admin env to show live MRR.
            </p>
          </div>
        ) : revenueCatError ? (
          <div className='rounded-lg border border-destructive/40 bg-destructive/10 p-4'>
            <div className='flex items-center gap-2 text-sm font-medium'>
              <IconAlertTriangle className='h-4 w-4' /> RevenueCat error
            </div>
            <p className='text-muted-foreground mt-1 text-xs break-all'>{revenueCatError}</p>
          </div>
        ) : (
          <div>
            <p className='text-muted-foreground text-xs font-medium tracking-wide uppercase'>
              RevenueCat (current members)
            </p>
            <div className='mt-1 text-4xl font-bold tabular-nums'>
              {revenueCatMrr != null ? fmt(revenueCatMrr, currency) : '—'}
              <span className='text-muted-foreground ml-1 text-base font-normal'>/mo</span>
            </div>
            <div className='text-muted-foreground mt-2 flex flex-wrap gap-x-6 gap-y-1 text-xs'>
              <span>
                Active subs:{' '}
                <span className='text-foreground font-medium tabular-nums'>
                  {revenueCatActiveSubs?.toLocaleString('en-US') ?? '—'}
                </span>
              </span>
              <span>
                Last 28d:{' '}
                <span className='text-foreground font-medium tabular-nums'>
                  {revenueCat28dRevenue != null ? fmt(revenueCat28dRevenue, currency) : '—'}
                </span>
              </span>
            </div>
          </div>
        )}

        {/* Legacy / Reepay */}
        <div className='border-t pt-4'>
          <p className='text-muted-foreground text-xs font-medium tracking-wide uppercase'>
            Legacy / Reepay
          </p>
          <div className='mt-1 flex items-baseline gap-2'>
            <span className='text-2xl font-bold tabular-nums'>
              {legacyAmountsSynced ? fmt(legacyMrr, 'DKK') : '—'}
            </span>
            <span className='text-muted-foreground text-xs'>
              {legacyActive.toLocaleString('en-US')} active
            </span>
          </div>
          {!legacyAmountsSynced && legacyActive > 0 && (
            <p className='text-muted-foreground mt-1 text-xs'>
              Legacy amounts aren&apos;t synced yet — enable the amount write in{' '}
              <code>subscription-legacy-sync</code> to show real Reepay revenue.
            </p>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
