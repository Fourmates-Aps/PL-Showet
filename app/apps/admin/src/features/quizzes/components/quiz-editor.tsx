'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { IconCheck, IconPlus, IconTrash } from '@tabler/icons-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import type { QuizEdit } from '@/lib/quizzes';

type Opt = { label: string; is_correct: boolean };
type Q = { prompt: string; options: Opt[] };

const toLocal = (iso?: string | null) => {
  if (!iso) return '';
  const d = new Date(iso);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
};

const blankQuestion = (): Q => ({
  prompt: '',
  options: [
    { label: '', is_correct: true },
    { label: '', is_correct: false }
  ]
});

export function QuizEditor({ initial }: { initial: QuizEdit | null }) {
  const router = useRouter();
  const readOnly = !!initial && initial.status !== 'draft';

  const [title, setTitle] = useState(initial?.title ?? '');
  const [description, setDescription] = useState(initial?.description ?? '');
  const [startsAt, setStartsAt] = useState(toLocal(initial?.starts_at) || toLocal(new Date().toISOString()));
  const [deadline, setDeadline] = useState(toLocal(initial?.deadline));
  const [questions, setQuestions] = useState<Q[]>(
    initial?.questions.map((q) => ({ prompt: q.prompt, options: q.options.map((o) => ({ label: o.label, is_correct: o.is_correct })) })) ?? [
      blankQuestion()
    ]
  );
  const [busy, setBusy] = useState(false);

  const mutate = (fn: (qs: Q[]) => Q[]) => setQuestions((qs) => fn(structuredClone(qs)));

  async function save(publishAfter: boolean) {
    setBusy(true);
    try {
      if (!startsAt || !deadline) throw new Error('Angiv start og deadline');
      const payload = {
        id: initial?.id ?? null,
        title,
        description: description || null,
        image: null,
        starts_at: new Date(startsAt).toISOString(),
        deadline: new Date(deadline).toISOString(),
        questions: questions.map((q, qi) => ({
          prompt: q.prompt,
          order_index: qi,
          options: q.options.map((o, oi) => ({ label: o.label, order_index: oi, is_correct: o.is_correct }))
        }))
      };
      const res = await fetch('/api/quizzes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || 'Kunne ikke gemme');
      const id = json.data.id as string;

      if (publishAfter) {
        const r2 = await fetch(`/api/quizzes/${id}/action`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'publish' })
        });
        const j2 = await r2.json().catch(() => ({}));
        if (!r2.ok) throw new Error(j2.error || 'Kunne ikke udgive');
        toast.success('Quiz udgivet');
      } else {
        toast.success('Gemt som kladde');
      }
      router.push('/dashboard/quizzes');
      router.refresh();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Fejl');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className='flex flex-col gap-5'>
      {readOnly && (
        <Card className='border-dashed'>
          <CardContent className='text-muted-foreground flex items-center gap-2 py-3 text-sm'>
            <Badge variant='secondary'>{initial!.status === 'graded' ? 'Bedømt' : 'Åben'}</Badge>
            Denne quiz er udgivet og kan ikke redigeres (indholdet er låst for at beskytte besvarelser).
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle className='text-base'>Quiz</CardTitle>
        </CardHeader>
        <CardContent className='space-y-4'>
          <div className='space-y-2'>
            <Label>Titel</Label>
            <Input value={title} disabled={readOnly} onChange={(e) => setTitle(e.target.value)} placeholder='fx. Ugens PL-quiz' />
          </div>
          <div className='space-y-2'>
            <Label>Beskrivelse</Label>
            <Textarea value={description} disabled={readOnly} rows={2} onChange={(e) => setDescription(e.target.value)} />
          </div>
          <div className='grid grid-cols-1 gap-4 sm:grid-cols-2'>
            <div className='space-y-2'>
              <Label>Starter</Label>
              <Input type='datetime-local' value={startsAt} disabled={readOnly} onChange={(e) => setStartsAt(e.target.value)} />
            </div>
            <div className='space-y-2'>
              <Label>Deadline</Label>
              <Input type='datetime-local' value={deadline} disabled={readOnly} onChange={(e) => setDeadline(e.target.value)} />
            </div>
          </div>
        </CardContent>
      </Card>

      {questions.map((q, qi) => (
        <Card key={qi}>
          <CardHeader className='flex flex-row items-center justify-between space-y-0'>
            <CardTitle className='text-base'>Spørgsmål {qi + 1}</CardTitle>
            {!readOnly && questions.length > 1 && (
              <Button size='sm' variant='ghost' onClick={() => mutate((qs) => qs.filter((_, i) => i !== qi))}>
                <IconTrash className='h-4 w-4' />
              </Button>
            )}
          </CardHeader>
          <CardContent className='space-y-3'>
            <Input
              value={q.prompt}
              disabled={readOnly}
              placeholder='Spørgsmålstekst'
              onChange={(e) => mutate((qs) => ((qs[qi].prompt = e.target.value), qs))}
            />
            <div className='space-y-2'>
              {q.options.map((o, oi) => (
                <div key={oi} className='flex items-center gap-2'>
                  <button
                    type='button'
                    disabled={readOnly}
                    title='Marker som korrekt'
                    onClick={() => mutate((qs) => (qs[qi].options.forEach((x, i) => (x.is_correct = i === oi)), qs))}
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border ${
                      o.is_correct ? 'border-primary bg-primary text-primary-foreground' : 'border-input'
                    }`}
                  >
                    {o.is_correct ? <IconCheck className='h-4 w-4' /> : null}
                  </button>
                  <Input
                    value={o.label}
                    disabled={readOnly}
                    placeholder={`Svarmulighed ${oi + 1}`}
                    onChange={(e) => mutate((qs) => ((qs[qi].options[oi].label = e.target.value), qs))}
                  />
                  {!readOnly && q.options.length > 2 && (
                    <Button
                      size='sm'
                      variant='ghost'
                      onClick={() => mutate((qs) => ((qs[qi].options = qs[qi].options.filter((_, i) => i !== oi)), qs))}
                    >
                      <IconTrash className='h-4 w-4' />
                    </Button>
                  )}
                </div>
              ))}
              {!readOnly && q.options.length < 6 && (
                <Button
                  size='sm'
                  variant='outline'
                  onClick={() => mutate((qs) => (qs[qi].options.push({ label: '', is_correct: false }), qs))}
                >
                  <IconPlus className='mr-1 h-4 w-4' /> Tilføj svar
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      ))}

      {!readOnly && (
        <>
          <Button variant='outline' onClick={() => mutate((qs) => [...qs, blankQuestion()])}>
            <IconPlus className='mr-1 h-4 w-4' /> Tilføj spørgsmål
          </Button>
          <Separator />
          <div className='flex flex-wrap gap-3'>
            <Button variant='outline' disabled={busy} onClick={() => save(false)}>
              Gem kladde
            </Button>
            <Button disabled={busy} onClick={() => save(true)}>
              Gem & udgiv
            </Button>
            <Button variant='ghost' disabled={busy} onClick={() => router.push('/dashboard/quizzes')}>
              Annuller
            </Button>
          </div>
        </>
      )}
    </div>
  );
}
