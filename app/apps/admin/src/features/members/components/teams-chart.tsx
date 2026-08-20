'use client';

import * as React from 'react';
import { Label, Pie, PieChart } from 'recharts';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle
} from '@/components/ui/card';
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart';
import type { ChartConfig } from '@/components/ui/chart';
import { useClubColor } from '@/hooks/use-clubs';
import type { TeamStat } from '@/lib/members';


export function TeamsChart({ teams, totalFans }: { teams: TeamStat[]; totalFans: number }) {
  const clubColor = useClubColor();

  const chartConfig = React.useMemo(() => {
    const cfg: ChartConfig = { count: { label: 'Fans' } };
    for (const t of teams) cfg[t.club] = { label: t.name };
    return cfg;
  }, [teams]);

  const data = React.useMemo(
    () =>
      teams.map((t) => ({
        club: t.club,
        name: t.name,
        count: t.count,
        fill: clubColor(t.club)
      })),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- clubColor is rebuilt each render; the club list it closes over is what matters.
    [teams, clubColor]
  );

  return (
    <Card className='@container/card'>
      <CardHeader>
        <CardTitle>Most supported teams</CardTitle>
        <CardDescription>
          Share of fans by club — {totalFans.toLocaleString('en-US')} fans have picked a team
        </CardDescription>
      </CardHeader>
      <CardContent className='flex flex-col gap-8 lg:flex-row lg:items-center'>
        <ChartContainer config={chartConfig} className='mx-auto h-[240px] w-[240px] shrink-0'>
          <PieChart>
            <ChartTooltip cursor={false} content={<ChartTooltipContent hideLabel nameKey='name' />} />
            <Pie
              data={data}
              dataKey='count'
              nameKey='name'
              innerRadius={68}
              outerRadius={108}
              paddingAngle={1.5}
              strokeWidth={2}
              stroke='var(--background)'
            >
              <Label
                content={({ viewBox }) => {
                  if (viewBox && 'cx' in viewBox && 'cy' in viewBox) {
                    return (
                      <text x={viewBox.cx} y={viewBox.cy} textAnchor='middle' dominantBaseline='middle'>
                        <tspan x={viewBox.cx} y={viewBox.cy} className='fill-foreground text-3xl font-bold'>
                          {totalFans.toLocaleString('en-US')}
                        </tspan>
                        <tspan x={viewBox.cx} y={(viewBox.cy || 0) + 24} className='fill-muted-foreground text-sm'>
                          Fans
                        </tspan>
                      </text>
                    );
                  }
                }}
              />
            </Pie>
          </PieChart>
        </ChartContainer>

        <div className='flex flex-1 flex-col gap-1'>
          {teams.slice(0, 8).map((t, i) => {
            const color = clubColor(t.club);
            return (
              <div
                key={t.club}
                className='relative flex items-center gap-3 overflow-hidden rounded-md px-2.5 py-2'
              >
                <span
                  className='absolute inset-y-0 left-0 rounded-md'
                  style={{ width: `${Math.max(t.pct * 100, 1.5)}%`, backgroundColor: color, opacity: 0.14 }}
                />
                <span className='text-muted-foreground relative w-4 text-right text-xs tabular-nums'>{i + 1}</span>
                <span className='relative h-2.5 w-2.5 shrink-0 rounded-full' style={{ backgroundColor: color }} />
                <span className='relative flex-1 truncate text-sm font-medium'>{t.name}</span>
                <span className='relative text-sm tabular-nums'>{t.count.toLocaleString('en-US')}</span>
                <span className='text-muted-foreground relative w-12 text-right text-xs tabular-nums'>
                  {(t.pct * 100).toFixed(1)}%
                </span>
              </div>
            );
          })}
          {teams.length > 8 && (
            <p className='text-muted-foreground px-2.5 pt-1 text-xs'>+{teams.length - 8} more clubs</p>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
