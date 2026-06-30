'use client';

import * as React from 'react';
import { IconTrendingUp } from '@tabler/icons-react';
import { Label, Pie, PieChart } from 'recharts';
import { supabase } from '@/utils/supabase';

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

const SEGMENTS = ['members', 'legacy'] as const;

const chartConfig = {
  visitors: {
    label: 'Users'
  },
  members: {
    label: 'Members',
    color: 'var(--primary)'
  },
  legacy: {
    label: 'Legacy Members',
    color: 'var(--primary-light)'
  }
} satisfies ChartConfig;

export function PieGraph() {
  const [chartData, setChartData] = React.useState<
    { browser: string; visitors: number; fill: string }[]
  >([
    { browser: 'members', visitors: 0, fill: 'var(--primary)' },
    { browser: 'legacy', visitors: 0, fill: 'var(--primary-light)' }
  ]);

  React.useEffect(() => {
    let isMounted = true;
    const loadCounts = async () => {
      const [membersRes, legacyRes] = await Promise.all([
        supabase
          .from('profiles')
          .select('*', { head: true, count: 'exact' })
          .eq('is_member', true),
        supabase
          .from('profiles')
          .select('*', { head: true, count: 'exact' })
          .eq('is_legacy_member', true)
      ]);

      const members = membersRes.count ?? 0;
      const legacy = legacyRes.count ?? 0;

      if (isMounted) {
        setChartData([
          { browser: 'members', visitors: members, fill: 'var(--primary)' },
          { browser: 'legacy', visitors: legacy, fill: 'var(--primary-light)' }
        ]);
      }
    };
    loadCounts();
    return () => {
      isMounted = false;
    };
  }, []);

  const totalVisitors = React.useMemo(() => {
    return chartData.reduce((acc, curr) => acc + curr.visitors, 0);
  }, [chartData]);

  return (
    <Card className='@container/card'>
      <CardHeader>
        <CardTitle>Members vs Legacy Members</CardTitle>
        <CardDescription>
          <span className='hidden @[540px]/card:block'>
            Current distribution of users
          </span>
          <span className='@[540px]/card:hidden'>User distribution</span>
        </CardDescription>
      </CardHeader>
      <CardContent className='px-2 pt-4 sm:px-6 sm:pt-6'>
        <ChartContainer
          config={chartConfig}
          className='mx-auto aspect-square h-[250px]'
        >
          <PieChart>
            <defs>
              {SEGMENTS.map((browser, index) => (
                  <linearGradient
                    key={browser}
                    id={`fill${browser}`}
                    x1='0'
                    y1='0'
                    x2='0'
                    y2='1'
                  >
                    <stop
                      offset='0%'
                      stopColor='var(--primary)'
                      stopOpacity={1 - index * 0.15}
                    />
                    <stop
                      offset='100%'
                      stopColor='var(--primary)'
                      stopOpacity={0.8 - index * 0.15}
                    />
                  </linearGradient>
                ))}
            </defs>
            <ChartTooltip
              cursor={false}
              content={<ChartTooltipContent hideLabel />}
            />
            <Pie
              data={chartData.map((item) => ({
                ...item,
                fill: `url(#fill${item.browser})`
              }))}
              dataKey='visitors'
              nameKey='browser'
              innerRadius={60}
              strokeWidth={2}
              stroke='var(--background)'
            >
              <Label
                content={({ viewBox }) => {
                  if (viewBox && 'cx' in viewBox && 'cy' in viewBox) {
                    return (
                      <text
                        x={viewBox.cx}
                        y={viewBox.cy}
                        textAnchor='middle'
                        dominantBaseline='middle'
                      >
                        <tspan
                          x={viewBox.cx}
                          y={viewBox.cy}
                          className='fill-foreground text-3xl font-bold'
                        >
                          {totalVisitors.toLocaleString("de-DE")}
                        </tspan>
                        <tspan
                          x={viewBox.cx}
                          y={(viewBox.cy || 0) + 24}
                          className='fill-muted-foreground text-sm'
                        >
                          Total Users
                        </tspan>
                      </text>
                    );
                  }
                }}
              />
            </Pie>
          </PieChart>
        </ChartContainer>
      </CardContent>
      {/* <CardFooter className='flex-col gap-2 text-sm'>
        <div className='flex items-center gap-2 leading-none font-medium'>
          Members comprise{' '}
          {((chartData[0].visitors / totalVisitors) * 100).toFixed(1)}%{' '}
          <IconTrendingUp className='h-4 w-4' />
        </div>
        <div className='text-muted-foreground leading-none'>
          Live counts from profiles
        </div>
      </CardFooter> */}
    </Card>
  );
}
