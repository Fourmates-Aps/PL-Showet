'use client';

import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, XAxis, YAxis } from 'recharts';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart';
import type { ChartConfig } from '@/components/ui/chart';

const PIE_COLORS = ['var(--chart-1)', 'var(--chart-2)', 'var(--chart-3)', 'var(--chart-4)', 'var(--chart-5)'];

const empty = (label: string) => (
  <p className='text-muted-foreground py-12 text-center text-sm'>{label}</p>
);

// ── Views over time (area) ────────────────────────────────
export function ViewsAreaChart({ data }: { data: { date: string; views: number }[] }) {
  const config = { views: { label: 'Afspilninger', color: 'var(--chart-1)' } } satisfies ChartConfig;
  const rows = data.map((d) => ({
    label: new Date(d.date).toLocaleDateString('da-DK', { day: 'numeric', month: 'short' }),
    views: d.views
  }));
  return (
    <Card className='@container/card'>
      <CardHeader>
        <CardTitle>Afspilninger over tid</CardTitle>
        <CardDescription>Daglige afspilninger i perioden</CardDescription>
      </CardHeader>
      <CardContent>
        {rows.length === 0 ? (
          empty('Ingen afspilningsdata i perioden.')
        ) : (
          <ChartContainer config={config} className='h-[260px] w-full'>
            <AreaChart data={rows} margin={{ left: 4, right: 4, top: 8 }}>
              <CartesianGrid vertical={false} />
              <XAxis dataKey='label' tickLine={false} axisLine={false} tickMargin={8} minTickGap={24} />
              <YAxis tickLine={false} axisLine={false} width={32} allowDecimals={false} />
              <ChartTooltip cursor={false} content={<ChartTooltipContent />} />
              <Area dataKey='views' type='monotone' fill='var(--chart-1)' fillOpacity={0.18} stroke='var(--chart-1)' strokeWidth={2} />
            </AreaChart>
          </ChartContainer>
        )}
      </CardContent>
    </Card>
  );
}

// ── Generic donut (audio/video, member/free) ──────────────
export function SharePie({
  title,
  description,
  data,
  valueKey = 'value'
}: {
  title: string;
  description: string;
  data: { label: string; value: number }[];
  valueKey?: string;
}) {
  const config = Object.fromEntries(
    data.map((d, i) => [d.label, { label: d.label, color: PIE_COLORS[i % PIE_COLORS.length] }])
  ) satisfies ChartConfig;
  const total = data.reduce((s, d) => s + d.value, 0);
  return (
    <Card className='@container/card'>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        {total === 0 ? (
          empty('Ingen data endnu.')
        ) : (
          <ChartContainer config={config} className='mx-auto h-[240px] w-full max-w-[280px]'>
            <PieChart>
              <ChartTooltip content={<ChartTooltipContent nameKey='label' />} />
              <Pie data={data} dataKey={valueKey} nameKey='label' innerRadius={55} strokeWidth={2}>
                {data.map((_, i) => (
                  <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                ))}
              </Pie>
            </PieChart>
          </ChartContainer>
        )}
      </CardContent>
    </Card>
  );
}

// ── Horizontal-ish bar for collections / cadence ──────────
export function CountBar({
  title,
  description,
  data,
  color = 'var(--chart-2)'
}: {
  title: string;
  description: string;
  data: { label: string; count: number }[];
  color?: string;
}) {
  const config = { count: { label: 'Afsnit', color } } satisfies ChartConfig;
  return (
    <Card className='@container/card'>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        {data.length === 0 ? (
          empty('Ingen data endnu.')
        ) : (
          <ChartContainer config={config} className='h-[280px] w-full'>
            <BarChart data={data} margin={{ left: 4, right: 4, top: 8 }}>
              <CartesianGrid vertical={false} />
              <XAxis dataKey='label' tickLine={false} axisLine={false} tickMargin={8} angle={-20} textAnchor='end' height={56} interval={0} />
              <YAxis tickLine={false} axisLine={false} width={32} allowDecimals={false} />
              <ChartTooltip cursor={false} content={<ChartTooltipContent />} />
              <Bar dataKey='count' fill={color} radius={[6, 6, 0, 0]} maxBarSize={56} />
            </BarChart>
          </ChartContainer>
        )}
      </CardContent>
    </Card>
  );
}
