'use client';

import { useEffect, useState } from 'react';
import { Bar, BarChart, CartesianGrid, XAxis } from 'recharts';
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent
} from '@/components/ui/chart';

type Props = {
  matchId: string;
};

const chartConfig = {
  count: {
    label: 'Submissions',
    color: 'var(--primary)'
  }
};

export default function MatchSubmissionsChart({ matchId }: Props) {
  const [data, setData] = useState<Array<{ label: string; count: number }>>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const res = await fetch(
          `/api/fixtures/submissions/score-counts?match_id=${encodeURIComponent(
            matchId
          )}`,
          { cache: 'no-store' }
        );
        const json = await res.json();
        if (!cancelled && json?.success) {
          setData(json.data || []);
        }
      } catch (e) {
        // no-op
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [matchId]);

  if (loading) {
    return <div className="h-[250px] w-full rounded-lg border bg-muted/20" />;
  }

  return (
    <ChartContainer config={chartConfig} className='aspect-auto h-[250px] w-full'>
      <BarChart
        data={data}
        margin={{
          left: 12,
          right: 12
        }}
      >
        <defs>
          <linearGradient id='fillBar' x1='0' y1='0' x2='0' y2='1'>
            <stop offset='0%' stopColor='var(--primary)' stopOpacity={0.8} />
            <stop offset='100%' stopColor='var(--primary)' stopOpacity={0.2} />
          </linearGradient>
        </defs>
        <CartesianGrid vertical={false} />
        <XAxis dataKey='label' tickLine={false} axisLine={false} tickMargin={8} />
        <ChartTooltip
          cursor={{ fill: 'var(--primary)', opacity: 0.1 }}
          content={<ChartTooltipContent nameKey='count' />}
        />
        <Bar dataKey='count' fill='url(#fillBar)' radius={[4, 4, 0, 0]} />
      </BarChart>
    </ChartContainer>
  );
}


