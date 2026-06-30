'use client';

import { Label, Pie, PieChart } from 'recharts';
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

interface PushTokensDonutChartProps {
  members: number;
  nonMembers: number;
  total: number;
}

const SEGMENTS = ['members', 'nonMembers'] as const;

const chartConfig = {
  count: {
    label: 'Users'
  },
  members: {
    label: 'Members',
    color: '#56026F'
  },
  nonMembers: {
    label: 'Non-Members',
    color: '#430057'
  }
} satisfies ChartConfig;

export function PushTokensDonutChart({ members, nonMembers, total }: PushTokensDonutChartProps) {
  const chartData = [
    { segment: 'members', count: members, fill: '#56026F' },
    { segment: 'nonMembers', count: nonMembers, fill: '#430057' }
  ];

  return (
    <Card className='@container/card'>
      <CardHeader>
        <CardTitle>Notifications Enabled</CardTitle>
        <CardDescription>
          <span className='hidden @[540px]/card:block'>
            Users with push notifications enabled by membership status
          </span>
          <span className='@[540px]/card:hidden'>Push notifications by status</span>
        </CardDescription>
      </CardHeader>
      <CardContent className='px-2 pt-4 sm:px-6 sm:pt-6'>
        <ChartContainer
          config={chartConfig}
          className='mx-auto aspect-square h-[250px]'
        >
          <PieChart>
            <defs>
              {SEGMENTS.map((segment, index) => (
                <linearGradient
                  key={segment}
                  id={`fillPush${segment}`}
                  x1='0'
                  y1='0'
                  x2='0'
                  y2='1'
                >
                  <stop
                    offset='0%'
                    stopColor={segment === 'members' ? '#56026F' : '#430057'}
                    stopOpacity={1 - index * 0.1}
                  />
                  <stop
                    offset='100%'
                    stopColor={segment === 'members' ? '#56026F' : '#430057'}
                    stopOpacity={0.8 - index * 0.1}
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
                fill: `url(#fillPush${item.segment})`
              }))}
              dataKey='count'
              nameKey='segment'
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
                          {total.toLocaleString('de-DE')}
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
    </Card>
  );
}

