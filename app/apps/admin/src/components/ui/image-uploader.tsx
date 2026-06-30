'use client';

import {
  ImageKitAbortError,
  ImageKitInvalidRequestError,
  ImageKitServerError,
  ImageKitUploadNetworkError,
  upload,
} from '@imagekit/next';
import { Upload, X, Image as ImageIcon } from 'lucide-react';
import { useRef, useState } from 'react';
import { Button } from './button';
import { Card } from './card';
import { Progress } from './progress';
import { generateBlurhash } from '../../utils/blurhash';

interface ImageUploaderProps {
  value?: string;
  onChange: (url: string) => void;
  onBlurhashChange?: (hash: string) => void;
  onClear?: () => void;
  className?: string;
  disabled?: boolean;
}

export default function ImageUploader({ 
  value, 
  onChange, 
  onBlurhashChange,
  onClear, 
  className = '', 
  disabled = false,
}: ImageUploaderProps) {
  const [progress, setProgress] = useState(0);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const abortController = useRef<AbortController | null>(null);

  /**
   * Authenticates and retrieves the necessary upload credentials from the server.
   */
  const authenticator = async () => {
    try {
      const response = await fetch('/api/upload');
      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Request failed with status ${response.status}: ${errorText}`);
      }

      const data = await response.json();
      const { signature, expire, token, publicKey } = data;
      return { signature, expire, token, publicKey };
    } catch (error) {
      console.error('Authentication error:', error);
      throw new Error('Authentication request failed');
    }
  };

  /**
   * Handles the file upload process.
   */
  const handleUpload = async () => {
    const fileInput = fileInputRef.current;
    if (!fileInput || !fileInput.files || fileInput.files.length === 0) {
      setError('Please select a file to upload');
      return;
    }

    const file = fileInput.files[0];
    
    // Validate file type
    if (!file.type.startsWith('image/')) {
      setError('Please select an image file');
      return;
    }

    // Validate file size (5MB limit)
    if (file.size > 5 * 1024 * 1024) {
      setError('File size must be less than 5MB');
      return;
    }

    setIsUploading(true);
    setError(null);
    setProgress(0);
    
    // Create new abort controller for this upload
    abortController.current = new AbortController();

    try {
      const authParams = await authenticator();
      const { signature, expire, token, publicKey } = authParams;

      const uploadResponse = await upload({
        expire,
        token,
        signature,
        publicKey,
        file,
        fileName: Date.now().toString(),
        folder: `/content/`,
        onProgress: (event) => {
          setProgress((event.loaded / event.total) * 100);
        },
        abortSignal: abortController.current.signal,
      });

      onChange(uploadResponse.url || '');
      
      // Generate blurhash if callback is provided
      if (onBlurhashChange) {
        try {
          const blurhash = await generateBlurhash(file);
          onBlurhashChange(blurhash);
        } catch (blurhashError) {
          console.error('Failed to generate blurhash:', blurhashError);
          // Don't set error state as the main upload was successful
        }
      }
      
      // Clear the file input
      if (fileInput) {
        fileInput.value = '';
      }
      
    } catch (error) {
      if (error instanceof ImageKitAbortError) {
        console.log('Upload aborted:', error.reason);
        setError('Upload cancelled');
      } else if (error instanceof ImageKitInvalidRequestError) {
        console.error('Invalid request:', error.message);
        setError('Invalid upload request');
      } else if (error instanceof ImageKitUploadNetworkError) {
        console.error('Network error:', error.message);
        setError('Network error occurred');
      } else if (error instanceof ImageKitServerError) {
        console.error('Server error:', error.message);
        setError('Server error occurred');
      } else {
        console.error('Upload error:', error);
        setError('Upload failed');
      }
    } finally {
      setIsUploading(false);
      setProgress(0);
      abortController.current = null;
    }
  };

  const handleCancel = () => {
    if (abortController.current) {
      abortController.current.abort();
    }
  };

  const handleClear = () => {
    if (onClear) {
      onClear();
    } else {
      onChange('');
    }
    setError(null);
  };

  const triggerFileSelect = () => {
    fileInputRef.current?.click();
  };

  return (
    <div className={`space-y-4 ${className}`}>
      {/* Current Image Preview */}
      {value && !isUploading && (
        <Card className="p-4">
          <div className="flex items-start gap-4">
            <div className="relative flex-shrink-0">
              <img 
                src={value} 
                alt="Current image" 
                className="w-32 h-32 object-cover rounded-lg border"
                onError={(e) => {
                  (e.target as HTMLImageElement).style.display = 'none';
                }}
              />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-gray-100 truncate">Current Image</p>
              <p className="text-xs text-gray-500 truncate">{value}</p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleClear}
                className="mt-2"
                disabled={disabled}
              >
                <X className="w-4 h-4 mr-1" />
                Remove
              </Button>
            </div>
          </div>
        </Card>
      )}

      {/* Upload Area */}
      {!value && (
        <Card className="p-6">
          <div className="text-center">
            {!isUploading ? (
              <>
                <div className="mx-auto w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center mb-4">
                  <ImageIcon className="w-6 h-6 text-gray-600" />
                </div>
                <h3 className="text-lg font-medium text-gray-100 mb-2">Upload Image</h3>
                <p className="text-sm text-gray-600 mb-4">
                  Select an image file to upload (max 5MB)
                </p>
                
                <input
                  type="file"
                  ref={fileInputRef}
                  accept="image/*"
                  onChange={handleUpload}
                  className="hidden"
                  disabled={disabled}
                />
                
                <Button
                  type="button"
                  onClick={triggerFileSelect}
                  disabled={disabled}
                  className="mb-2"
                >
                  <Upload className="w-4 h-4 mr-2" />
                  Choose Image
                </Button>
                
                {error && (
                  <p className="text-sm text-red-600 mt-2">{error}</p>
                )}
              </>
            ) : (
              <div className="space-y-4">
                <div className="mx-auto w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
                  <Upload className="w-6 h-6 text-blue-600 animate-pulse" />
                </div>
                <div>
                  <h3 className="text-lg font-medium text-gray-100 mb-2">Uploading...</h3>
                  <Progress value={progress} className="w-full mb-2" />
                  <p className="text-sm text-gray-600">{Math.round(progress)}% complete</p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleCancel}
                  size="sm"
                >
                  Cancel
                </Button>
              </div>
            )}
          </div>
        </Card>
      )}
    </div>
  );
}
