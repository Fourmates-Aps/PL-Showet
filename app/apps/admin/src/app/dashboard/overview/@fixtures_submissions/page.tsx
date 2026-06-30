'use client';
import { IconTrendingUp } from '@tabler/icons-react';
import { Area, AreaChart, CartesianGrid, XAxis } from 'recharts';

import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle
} from '@/components/ui/card';
import {
  ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent
} from '@/components/ui/chart';

import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/utils/supabase';

const chartData = [
  { round_number: 0, submissions: 186 },
  { round_number: 1, submissions: 305 },
  { round_number: 2, submissions: 237 },
  { round_number: 3, submissions: 73 },
  { round_number: 4, submissions: 209 },
  { round_number: 5, submissions: 214 }
];

const chartConfig = {
  visitors: {
    label: 'Visitors'
  },
  desktop: {
    label: 'Desktop',
    color: 'var(--primary)'
  },
} satisfies ChartConfig;

function useSubmissionsByRound() {
  return useQuery({
    queryKey: ['fixtures-submissions-by-round'],
    queryFn: async () => {
      const { data } = await supabase
        .from('admin_stats_fixtures_rounds')
        .select('*')
        .eq('season_id', 'a36f24e7-290a-477a-b456-1faa887460d6')
        .order('round_number', { ascending: true });

      return data ?? [];
    }
  });
}

export default function FixturesSubmissions() {
  const { data: submissionsByRound } = useSubmissionsByRound();

  const graphData = submissionsByRound?.map((row: any) => ({
    round_number: row.round_number,
    submissions: row.submissions
  })) ?? [];

  return (
    <Card className='@container/card'>
      <CardHeader>
        <CardTitle>Active Fixtures Users by Round</CardTitle>
        <CardDescription>
          Showing total number of users that have submitted at least one guess in a Fixtures round
        </CardDescription>
      </CardHeader>
      <CardContent className='px-2 pt-4 sm:px-6 sm:pt-6'>
        <ChartContainer
          config={chartConfig}
          className='aspect-auto h-[250px] w-full'
        >
          <AreaChart
            data={graphData}
            margin={{
              left: 12,
              right: 12
            }}
          >
            <defs>
              <linearGradient id='fillDesktop' x1='0' y1='0' x2='0' y2='1'>
                <stop
                  offset='5%'
                  stopColor='#56026F'
                  stopOpacity={1.0}
                />
                <stop
                  offset='95%'
                  stopColor='#56026F'
                  stopOpacity={0.1}
                />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} />
            <XAxis
              dataKey='round_number'
              tickLine={false}
              axisLine={false}
              tickMargin={8}
              minTickGap={32}
            />
            <ChartTooltip
              cursor={false}
              content={<ChartTooltipContent indicator='dot' />}
            />
            <Area
              dataKey='submissions'
              type='natural'
              fill='url(#fillDesktop)'
              stroke='#900DB5'
              stackId='a'
            />
          </AreaChart>
        </ChartContainer>
      </CardContent>
      {/* <CardFooter>
        <div className='flex w-full items-start gap-2 text-sm'>
          <div className='grid gap-2'>
            <div className='flex items-center gap-2 leading-none font-medium'>
              Trending up by 5.2% this month{' '}
              <IconTrendingUp className='h-4 w-4' />
            </div>
            <div className='text-muted-foreground flex items-center gap-2 leading-none'>
              January - June 2024
            </div>
          </div>
        </div>
      </CardFooter> */}
    </Card>
  );
}
