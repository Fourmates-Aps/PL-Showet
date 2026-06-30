'use client';

import { AlertCircle } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';

interface ErrorBoundaryProps {
  error: Error;
  reset?: () => void;
}

export function ErrorBoundary({ error, reset }: ErrorBoundaryProps) {
  return (
    <div className="flex h-96 w-full flex-col items-center justify-center space-y-4">
      <Alert variant="destructive" className="max-w-md">
        <AlertCircle className="h-4 w-4" />
        <AlertTitle>Something went wrong</AlertTitle>
        <AlertDescription>
          {error.message || 'An unexpected error occurred while loading the content.'}
        </AlertDescription>
      </Alert>
      
      {reset && (
        <Button 
          variant="outline" 
          onClick={reset}
          className="mt-4"
        >
          Try again
        </Button>
      )}
    </div>
  );
}
