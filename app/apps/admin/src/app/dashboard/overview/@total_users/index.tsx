'use client';

import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle
} from '@/components/ui/card';
import { supabase } from '@/utils/supabase';
import { useQuery } from '@tanstack/react-query';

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

export default function TotalUsers() {
  const { data: totalUsers } = useTotalUsers();

  return (
    <Card className='@container/card'>
      <CardHeader>
        <CardDescription>Number of Users</CardDescription>
        <CardTitle className='text-2xl font-semibold tabular-nums @[250px]/card:text-3xl'>
          {totalUsers}
        </CardTitle>
        {/* <CardAction>
          <Badge variant='outline'>
            <IconTrendingUp />
            +12.5%
          </Badge>
        </CardAction> */}
      </CardHeader>
      {/* <CardFooter className='flex-col items-start gap-1.5 text-sm'>
        <div className='line-clamp-1 flex gap-2 font-medium'>
          Trending up this month <IconTrendingUp className='size-4' />
        </div>
        <div className='text-muted-foreground'>
          Visitors for the last 6 months
        </div>
      </CardFooter> */}
    </Card>
  );
}