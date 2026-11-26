import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { IconArrowLeft } from '@tabler/icons-react';
import PageContainer from '@/components/layout/page-container';
import { Heading } from '@/components/ui/heading';
import { Separator } from '@/components/ui/separator';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { isAdmin } from '@/lib/adminAuth';
import { getQuizResults } from '@/lib/quizzes';

export const metadata = { title: 'Dashboard: Quiz results' };

function Stat({ value, label, sub }: { value: string | number; label: string; sub?: string }) {
  return (
    <Card>
      <CardContent className='pt-6'>
        <div className='text-3xl font-bold tabular-nums'>{value}</div>
        <div className='text-muted-foreground mt-1 text-sm'>{label}</div>
        {sub && <div className='text-muted-foreground text-xs'>{sub}</div>}
      </CardContent>
    </Card>
  );
}

function Bar({ pct, tone }: { pct: number; tone: 'good' | 'bad' }) {
  return (
    <div className='bg-muted h-2 w-24 overflow-hidden rounded-full'>
      <div
        className={`h-full rounded-full ${tone === 'good' ? 'bg-emerald-500' : 'bg-rose-500'}`}
        style={{ width: `${Math.min(100, Math.max(0, pct))}%` }}
      />
    </div>
  );
}

export default async function QuizResultsPage({ params }: { params: Promise<{ id: string }> }) {
  if (!(await isAdmin())) redirect('/dashboard/overview');
  const { id } = await params;
  const r = await getQuizResults(id);
  if (!r) notFound();

  const completionPct = r.participants ? Math.round((r.completed / r.participants) * 100) : 0;
  const totalCorrect = r.questionStats.reduce((s, q) => s + q.correct, 0);
  const totalAnswered = r.questionStats.reduce((s, q) => s + q.answered, 0);
  const overallPct = totalAnswered ? Math.round((totalCorrect / totalAnswered) * 100) : 0;

  return (
    <PageContainer scrollable>
      <div className='flex w-full flex-col space-y-4'>
        <Button variant='ghost' size='sm' className='w-fit' asChild>
          <Link href='/dashboard/quizzes'>
            <IconArrowLeft className='mr-1 h-4 w-4' /> Quizzes
          </Link>
        </Button>
        <Heading title={r.title} description='Quiz results — participation and per-question breakdown.' />
        <Separator />

        {/* Summary */}
        <div className='grid grid-cols-2 gap-4 lg:grid-cols-4'>
          <Stat value={r.participants} label='Participants' sub='answered ≥ 1 question' />
          <Stat value={r.completed} label='Completed' sub={`${completionPct}% of participants`} />
          <Stat value={r.questionCount} label='Questions' />
          <Stat value={`${overallPct}%`} label='Correct answers' sub={`${totalCorrect} of ${totalAnswered} answered`} />
        </div>

        {/* Per-question breakdown */}
        <Card>
          <CardHeader>
            <CardTitle className='text-base'>Questions</CardTitle>
          </CardHeader>
          <CardContent>
            {r.questionStats.length === 0 ? (
              <p className='text-muted-foreground text-sm'>No questions.</p>
            ) : (
              <div className='overflow-x-auto'>
                <table className='w-full text-sm'>
                  <thead>
                    <tr className='text-muted-foreground border-b text-left'>
                      <th className='p-2 font-medium'>#</th>
                      <th className='p-2 font-medium'>Question</th>
                      <th className='p-2 text-right font-medium'>Reached</th>
                      <th className='p-2 text-right font-medium'>Answered</th>
                      <th className='p-2 text-right font-medium text-emerald-500'>Correct</th>
                      <th className='p-2 text-right font-medium text-rose-500'>Wrong</th>
                      <th className='p-2 text-right font-medium'>No answer</th>
                      <th className='p-2 font-medium'>Correct %</th>
                    </tr>
                  </thead>
                  <tbody>
                    {r.questionStats.map((q, i) => (
                      <tr key={i} className='border-b last:border-0'>
                        <td className='text-muted-foreground p-2 tabular-nums'>{i + 1}</td>
                        <td className='max-w-sm p-2'>
                          <span className='line-clamp-2'>{q.prompt || <em className='text-muted-foreground'>Untitled</em>}</span>
                        </td>
                        <td className='p-2 text-right tabular-nums'>{q.reached}</td>
                        <td className='p-2 text-right tabular-nums'>{q.answered}</td>
                        <td className='p-2 text-right font-medium text-emerald-500 tabular-nums'>{q.correct}</td>
                        <td className='p-2 text-right font-medium text-rose-500 tabular-nums'>{q.wrong}</td>
                        <td className='text-muted-foreground p-2 text-right tabular-nums'>{q.noAnswer}</td>
                        <td className='p-2'>
                          <div className='flex items-center gap-2'>
                            <Bar pct={q.correctPct} tone={q.correctPct >= 50 ? 'good' : 'bad'} />
                            <span className='tabular-nums'>{q.correctPct}%</span>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Leaderboard */}
        <Card>
          <CardHeader>
            <CardTitle className='text-base'>Leaderboard</CardTitle>
          </CardHeader>
          <CardContent>
            {r.leaderboard.length === 0 ? (
              <p className='text-muted-foreground text-sm'>No players yet.</p>
            ) : (
              <div className='overflow-x-auto'>
                <table className='w-full text-sm'>
                  <thead>
                    <tr className='text-muted-foreground border-b text-left'>
                      <th className='p-2 font-medium'>#</th>
                      <th className='p-2 font-medium'>Player</th>
                      <th className='p-2 text-right font-medium'>Points</th>
                      <th className='p-2 text-right font-medium'>Correct</th>
                    </tr>
                  </thead>
                  <tbody>
                    {r.leaderboard.map((p, i) => (
                      <tr key={p.user_id} className='border-b last:border-0'>
                        <td className='text-muted-foreground p-2 tabular-nums'>{i + 1}</td>
                        <td className='p-2'>{p.name ?? <span className='text-muted-foreground'>Anonymous</span>}</td>
                        <td className='p-2 text-right font-medium tabular-nums'>{p.points}</td>
                        <td className='text-muted-foreground p-2 text-right tabular-nums'>
                          {p.correct_count}/{p.total_questions}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </PageContainer>
  );
}
