'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogTrigger
} from '@/components/ui/dialog';

type Props = {
  onPublish: (formData: FormData) => Promise<void> | void;
};

export default function PublishRoundButton({ onPublish }: Props) {
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant='success'>Publish</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Are you sure you want to publish this round?</DialogTitle>
          <DialogDescription>
            Make sure that all the MOTW matches has been marked
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant='outline' type='button' onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <form
            action={async (fd) => {
              await onPublish(fd);
              setOpen(false);
            }}
          >
            <Button variant='success' type='submit'>Publish</Button>
          </form>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}


