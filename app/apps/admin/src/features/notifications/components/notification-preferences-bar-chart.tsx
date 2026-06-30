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
  ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent
} from '@/components/ui/chart';

interface NotificationPreferencesBarChartProps {
  preferences: {
    new_episode: number;
    promotional: number;
    fixtures_new_round: number;
    fixtures_deadline: number;
    fixtures_before_match_start: number;
    fixtures_correct_result: number;
    fixtures_round_summary: number;
  };
}

const chartConfig = {
  count: {
    label: 'Enabled',
    color: 'var(--primary)'
  }
} satisfies ChartConfig;

const PREFERENCE_LABELS: Record<string, string> = {
  new_episode: 'New Episode',
  promotional: 'Promotional',
  fixtures_new_round: 'New Round',
  fixtures_deadline: 'Deadline',
  fixtures_before_match_start: 'Before Match',
  fixtures_correct_result: 'Correct Result',
  fixtures_round_summary: 'Round Summary'
};

export function NotificationPreferencesBarChart({ preferences }: NotificationPreferencesBarChartProps) {
  const chartData = Object.entries(preferences).map(([key, value]) => ({
    name: key,
    label: PREFERENCE_LABELS[key] || key,
    count: value
  }));

  return (
    <Card className='@container/card'>
      <CardHeader>
        <CardTitle>Notification Preferences</CardTitle>
        <CardDescription>
          <span className='hidden @[540px]/card:block'>
            Members with each notification type enabled
          </span>
          <span className='@[540px]/card:hidden'>Enabled notifications</span>
        </CardDescription>
      </CardHeader>
      <CardContent className='px-2 pt-4 sm:px-6 sm:pt-6'>
        <ChartContainer
          config={chartConfig}
          className='aspect-auto h-[250px] w-full'
        >
          <BarChart
            data={chartData}
            margin={{
              left: 12,
              right: 12,
              top: 12,
              bottom: 12
            }}
          >
            <defs>
              <linearGradient id='fillPrefsBar' x1='0' y1='0' x2='0' y2='1'>
                <stop offset='0%' stopColor='#56026F' stopOpacity={0.8} />
                <stop offset='100%' stopColor='#56026F' stopOpacity={0.2} />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} />
            <XAxis
              dataKey='label'
              tickLine={false}
              axisLine={false}
              tickMargin={8}
              tick={{ fontSize: 11 }}
            />
            <YAxis
              tickLine={false}
              axisLine={false}
              tickMargin={8}
              width={40}
            />
            <ChartTooltip
              cursor={{ fill: '#56026F', opacity: 0.1 }}
              content={<ChartTooltipContent nameKey='count' />}
            />
            <Bar
              dataKey='count'
              fill='url(#fillPrefsBar)'
              radius={[4, 4, 0, 0]}
            />
          </BarChart>
        </ChartContainer>
      </CardContent>
    </Card>
  );
}

