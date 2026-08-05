'use client';

import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from 'recharts';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle
} from '@/components/ui/card';
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent
} from '@/components/ui/chart';
import type { ChartConfig } from '@/components/ui/chart';
import type { FixturesRoundStat } from '@/lib/fixtures-stats';

const chartConfig = {
  submissions: { label: 'Guesses', color: 'var(--chart-1)' }
} satisfies ChartConfig;

export function RoundsBarChart({ rounds }: { rounds: FixturesRoundStat[] }) {
  const data = rounds.map((r) => ({ round: `R${r.roundNumber}`, submissions: r.submissions }));

  return (
    <Card className='@container/card'>
      <CardHeader>
        <CardTitle>Active guesses per round</CardTitle>
        <CardDescription>Distinct users who submitted a prediction each round</CardDescription>
      </CardHeader>
      <CardContent>
        {data.length === 0 ? (
          <p className='text-muted-foreground py-12 text-center text-sm'>No rounds yet this season.</p>
        ) : (
          <ChartContainer config={chartConfig} className='h-[280px] w-full'>
            <BarChart data={data} margin={{ left: 4, right: 4, top: 8 }}>
              <CartesianGrid vertical={false} />
              <XAxis dataKey='round' tickLine={false} axisLine={false} tickMargin={8} minTickGap={4} />
              <YAxis tickLine={false} axisLine={false} width={32} allowDecimals={false} />
              <ChartTooltip cursor={false} content={<ChartTooltipContent />} />
              <Bar dataKey='submissions' fill='var(--chart-1)' radius={[6, 6, 0, 0]} maxBarSize={72} />
            </BarChart>
          </ChartContainer>
        )}
      </CardContent>
    </Card>
  );
}
