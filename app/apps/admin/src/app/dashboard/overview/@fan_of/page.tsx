'use client';

import * as React from 'react';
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
import { useQuery } from '@tanstack/react-query';
import { useClubColor } from '@/hooks/use-clubs';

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

function useFanOf() {
  return useQuery({
    queryKey: ['fan-of'],
    queryFn: async () => {
      const { data } = await supabase
        .from('admin_stats_profiles_fan_of')
        .select('*')
        .gt('total_profiles', 15);

      return data ?? [];
    }
  });
}


function useTotalUsers() {
  return useQuery({
    queryKey: ['total-users'],
    queryFn: async () => {
      const { count, error } = await supabase
        .from('profiles')
        .select('*', { head: true, count: 'exact' });

      if (error) {
        throw error;
      }

      return count ?? 0;
    }
  });
}

export default function FanOf() {
  const { data } = useFanOf();
  const { data: totalUsers } = useTotalUsers();
  const clubColor = useClubColor();

  return (
    <Card className='@container/card'>
      <CardHeader>
        <CardTitle>Club Distribution</CardTitle>
        <CardDescription>
          <span className='hidden @[540px]/card:block'>
            Current distribution of users that have indicated that they are fan of a club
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
              data={data?.map((item) => ({
                ...item,
                // fill: `url(#fill${item.browser})`
                fill: clubColor(item.club),
              }))}
              dataKey='total_profiles'
              nameKey='club'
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
                          {totalUsers}
                        </tspan>
                        <tspan
                          x={viewBox.cx}
                          y={(viewBox.cy || 0) + 24}
                          className='fill-muted-foreground text-sm'
                        >
                          Users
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
