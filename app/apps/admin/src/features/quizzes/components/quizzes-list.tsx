'use client';

import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import type { QuizListItem, QuizStatus } from '@/lib/quizzes';

const statusVariant: Record<QuizStatus, 'secondary' | 'default' | 'outline'> = {
  draft: 'outline',
  published: 'default',
  graded: 'secondary'
};
const statusLabel: Record<QuizStatus, string> = { draft: 'Draft', published: 'Live', graded: 'Closed' };

const fmt = (iso: string) =>
  new Date(iso).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

export function QuizzesList({ quizzes }: { quizzes: QuizListItem[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);

  async function action(id: string, action: 'publish' | 'close') {
    setBusy(id + action);
    try {
      const res = await fetch(`/api/quizzes/${id}/action`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action })
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || 'Action failed');
      toast.success(action === 'close' ? 'Quiz closed' : 'Quiz published');
      router.refresh();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Error');
    } finally {
      setBusy(null);
    }
  }

  async function remove(id: string) {
    setBusy(id + 'delete');
    try {
      const res = await fetch(`/api/quizzes/${id}`, { method: 'DELETE' });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || 'Could not delete');
      toast.success('Deleted');
      router.refresh();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Error');
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className='flex flex-col gap-4'>
      <div className='flex items-center justify-between'>
        <p className='text-muted-foreground text-sm'>
          {quizzes.length} {quizzes.length === 1 ? 'quiz' : 'quizzes'}
        </p>
        <Button asChild>
          <Link href='/dashboard/quizzes/new'>New quiz</Link>
        </Button>
      </div>

      {quizzes.length === 0 ? (
        <Card>
          <CardContent className='text-muted-foreground flex flex-col items-center gap-3 py-14 text-center text-sm'>
            <p>No quizzes yet.</p>
            <Button asChild size='sm'>
              <Link href='/dashboard/quizzes/new'>Create your first quiz</Link>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className='overflow-x-auto rounded-lg border'>
          <table className='w-full text-sm'>
            <thead>
              <tr className='text-muted-foreground border-b text-left'>
                <th className='p-3 font-medium'>Quiz</th>
                <th className='p-3 font-medium'>Status</th>
                <th className='p-3 font-medium'>Closes</th>
                <th className='p-3 text-right font-medium'>Questions</th>
                <th className='p-3 text-right font-medium'>Players</th>
                <th className='p-3 text-right font-medium'>Actions</th>
              </tr>
            </thead>
            <tbody>
              {quizzes.map((q) => (
                <tr key={q.id} className='hover:bg-muted/40 border-b transition-colors last:border-0'>
                  <td className='p-3'>
                    <Link href={`/dashboard/quizzes/${q.id}`} className='flex items-center gap-3 font-medium hover:underline'>
                      {q.image ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={q.image} alt='' className='h-10 w-14 shrink-0 rounded-md border object-cover' />
                      ) : (
                        <span className='bg-muted h-10 w-14 shrink-0 rounded-md border' />
                      )}
                      <span className='line-clamp-2'>{q.title}</span>
                    </Link>
                  </td>
                  <td className='p-3'>
                    <Badge variant={statusVariant[q.status]}>{statusLabel[q.status]}</Badge>
                  </td>
                  <td className='text-muted-foreground p-3 whitespace-nowrap'>{fmt(q.deadline)}</td>
                  <td className='p-3 text-right tabular-nums'>{q.questionCount}</td>
                  <td className='p-3 text-right tabular-nums'>{q.participantCount}</td>
                  <td className='p-3'>
                    <div className='flex flex-wrap justify-end gap-2'>
                      <Button size='sm' variant='outline' asChild>
                        <Link href={`/dashboard/quizzes/${q.id}`}>{q.status === 'draft' ? 'Edit' : 'Open'}</Link>
                      </Button>
                      {q.status !== 'draft' && (
                        <Button size='sm' variant='outline' asChild>
                          <Link href={`/dashboard/quizzes/${q.id}/results`}>Stats</Link>
                        </Button>
                      )}
                      {q.status === 'published' && (
                        <Button size='sm' variant='outline' disabled={busy !== null} onClick={() => action(q.id, 'close')}>
                          Close now
                        </Button>
                      )}
                      {q.status === 'draft' && (
                        <Button size='sm' variant='destructive' disabled={busy !== null} onClick={() => remove(q.id)}>
                          Delete
                        </Button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
