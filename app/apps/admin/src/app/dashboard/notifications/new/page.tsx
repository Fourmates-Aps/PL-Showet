'use client';

import PageContainer from '@/components/layout/page-container';
import { Heading } from '@/components/ui/heading';
import { Separator } from '@/components/ui/separator';
import { Button } from '@/components/ui/button';
import { Modal } from '@/components/ui/modal';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Form,
  FormControl,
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
import { publicClubSchema } from 'auth/supabase/database.schemas';

type ClubCode = z.infer<typeof publicClubSchema>;

const clubOptions: ClubCode[] = [
  'ARS',
  'AVL',
  'BOU',
  'BRE',
  'BHA',
  'BUR',
  'CHE',
  'CRY',
  'EVE',
  'FUL',
  'IPS',
  'LEE',
  'LEI',
  'LIV',
  'LUT',
  'MCI',
  'MUN',
  'NEW',
  'NFO',
  'SHU',
  'SOU',
  'STO',
  'SUN',
  'TOT',
  'WAT',
  'WHU',
  'WOL'
];

const schema = z.object({
  type: z.union([z.literal('new_episode'), z.literal('promotional'), z.literal('any-user')]),
  audience: z.union([z.literal('all'), z.literal('paid'), z.literal('free')]).default('all'),
  title: z.string().min(1, 'Title is required').max(25, 'Max 25 characters'),
  body: z.string().min(1, 'Body is required').max(120, 'Max 120 characters'),
  data: z.string().optional().default(''), // JSON string; parsed before submit
  club: z.union([publicClubSchema, z.literal('any-club')]).optional().default('any-club')
});

type FormValues = z.input<typeof schema>;

export default function NewNotificationPage() {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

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
          ...(values.club === 'any-club' ? {} : { club: values.club }),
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

  return (
    <PageContainer scrollable={false}>
      <div className='flex flex-1 flex-col space-y-4'>
        <div className='flex items-start justify-between'>
          <Heading
            title='Send notification'
            description='Create and send a custom push notification'
          />
        </div>
        <Separator />
        <Card className='mx-auto w-full'>
          <CardHeader>
            <CardTitle className='text-left text-2xl font-bold'>
              New Notification
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className='space-y-6'>
                  <FormField
                    control={form.control}
                    name='type'
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Type</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder='Select type' />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value='new_episode'>new_episode</SelectItem>
                            <SelectItem value='promotional'>promotional</SelectItem>
                            <SelectItem value='any-user'>(every user) (!)</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name='club'
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>For fans of club</FormLabel>
                        <Select
                          onValueChange={field.onChange}
                          value={field.value ?? 'any-club'}
                        >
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
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name='audience'
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Audience</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder='Select audience' />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value='all'>All users</SelectItem>
                            <SelectItem value='paid'>Paid (members + legacy)</SelectItem>
                            <SelectItem value='free'>Free (non-members)</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                <FormField
                  control={form.control}
                  name='title'
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Title (max 25)</FormLabel>
                      <FormControl>
                        <Input maxLength={25} placeholder='Title' {...field} />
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
                      <FormLabel>Body (max 120)</FormLabel>
                      <FormControl>
                        <Input maxLength={120} placeholder='Body' {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name='data'
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Data (JSON)</FormLabel>
                      <FormControl>
                        <Textarea
                          rows={6}
                          placeholder='{"key":"value"}'
                          className='resize-y'
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className='flex gap-4'>
                  <Button type='button' onClick={openConfirm} variant='success' disabled={submitting} className='flex-1'>
                    {submitting ? 'Sending...' : 'Send Notification'}
                  </Button>
                  <Button type='button' variant='outline' onClick={() => history.back()} disabled={submitting}>
                    Cancel
                  </Button>
                </div>
              </form>
            </Form>
          </CardContent>
        </Card>
        <Modal
          title='Confirm send'
          description='This will immediately send a push notification to all users who have enabled this notification type. This action *cannot* be undone.'
          isOpen={confirmOpen}
          onClose={() => setConfirmOpen(false)}
        >
          <div className='space-y-4'>
            <div className='rounded-lg border p-3 text-sm'>
              <div><span className='font-medium'>Type:</span> {form.getValues('type')}</div>
              <div className='mt-1'>
                <span className='font-medium'>For fans of club:</span>{' '}
                {form.getValues('club') === 'any-club' || !form.getValues('club')
                  ? 'Fans of any club'
                  : form.getValues('club')}
              </div>
              <div className='mt-2 border-t pt-2'><span className='font-medium'>Title:</span> {form.getValues('title')}</div>
              <div className='mt-1'><span className='font-medium'>Body:</span> {form.getValues('body')}</div>
            </div>
            <div className='flex justify-end gap-2'>
              <Button type='button' variant='outline' onClick={() => setConfirmOpen(false)} disabled={submitting}>
                Cancel
              </Button>
              <Button type='button' variant='destructive' onClick={confirmSend} disabled={submitting}>
                {submitting ? 'Sending...' : 'Send now'}
              </Button>
            </div>
          </div>
        </Modal>
      </div>
    </PageContainer>
  );
}


