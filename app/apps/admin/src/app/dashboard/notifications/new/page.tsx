'use client';

import PageContainer from '@/components/layout/page-container';
import { Heading } from '@/components/ui/heading';
import { Separator } from '@/components/ui/separator';
import { Button } from '@/components/ui/button';
import { Modal } from '@/components/ui/modal';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger
} from '@/components/ui/collapsible';
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { toast } from 'sonner';
import { ChevronDown } from 'lucide-react';
import { publicClubSchema } from 'auth/supabase/database.schemas';

type ClubCode = z.infer<typeof publicClubSchema>;

const clubOptions: ClubCode[] = [
  'ARS', 'AVL', 'BOU', 'BRE', 'BHA', 'BUR', 'CHE', 'CRY', 'EVE', 'FUL',
  'IPS', 'LEE', 'LEI', 'LIV', 'LUT', 'MCI', 'MUN', 'NEW', 'NFO', 'SHU',
  'SOU', 'STO', 'SUN', 'TOT', 'WAT', 'WHU', 'WOL'
];

const TITLE_MAX = 25;
const BODY_MAX = 120;

const audienceLabels: Record<string, string> = {
  all: 'All users',
  paid: 'Paid members',
  free: 'Free users'
};

const typeLabels: Record<string, string> = {
  new_episode: 'New episode',
  promotional: 'Promotional',
  'any-user': 'Everyone'
};

const schema = z.object({
  type: z.union([z.literal('new_episode'), z.literal('promotional'), z.literal('any-user')]),
  audience: z.union([z.literal('all'), z.literal('paid'), z.literal('free')]).default('all'),
  title: z.string().min(1, 'Title is required').max(TITLE_MAX, `Max ${TITLE_MAX} characters`),
  body: z.string().min(1, 'Body is required').max(BODY_MAX, `Max ${BODY_MAX} characters`),
  data: z.string().optional().default(''), // JSON string; parsed before submit
  club: z.union([publicClubSchema, z.literal('any-club')]).optional().default('any-club')
});

type FormValues = z.input<typeof schema>;

/** Plain-language description of who a given set of filters will reach. */
function recipientSummary(values: Partial<FormValues>) {
  const parts: string[] = [audienceLabels[values.audience ?? 'all']];
  if (values.club && values.club !== 'any-club') parts.push(`${values.club} fans`);
  if (values.type && values.type !== 'any-user') parts.push(`who enabled “${typeLabels[values.type]}”`);
  else parts.push('on every device (ignores settings)');
  return parts.join(' · ');
}

export default function NewNotificationPage() {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [advancedOpen, setAdvancedOpen] = useState(false);

  const form = useForm<FormValues, any, FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      type: 'new_episode',
      audience: 'all',
      club: 'any-club',
      title: '',
      body: '',
      data: ''
    }
  });

  const values = form.watch();

  async function onSubmit(values: FormValues) {
    setSubmitting(true);
    try {
      let parsedData: Record<string, unknown> = {};
      if (values.data && values.data.trim().length > 0) {
        try {
          parsedData = JSON.parse(values.data);
        } catch {
          toast.error('Invalid JSON in data field');
          setSubmitting(false);
          return;
        }
      }

      const res = await fetch('/api/notifications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: values.title,
          body: values.body,
          data: parsedData,
          audience: values.audience,
          ...(values.type === 'any-user' ? {} : { type: values.type }),
          ...(values.club === 'any-club' ? {} : { club: values.club })
        })
      });

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.error || 'Failed to send notification');
      }

      toast.success('Notification sent');
      router.push('/dashboard/notifications');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Something went wrong';
      toast.error(message);
    } finally {
      setSubmitting(false);
      setConfirmOpen(false);
    }
  }

  function openConfirm() {
    form.handleSubmit(() => setConfirmOpen(true))();
  }

  function confirmSend() {
    form.handleSubmit(onSubmit)();
  }

  const titleLen = (values.title ?? '').length;
  const bodyLen = (values.body ?? '').length;

  return (
    <PageContainer scrollable>
      <div className='mx-auto w-full max-w-5xl space-y-6'>
        <Heading
          title='Send notification'
          description='Compose a push notification and choose exactly who receives it.'
        />
        <Separator />

        <Form {...form}>
          <form
            onSubmit={form.handleSubmit(() => setConfirmOpen(true))}
            className='grid grid-cols-1 gap-6 lg:grid-cols-5'
          >
            {/* ---- Left: the form ---- */}
            <div className='space-y-6 lg:col-span-3'>
              {/* Audience */}
              <Card>
                <CardHeader>
                  <CardTitle className='text-base'>1. Who receives it</CardTitle>
                </CardHeader>
                <CardContent className='space-y-5'>
                  <FormField
                    control={form.control}
                    name='audience'
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Membership</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder='Select audience' />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value='all'>All users</SelectItem>
                            <SelectItem value='paid'>Paid — members &amp; legacy</SelectItem>
                            <SelectItem value='free'>Free — non-members</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormDescription>
                          “Paid” covers both app-store members and legacy Frisbii subscribers.
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name='club'
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Club filter</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value ?? 'any-club'}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder='Fans of any club' />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value='any-club'>Fans of any club</SelectItem>
                            {clubOptions.map((club) => (
                              <SelectItem key={club} value={club}>
                                {club}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormDescription>Optional — narrow to fans of one club.</FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name='type'
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Notification setting</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder='Select setting' />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value='new_episode'>New episode</SelectItem>
                            <SelectItem value='promotional'>Promotional</SelectItem>
                            <SelectItem value='any-user'>Everyone — ignore settings</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormDescription>
                          Only reaches users who enabled this setting. “Everyone” bypasses their
                          choice — use sparingly.
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </CardContent>
              </Card>

              {/* Message */}
              <Card>
                <CardHeader>
                  <CardTitle className='text-base'>2. Message</CardTitle>
                </CardHeader>
                <CardContent className='space-y-5'>
                  <FormField
                    control={form.control}
                    name='title'
                    render={({ field }) => (
                      <FormItem>
                        <div className='flex items-center justify-between'>
                          <FormLabel>Title</FormLabel>
                          <span
                            className={`text-xs ${titleLen > TITLE_MAX ? 'text-destructive' : 'text-muted-foreground'}`}
                          >
                            {titleLen}/{TITLE_MAX}
                          </span>
                        </div>
                        <FormControl>
                          <Input maxLength={TITLE_MAX} placeholder='e.g. Nyt afsnit er landet 🎙️' {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name='body'
                    render={({ field }) => (
                      <FormItem>
                        <div className='flex items-center justify-between'>
                          <FormLabel>Body</FormLabel>
                          <span
                            className={`text-xs ${bodyLen > BODY_MAX ? 'text-destructive' : 'text-muted-foreground'}`}
                          >
                            {bodyLen}/{BODY_MAX}
                          </span>
                        </div>
                        <FormControl>
                          <Textarea
                            rows={3}
                            maxLength={BODY_MAX}
                            className='resize-y'
                            placeholder='Say what’s new in a sentence or two.'
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  {/* Advanced */}
                  <Collapsible open={advancedOpen} onOpenChange={setAdvancedOpen}>
                    <CollapsibleTrigger asChild>
                      <Button type='button' variant='ghost' size='sm' className='px-0 text-muted-foreground'>
                        <ChevronDown
                          className={`mr-1 h-4 w-4 transition-transform ${advancedOpen ? 'rotate-180' : ''}`}
                        />
                        Advanced — deep-link data (JSON)
                      </Button>
                    </CollapsibleTrigger>
                    <CollapsibleContent className='pt-3'>
                      <FormField
                        control={form.control}
                        name='data'
                        render={({ field }) => (
                          <FormItem>
                            <FormControl>
                              <Textarea
                                rows={5}
                                placeholder='{"url":"/fixtures"}'
                                className='resize-y font-mono text-sm'
                                {...field}
                              />
                            </FormControl>
                            <FormDescription>
                              Optional payload passed to the app when the notification is tapped
                              (e.g. a deep-link). Leave empty if unused.
                            </FormDescription>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </CollapsibleContent>
                  </Collapsible>
                </CardContent>
              </Card>
            </div>

            {/* ---- Right: live preview ---- */}
            <div className='lg:col-span-2'>
              <div className='space-y-4 lg:sticky lg:top-6'>
                <Card>
                  <CardHeader>
                    <CardTitle className='text-base'>Preview</CardTitle>
                  </CardHeader>
                  <CardContent className='space-y-4'>
                    {/* phone-style notification */}
                    <div className='rounded-2xl border bg-muted/60 p-3 shadow-sm'>
                      <div className='flex items-start gap-3'>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src='/plshowet-icon.png'
                          alt='PL Showet'
                          className='h-9 w-9 shrink-0 rounded-[22%] object-cover'
                        />
                        <div className='min-w-0 flex-1'>
                          <div className='flex items-center justify-between'>
                            <span className='text-xs font-semibold uppercase tracking-wide text-muted-foreground'>
                              PL Showet
                            </span>
                            <span className='text-xs text-muted-foreground'>now</span>
                          </div>
                          <p className='truncate text-sm font-semibold'>
                            {values.title?.trim() || 'Notification title'}
                          </p>
                          <p className='line-clamp-3 text-sm text-muted-foreground'>
                            {values.body?.trim() || 'Your message body will appear here as you type.'}
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* recipient summary */}
                    <div className='space-y-2'>
                      <p className='text-xs font-medium uppercase tracking-wide text-muted-foreground'>
                        Reaching
                      </p>
                      <div className='flex flex-wrap gap-1.5'>
                        <Badge variant='secondary'>{audienceLabels[values.audience ?? 'all']}</Badge>
                        {values.club && values.club !== 'any-club' && (
                          <Badge variant='secondary'>{values.club} fans</Badge>
                        )}
                        <Badge variant={values.type === 'any-user' ? 'destructive' : 'secondary'}>
                          {values.type === 'any-user'
                            ? 'Ignores settings'
                            : `“${typeLabels[values.type ?? 'new_episode']}” on`}
                        </Badge>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <div className='flex gap-3'>
                  <Button
                    type='button'
                    onClick={openConfirm}
                    variant='success'
                    disabled={submitting}
                    className='flex-1'
                  >
                    {submitting ? 'Sending…' : 'Send notification'}
                  </Button>
                  <Button
                    type='button'
                    variant='outline'
                    onClick={() => history.back()}
                    disabled={submitting}
                  >
                    Cancel
                  </Button>
                </div>
              </div>
            </div>
          </form>
        </Form>

        <Modal
          title='Confirm send'
          description='This immediately sends a push notification. It cannot be undone.'
          isOpen={confirmOpen}
          onClose={() => setConfirmOpen(false)}
        >
          <div className='space-y-4'>
            <div className='rounded-lg border p-3 text-sm'>
              <div className='mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground'>
                Reaching: {recipientSummary(values)}
              </div>
              <div className='border-t pt-2'>
                <span className='font-medium'>Title:</span> {values.title}
              </div>
              <div className='mt-1'>
                <span className='font-medium'>Body:</span> {values.body}
              </div>
            </div>
            <div className='flex justify-end gap-2'>
              <Button type='button' variant='outline' onClick={() => setConfirmOpen(false)} disabled={submitting}>
                Cancel
              </Button>
              <Button type='button' variant='destructive' onClick={confirmSend} disabled={submitting}>
                {submitting ? 'Sending…' : 'Send now'}
              </Button>
            </div>
          </div>
        </Modal>
      </div>
    </PageContainer>
  );
}
