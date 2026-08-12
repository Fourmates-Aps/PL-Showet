'use client';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import ImageUploader from '@/components/ui/image-uploader';
import MediaUploader from '@/components/ui/media-uploader';
import { getCollectionsFromTable, upsertContent } from '@/lib/content';
import { zodResolver } from '@hookform/resolvers/zod';
import { publicContentRowSchema } from 'auth/supabase/database.schemas';
import { useEffect, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { z } from "zod";
import { CONTENT_TYPE_OPTIONS, DISPLAY_TYPE_OPTIONS } from './product-tables/options';
import { toast } from 'sonner';

// Utility function to format date for database
const formatDateForDatabase = (date: Date): string => {
  return date.toISOString().slice(0, 19).replace('T', ' ') + '+00';
};

// Access type: a single admin-friendly selector that maps to the two underlying
// DB flags (`premium`, `video_premium`) the player enforces. Inlined here rather
// than importing the expo-app's `utils/episodeAccess.ts` (different package).
type AccessType = 'free' | 'member' | 'audio_free_video_premium';

const ACCESS_TYPE_OPTIONS: { value: AccessType; label: string }[] = [
  { value: 'free', label: 'Gratis (alle)' },
  { value: 'member', label: 'Kun medlemmer' },
  { value: 'audio_free_video_premium', label: 'Lyd gratis · Video kun medlemmer' }
];

const flagsForAccessType = (
  accessType: AccessType
): { premium: boolean; video_premium: boolean } => {
  switch (accessType) {
    case 'free':
      return { premium: false, video_premium: false };
    case 'audio_free_video_premium':
      return { premium: false, video_premium: true };
    case 'member':
      return { premium: true, video_premium: true };
  }
};

const accessTypeOf = (flags: { premium: boolean; video_premium: boolean }): AccessType => {
  const audioPremium = !!flags.premium;
  const videoPremium = !!flags.video_premium;
  if (!audioPremium && !videoPremium) return 'free';
  if (!audioPremium && videoPremium) return 'audio_free_video_premium';
  return 'member'; // both premium, or the unusual audio-only-premium — gate everything.
};

// Create form schema based on content insert schema but with more flexible validation
const contentFormSchema = z.object({
  title: z.string().min(1, 'Title is required'),
  description: z.string().nullable().optional(),
  collection: z.string().nullable().optional(),
  content_type: z.enum(['Audio', 'Video']),
  type: z.enum(['Episode', 'Highlight']),
  orientation: z.enum(['Landscape', 'Portrait']),
  duration: z.number().min(0, 'Duration must be positive'),
  episode: z.number().nullable().optional(),
  season: z.number().nullable().optional(),
  featured: z.boolean(),
  published: z.boolean(),
  hidden: z.boolean(),
  premium: z.boolean(),
  video_premium: z.boolean(),
  // `preview_seconds` migration/types are not yet applied everywhere — keep this
  // optional so the form doesn't hard-depend on the regenerated DB types.
  preview_seconds: z.number().optional(),
  image: z.string().nullable().optional(),
  blurhash: z.string().nullable().optional(),
  playback_id: z.string().min(1, 'Playback ID is required'),
  video_playback_id: z.string().nullable().optional(),
  created_at: z.string(),
  tag: z.string().nullable(),
});

type ContentFormValues = z.infer<typeof contentFormSchema>;
type PublicContentRow = z.infer<typeof publicContentRowSchema>;

const ORIENTATION_OPTIONS = [
  { value: 'Landscape', label: 'Landscape' },
  { value: 'Portrait', label: 'Portrait' }
];

export default function ContentForm({
  initialData,
  pageTitle
}: {
  initialData: PublicContentRow | null;
  pageTitle: string;
}) {
  const [collections, setCollections] = useState<Array<{ id: string; name: string; description?: string }>>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const defaultValues: ContentFormValues = {
    title: initialData?.title || '',
    description: initialData?.description || '',
    collection: 'none',
    content_type: initialData?.content_type || 'Audio',
    type: initialData?.type || 'Episode',
    orientation: initialData?.orientation || 'Landscape',
    duration: initialData?.duration || 0,
    episode: initialData?.episode || null,
    season: initialData?.season || null,
    featured: initialData?.featured || false,
    published: initialData?.published || false,
    hidden: initialData?.hidden || false,
    premium: initialData?.premium || false,
    video_premium: initialData?.video_premium || false,
    // Not yet on the typed row (migration/types not regenerated) — read defensively.
    preview_seconds: (initialData as any)?.preview_seconds ?? 0,
    image: initialData?.image || '',
    blurhash: initialData?.blurhash || '',
    playback_id: initialData?.playback_id || '',
    video_playback_id: initialData?.video_playback_id || '',
    created_at: initialData?.created_at || formatDateForDatabase(new Date()),
    tag: initialData?.tag || '',
  };

  const form = useForm<ContentFormValues>({
    resolver: zodResolver(contentFormSchema),
    values: defaultValues
  });

  // Watch content_type to determine media uploader type
  const contentType = useWatch({
    control: form.control,
    name: 'content_type'
  });

  // Watch the underlying premium flags so the Access type selector always
  // reflects (and never drifts from) the values actually being submitted.
  const premiumValue = useWatch({ control: form.control, name: 'premium' });
  const videoPremiumValue = useWatch({ control: form.control, name: 'video_premium' });
  const accessType = accessTypeOf({ premium: premiumValue, video_premium: videoPremiumValue });

  // Fetch collections on component mount
  useEffect(() => {
    async function fetchCollections() {
      try {
        const collectionsData = await getCollectionsFromTable();
        
        if (initialData?.collection && initialData?.collection !== "none") {
          form.setValue('collection', initialData.collection);
        }

        setCollections(collectionsData);
      } catch (error) {
        console.error('Failed to fetch collections:', error);
      }
    }

    fetchCollections();
  }, [initialData?.collection]);

  async function onSubmit(values: ContentFormValues) {
    setIsSubmitting(true);
    
    try {
      // Prepare data for upsert
      const contentData = {
        ...values,
        // Include ID if editing existing content
        ...(initialData?.id && { id: initialData.id })
      };

      // Perform upsert operation
      const savedContent = await upsertContent(contentData);
      
      console.log('Content saved successfully:', savedContent);
      
      window.history.back();

      setTimeout(() => toast.success(initialData ? 'Content updated successfully!' : 'Content created successfully!'), 500);
    } catch (error) {
      console.error('Failed to save content:', error);
      toast.error('Failed to save content. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Card className='mx-auto w-full'>
      <CardHeader>
        <CardTitle className='text-left text-2xl font-bold'>
          {pageTitle}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className='space-y-8'>
              {/* Media URLs */}
              <div className='space-y-6'>
              <h3 className='text-lg font-semibold'>Media Information</h3>

              <p className='text-sl text-gray-200'>
                If *only* uploading video, you must upload it in the "Audio Content" field (the left one).
              </p>
              
              <div className='grid grid-cols-1 gap-6 lg:grid-cols-2'>
                <FormField
                  control={form.control}
                  name='playback_id'
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>
                        {contentType === 'Audio' ? 'Audio' : 'Video'} Content *
                      </FormLabel>
                      <FormControl>
                        <div className="space-y-4">
                          {/* Upload Option */}
                          <div>
                            <label className="text-sm font-medium text-gray-700 mb-2 block">
                              Upload New {contentType === 'Audio' ? 'Audio' : 'Video'}
                            </label>
                            <MediaUploader
                              value={field.value || ''}
                              onChange={field.onChange}
                              onDurationChange={(duration) => form.setValue('duration', duration)}
                              accept={contentType === 'Audio' ? 'audio' : 'video'}
                              disabled={isSubmitting}
                            />
                          </div>
                          
                          {/* Manual Input Option */}
                          <div>
                            <label className="text-sm font-medium text-gray-700 mb-2 block">
                              Or Enter Existing Playback ID
                            </label>
                            <Input 
                              placeholder={`Enter existing ${contentType === 'Audio' ? 'audio' : 'video'} playback ID`}
                              value={field.value || ''} 
                              onChange={(e) => {
                                field.onChange(e.target.value);
                              }}
                              disabled={isSubmitting}
                            />
                          </div>
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name='video_playback_id'
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Additional Video Content (Optional)</FormLabel>
                      <FormControl>
                        <div className="space-y-4">
                          {/* Upload Option */}
                          <div>
                            <label className="text-sm font-medium text-gray-700 mb-2 block">
                              Upload New Video
                            </label>
                            <MediaUploader
                              value={field.value || ''}
                              onChange={(playbackId) => {
                                field.onChange(playbackId);
                              }}
                              accept="video"
                              disabled={isSubmitting}
                            />
                          </div>
                          
                          {/* Manual Input Option */}
                          <div>
                            <label className="text-sm font-medium text-gray-700 mb-2 block">
                              Or Enter Existing Playback ID
                            </label>
                            <Input 
                              placeholder='Enter existing video playback ID' 
                              value={field.value || ''} 
                              onChange={(e) => {
                                field.onChange(e.target.value);
                              }}
                              disabled={isSubmitting}
                            />
                          </div>
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className='grid grid-cols-1 gap-6 md:grid-cols-2'>
                <FormField
                  control={form.control}
                  name='duration'
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Duration (seconds) *</FormLabel>
                      <FormControl>
                        <Input
                          type='number'
                          min='1'
                          placeholder='Enter duration in seconds'
                          {...field}
                          onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </div>
            
            {/* Basic Information */}
            <div className='space-y-6'>
              <h3 className='text-lg font-semibold'>Basic Information</h3>
              
              <div className='grid grid-cols-1 gap-6 md:grid-cols-2'>
                <FormField
                  control={form.control}
                  name='collection'
                  render={({ field }) => {
                    return (
                      <FormItem key={`collections-${collections.length}`}>
                        <FormLabel>Collection</FormLabel>
                        <Select
                          onValueChange={field.onChange} 
                          value={field.value || 'none'}
                          disabled={collections.length === 0}
                        >
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder='Select a collection' />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value='none'>No collection</SelectItem>
                            {collections.map((collection) => (
                              <SelectItem key={collection.id} value={collection.id}>
                                {collection.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    );
                  }}
                />

                <FormField
                  control={form.control}
                  name='created_at'
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Created Date (UTC)</FormLabel>
                      <FormControl>
                        <Input
                          {...field}
                          type="datetime-local"
                          value={field.value ? new Date(field.value + (field.value.includes('+') ? '' : 'Z')).toISOString().slice(0, 16) : ''}
                          onChange={(e) => field.onChange(e.target.value ? formatDateForDatabase(new Date(e.target.value)) : '')}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              
              <FormField
                control={form.control}
                name='title'
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Title *</FormLabel>
                    <FormControl>
                      <Input placeholder='Enter content title' {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name='description'
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Description</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder='Enter content description'
                        className='resize-none'
                        rows={4}
                        {...field}
                        value={field.value || ''}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name='image'
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Image</FormLabel>
                    <FormControl>
                      <ImageUploader
                        value={field.value || ''}
                        onChange={field.onChange}
                        onBlurhashChange={(hash) => form.setValue('blurhash', hash)}
                        disabled={isSubmitting}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name='blurhash'
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Blurhash</FormLabel>
                    <FormControl>
                      <Input placeholder='Auto-generated from image' {...field} value={field.value || ''} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {/* Content Type & Display */}
            <div className='space-y-6'>
              <h3 className='text-lg font-semibold'>Content Type & Display</h3>
              
                <FormField
                  control={form.control}
                  name='content_type'
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Content Type *</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder='Select content type' />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {CONTENT_TYPE_OPTIONS.map((option) => (
                            <SelectItem key={option.value} value={option.value}>
                              {option.label}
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
                  name='type'
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Display Type *</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder='Select display type' />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {DISPLAY_TYPE_OPTIONS.map((option) => (
                            <SelectItem key={option.value} value={option.value}>
                              {option.label}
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
                  name='orientation'
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Video orientation *</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder='Select orientation' />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {ORIENTATION_OPTIONS.map((option) => (
                            <SelectItem key={option.value} value={option.value}>
                              {option.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

            {/* Episode Information */}
            <div className='space-y-6'>
              <h3 className='text-lg font-semibold'>Episode Information</h3>
              
              <div className='grid grid-cols-1 gap-6 md:grid-cols-3'>
                <FormField
                  control={form.control}
                  name='season'
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Season</FormLabel>
                      <FormControl>
                        <Input
                          type='number'
                          min='1'
                          placeholder='Enter season number'
                          {...field}
                          value={field.value || ''}
                          onChange={(e) => field.onChange(e.target.value ? parseInt(e.target.value) : null)}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name='episode'
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Episode</FormLabel>
                      <FormControl>
                        <Input
                          type='number'
                          min='1'
                          placeholder='Enter episode number'
                          {...field}
                          value={field.value || ''}
                          onChange={(e) => field.onChange(e.target.value ? parseInt(e.target.value) : null)}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name='tag'
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Tag (fx. Runde #)</FormLabel>
                      <FormControl>
                        <Input
                          type='text'
                          placeholder='Runde 10'
                          {...field}
                          value={field.value || ''}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </div>

            {/* Status & Options */}
            <div className='space-y-6'>
              <h3 className='text-lg font-semibold'>Status & Options</h3>
              
              <div className='grid grid-cols-2 gap-6 md:grid-cols-4'>
                <FormField
                  control={form.control}
                  name='published'
                  render={({ field }) => (
                    <FormItem className='flex flex-row items-start space-x-3 space-y-0'>
                      <FormControl>
                        <Checkbox
                          checked={field.value}
                          onCheckedChange={field.onChange}
                        />
                      </FormControl>
                      <div className='space-y-1 leading-none'>
                        <FormLabel>Published</FormLabel>
                      </div>
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name='featured'
                  render={({ field }) => (
                    <FormItem className='flex flex-row items-start space-x-3 space-y-0'>
                      <FormControl>
                        <Checkbox
                          checked={field.value}
                          onCheckedChange={field.onChange}
                        />
                      </FormControl>
                      <div className='space-y-1 leading-none'>
                        <FormLabel>Featured</FormLabel>
                      </div>
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name='hidden'
                  render={({ field }) => (
                    <FormItem className='flex flex-row items-start space-x-3 space-y-0'>
                      <FormControl>
                        <Checkbox
                          checked={field.value}
                          onCheckedChange={field.onChange}
                        />
                      </FormControl>
                      <div className='space-y-1 leading-none'>
                        <FormLabel>Hidden</FormLabel>
                      </div>
                    </FormItem>
                  )}
                />
              </div>

              <div className='grid grid-cols-1 gap-6 md:grid-cols-2'>
                <FormItem>
                  <FormLabel>Access type</FormLabel>
                  <Select
                    onValueChange={(value) => {
                      const flags = flagsForAccessType(value as AccessType);
                      form.setValue('premium', flags.premium, { shouldDirty: true });
                      form.setValue('video_premium', flags.video_premium, { shouldDirty: true });
                    }}
                    value={accessType}
                  >
                    {/* No <FormControl> here on purpose: this Select isn't bound to a
                        single RHF field (it drives both `premium` and `video_premium`),
                        so wrapping it would make FormControl point aria-describedby at
                        a FormDescription id that's never rendered for this FormItem. */}
                    <SelectTrigger>
                      <SelectValue placeholder='Select access type' />
                    </SelectTrigger>
                    <SelectContent>
                      {ACCESS_TYPE_OPTIONS.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </FormItem>

                <FormField
                  control={form.control}
                  name='preview_seconds'
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Preview-sekunder</FormLabel>
                      <FormControl>
                        <Input
                          type='number'
                          min='0'
                          placeholder='0'
                          {...field}
                          value={field.value ?? 0}
                          onChange={(e) => field.onChange(e.target.value ? parseInt(e.target.value) : 0)}
                        />
                      </FormControl>
                      <FormDescription>
                        0 = låst; f.eks. 30 = 30 sek. smugkig (kræver et preview-klip)
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </div>

            <div className='flex gap-4'>
              <Button type='submit' variant="success" className='flex-1' disabled={isSubmitting}>
                {isSubmitting ? 'Saving...' : (initialData ? 'Update Content' : 'Create Content')}
              </Button>
              <Button type='button' variant='outline' onClick={() => window.history.back()} disabled={isSubmitting}>
                Cancel
              </Button>
            </div>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}
