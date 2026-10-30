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
const statusLabel: Record<QuizStatus, string> = { draft: 'Kladde', published: 'Åben', graded: 'Bedømt' };

const fmt = (iso: string) =>
  new Date(iso).toLocaleString('da-DK', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

export function QuizzesList({ quizzes }: { quizzes: QuizListItem[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);

  async function action(id: string, action: 'publish' | 'close' | 'grade' | 'regrade') {
    setBusy(id + action);
    try {
      const res = await fetch(`/api/quizzes/${id}/action`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action })
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || 'Handling mislykkedes');
      toast.success('Udført');
      router.refresh();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Fejl');
    } finally {
      setBusy(null);
    }
  }

  async function remove(id: string) {
    setBusy(id + 'delete');
    try {
      const res = await fetch(`/api/quizzes/${id}`, { method: 'DELETE' });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || 'Kunne ikke slette');
      toast.success('Slettet');
      router.refresh();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Fejl');
    } finally {
      setBusy(null);
    }
  }

  const deadlinePassed = (iso: string) => new Date(iso).getTime() <= Date.now();

  return (
    <div className='flex flex-col gap-4'>
      <div className='flex justify-end'>
        <Button asChild>
          <Link href='/dashboard/quizzes/new'>Ny quiz</Link>
        </Button>
      </div>

      {quizzes.length === 0 ? (
        <Card>
          <CardContent className='text-muted-foreground py-10 text-center text-sm'>
            Ingen quizzer endnu. Opret den første med “Ny quiz”.
          </CardContent>
        </Card>
      ) : (
        <div className='overflow-x-auto rounded-lg border'>
          <table className='w-full text-sm'>
            <thead>
              <tr className='text-muted-foreground border-b text-left'>
                <th className='p-3 font-medium'>Titel</th>
                <th className='p-3 font-medium'>Status</th>
                <th className='p-3 font-medium'>Deadline</th>
                <th className='p-3 text-right font-medium'>Spørgsmål</th>
                <th className='p-3 text-right font-medium'>Deltagere</th>
                <th className='p-3 text-right font-medium'>Handlinger</th>
              </tr>
            </thead>
            <tbody>
              {quizzes.map((q) => (
                <tr key={q.id} className='border-b last:border-0'>
                  <td className='p-3 font-medium'>
                    <Link href={`/dashboard/quizzes/${q.id}`} className='hover:underline'>
                      {q.title}
                    </Link>
                  </td>
                  <td className='p-3'>
                    <Badge variant={statusVariant[q.status]}>{statusLabel[q.status]}</Badge>
                  </td>
                  <td className='p-3 whitespace-nowrap'>{fmt(q.deadline)}</td>
                  <td className='p-3 text-right tabular-nums'>{q.questionCount}</td>
                  <td className='p-3 text-right tabular-nums'>{q.participantCount}</td>
                  <td className='p-3'>
                    <div className='flex flex-wrap justify-end gap-2'>
                      <Button size='sm' variant='outline' asChild>
                        <Link href={`/dashboard/quizzes/${q.id}`}>{q.status === 'draft' ? 'Rediger' : 'Åbn'}</Link>
                      </Button>
                      {q.status === 'published' && (
                        <>
                          <Button size='sm' variant='outline' disabled={busy !== null} onClick={() => action(q.id, 'close')}>
                            Luk nu
                          </Button>
                          <Button
                            size='sm'
                            disabled={busy !== null || !deadlinePassed(q.deadline)}
                            title={deadlinePassed(q.deadline) ? '' : 'Deadline er ikke nået endnu'}
                            onClick={() => action(q.id, 'grade')}
                          >
                            Bedøm
                          </Button>
                        </>
                      )}
                      {q.status === 'graded' && (
                        <Button size='sm' variant='outline' disabled={busy !== null} onClick={() => action(q.id, 'regrade')}>
                          Bedøm igen
                        </Button>
                      )}
                      {q.status === 'draft' && (
                        <Button size='sm' variant='destructive' disabled={busy !== null} onClick={() => remove(q.id)}>
                          Slet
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
