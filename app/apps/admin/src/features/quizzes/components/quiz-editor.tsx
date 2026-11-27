'use client';

import { useState, type ChangeEvent } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { IconCheck, IconLoader2, IconPhotoUp, IconPlus, IconTrash, IconX } from '@tabler/icons-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Separator } from '@/components/ui/separator';
import type { QuizEdit } from '@/lib/quizzes';

type Opt = { label: string; is_correct: boolean };
type Q = { prompt: string; time_limit_seconds: number; options: Opt[] };

const toLocal = (iso?: string | null) => {
  if (!iso) return '';
  const d = new Date(iso);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
};

const blankQuestion = (): Q => ({
  prompt: '',
  time_limit_seconds: 30,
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
  const [image, setImage] = useState(initial?.image ?? '');
  const [uploading, setUploading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [startsAt, setStartsAt] = useState(toLocal(initial?.starts_at) || toLocal(new Date().toISOString()));
  const [deadline, setDeadline] = useState(toLocal(initial?.deadline));
  const [questions, setQuestions] = useState<Q[]>(
    initial?.questions.map((q) => ({
      prompt: q.prompt,
      time_limit_seconds: q.time_limit_seconds ?? 30,
      options: q.options.map((o) => ({ label: o.label, is_correct: o.is_correct }))
    })) ?? [blankQuestion()]
  );
  const [busy, setBusy] = useState(false);

  async function uploadFile(file: File) {
    if (!file.type.startsWith('image/')) {
      toast.error('The file must be an image');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Image must be 5 MB or smaller');
      return;
    }
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await fetch('/api/quizzes/upload', { method: 'POST', body: fd });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || 'Upload failed');
      setImage(json.data.url as string);
      toast.success('Image uploaded');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setUploading(false);
    }
  }

  function onImage(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) void uploadFile(file);
    e.target.value = '';
  }

  /* Off by default: a push reaches every opted-in member and cannot be taken
     back, so sending one is a deliberate tick rather than a side effect of
     hitting publish. */
  const [notify, setNotify] = useState(false);

  const mutate = (fn: (qs: Q[]) => Q[]) => setQuestions((qs) => fn(structuredClone(qs)));
  const totalSeconds = questions.reduce((s, q) => s + (q.time_limit_seconds || 0), 0);

  async function save(publishAfter: boolean) {
    setBusy(true);
    try {
      if (!startsAt || !deadline) throw new Error('Set the opens and closes times');
      if (!image) throw new Error('Add an image to the quiz');
      const payload = {
        id: initial?.id ?? null,
        title,
        description: description || null,
        image,
        starts_at: new Date(startsAt).toISOString(),
        deadline: new Date(deadline).toISOString(),
        questions: questions.map((q, qi) => ({
          prompt: q.prompt,
          order_index: qi,
          time_limit_seconds: q.time_limit_seconds,
          options: q.options.map((o, oi) => ({ label: o.label, order_index: oi, is_correct: o.is_correct }))
        }))
      };
      const res = await fetch('/api/quizzes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || 'Could not save');
      const id = json.data.id as string;

      if (publishAfter) {
        const r2 = await fetch(`/api/quizzes/${id}/action`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'publish', notify })
        });
        const j2 = await r2.json().catch(() => ({}));
        if (!r2.ok) throw new Error(j2.error || 'Could not publish');
        toast.success(notify ? 'Quiz published — notification sent' : 'Quiz published — no notification sent');
      } else {
        toast.success('Saved as draft');
      }
      router.push('/dashboard/quizzes');
      router.refresh();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Error');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className='flex flex-col gap-5'>
      {/* Live preview — how the quiz intro looks in the app, updates as you type. */}
      <Card>
        <CardHeader>
          <CardTitle className='text-base'>Preview</CardTitle>
        </CardHeader>
        <CardContent>
          <div className='mx-auto w-full max-w-md overflow-hidden rounded-2xl border border-white/10 bg-[#0E0A16] p-4'>
            {image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={image} alt='' className='mb-4 h-44 w-full rounded-xl object-cover' />
            ) : (
              <div className='mb-4 flex h-44 w-full items-center justify-center rounded-xl bg-white/5 text-sm text-white/30'>
                No image yet
              </div>
            )}
            <div className='text-2xl font-bold text-white'>{title || 'Quiz title'}</div>
            {description && <div className='mt-1 text-sm leading-relaxed text-white/60'>{description}</div>}
            <div className='mt-4 rounded-xl bg-white/5 px-4 py-3 text-sm text-white/70'>
              {questions.length} {questions.length === 1 ? 'question' : 'questions'} · each on its own countdown ·{' '}
              {Math.floor(totalSeconds / 60)}m {totalSeconds % 60}s total
            </div>
            <div className='mt-4 rounded-xl bg-[#F2C94C] py-3 text-center text-sm font-bold text-[#0E0A16]'>Start quiz</div>
          </div>
        </CardContent>
      </Card>

      {readOnly && (
        <Card className='border-dashed'>
          <CardContent className='text-muted-foreground flex items-center gap-2 py-3 text-sm'>
            <Badge variant='secondary'>{initial!.status === 'graded' ? 'Closed' : 'Live'}</Badge>
            This quiz is live and can’t be edited — its content is locked to protect players’ answers.
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle className='text-base'>Quiz</CardTitle>
        </CardHeader>
        <CardContent className='space-y-4'>
          <div className='space-y-2'>
            <Label>Title</Label>
            <Input value={title} disabled={readOnly} onChange={(e) => setTitle(e.target.value)} placeholder='e.g. This week’s PL quiz' />
          </div>
          <div className='space-y-2'>
            <Label>Description</Label>
            <Textarea value={description} disabled={readOnly} rows={2} onChange={(e) => setDescription(e.target.value)} />
          </div>
          <div className='space-y-2'>
            <Label>Image (required)</Label>
            {image ? (
              <div className='group relative overflow-hidden rounded-lg border'>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={image} alt='Quiz image' className='h-48 w-full object-cover' />
                {!readOnly && (
                  <div className='absolute inset-0 flex items-center justify-center gap-2 bg-black/50 opacity-0 transition-opacity group-hover:opacity-100'>
                    <label className='bg-background text-foreground inline-flex cursor-pointer items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium'>
                      <IconPhotoUp className='h-4 w-4' /> Change
                      <input type='file' accept='image/*' className='hidden' disabled={uploading} onChange={onImage} />
                    </label>
                    <button
                      type='button'
                      onClick={() => setImage('')}
                      className='bg-background text-destructive inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium'
                    >
                      <IconX className='h-4 w-4' /> Remove
                    </button>
                  </div>
                )}
              </div>
            ) : readOnly ? null : uploading ? (
              <div className='border-input text-muted-foreground flex h-40 flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed text-sm'>
                <IconLoader2 className='h-6 w-6 animate-spin' /> Uploading…
              </div>
            ) : (
              <label
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOver(true);
                }}
                onDragLeave={() => setDragOver(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragOver(false);
                  const f = e.dataTransfer.files?.[0];
                  if (f) void uploadFile(f);
                }}
                className={`flex h-40 cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed px-4 text-center transition-colors ${
                  dragOver ? 'border-primary bg-primary/5' : 'border-input hover:bg-muted/40'
                }`}
              >
                <IconPhotoUp className='text-muted-foreground h-7 w-7' />
                <div className='text-sm'>
                  <span className='text-primary font-medium'>Click to upload</span> or drag and drop
                </div>
                <p className='text-muted-foreground text-xs'>PNG, JPG or WebP · up to 5 MB</p>
                <input type='file' accept='image/*' className='hidden' disabled={uploading} onChange={onImage} />
              </label>
            )}
          </div>
          <div className='grid grid-cols-1 gap-4 sm:grid-cols-2'>
            <div className='space-y-2'>
              <Label>Opens</Label>
              <Input type='datetime-local' value={startsAt} disabled={readOnly} onChange={(e) => setStartsAt(e.target.value)} />
            </div>
            <div className='space-y-2'>
              <Label>Closes</Label>
              <Input type='datetime-local' value={deadline} disabled={readOnly} onChange={(e) => setDeadline(e.target.value)} />
            </div>
          </div>
          <p className='text-muted-foreground text-xs'>
            Players can start the quiz between these times. Inside their session, each question runs on its own countdown.
          </p>
        </CardContent>
      </Card>

      {questions.map((q, qi) => (
        <Card key={qi}>
          <CardHeader className='flex flex-row items-center justify-between space-y-0'>
            <CardTitle className='text-base'>Question {qi + 1}</CardTitle>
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
              placeholder='Question text'
              onChange={(e) => mutate((qs) => ((qs[qi].prompt = e.target.value), qs))}
            />
            <div className='space-y-1.5'>
              <Label className='text-sm'>Time to answer</Label>
              <div className='flex flex-wrap items-center gap-2'>
                {[15, 30, 45, 60].map((s) => (
                  <Button
                    key={s}
                    type='button'
                    size='sm'
                    disabled={readOnly}
                    variant={q.time_limit_seconds === s ? 'default' : 'outline'}
                    onClick={() => mutate((qs) => ((qs[qi].time_limit_seconds = s), qs))}
                  >
                    {s}s
                  </Button>
                ))}
                <div className='flex items-center gap-1.5'>
                  <Input
                    type='number'
                    min={10}
                    max={120}
                    className='w-20'
                    disabled={readOnly}
                    value={q.time_limit_seconds}
                    onChange={(e) =>
                      mutate((qs) => ((qs[qi].time_limit_seconds = Math.max(10, Math.min(120, Number(e.target.value) || 30))), qs))
                    }
                  />
                  <span className='text-muted-foreground text-sm'>sec</span>
                </div>
              </div>
            </div>
            <div className='space-y-2'>
              {q.options.map((o, oi) => (
                <div key={oi} className='flex items-center gap-2'>
                  <button
                    type='button'
                    disabled={readOnly}
                    title='Mark as correct'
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
                    placeholder={`Answer ${oi + 1}`}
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
                  <IconPlus className='mr-1 h-4 w-4' /> Add answer
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      ))}

      {!readOnly && (
        <>
          <Button variant='outline' onClick={() => mutate((qs) => [...qs, blankQuestion()])}>
            <IconPlus className='mr-1 h-4 w-4' /> Add question
          </Button>
          <Separator />
          <div className='flex flex-wrap items-center justify-between gap-3'>
            <p className='text-muted-foreground text-sm'>
              {questions.length} {questions.length === 1 ? 'question' : 'questions'} · {Math.floor(totalSeconds / 60)}m{' '}
              {totalSeconds % 60}s total play time
            </p>
            {/* The client asked to be able to put a quiz live without pushing it
                to every member. Unticked by default: ticking this is what sends
                the "new quiz is live" notification, and only on publish. */}
            <label className='mb-3 flex cursor-pointer items-start gap-3'>
              <Checkbox checked={notify} onCheckedChange={(v) => setNotify(v === true)} disabled={busy} />
              <span className='text-sm font-medium leading-none'>
                Send notification to members
                <span className='text-muted-foreground block pt-1 text-xs font-normal'>
                  Only applies when publishing. Leave unticked to put the quiz live quietly.
                </span>
              </span>
            </label>
            <div className='flex flex-wrap gap-3'>
              <Button variant='ghost' disabled={busy} onClick={() => router.push('/dashboard/quizzes')}>
                Cancel
              </Button>
              <Button variant='outline' disabled={busy} onClick={() => save(false)}>
                Save draft
              </Button>
              <Button disabled={busy} onClick={() => save(true)}>
                Save &amp; publish
              </Button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
