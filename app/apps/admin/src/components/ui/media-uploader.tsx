'use client';

import MuxUploader from '@mux/mux-uploader-react';
import { Upload, X, Video, Music, Loader2 } from 'lucide-react';
import { useEffect, useState, useRef } from 'react';
import { Button } from './button';
import { Card } from './card';
import { toast } from 'sonner';

interface MediaUploaderProps {
  value?: string;
  onChange: (playbackId: string) => void;
  onDurationChange?: (durationInSeconds: number) => void;
  onClear?: () => void;
  className?: string;
  disabled?: boolean;
  accept?: 'video' | 'audio' | 'both';
}

export default function MediaUploader({ 
  value, 
  onChange,
  onDurationChange,
  onClear, 
  className = '', 
  disabled = false,
  accept = 'both'
}: MediaUploaderProps) {
  const [uploadUrl, setUploadUrl] = useState<string>('');
  const [uploadId, setUploadId] = useState<string>('');
  const [isLoading, setIsLoading] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [processingError, setProcessingError] = useState<string | null>(null);
  const pollingIntervalRef = useRef<NodeJS.Timeout | null>(null);

  /**
   * Clear polling interval
   */
  const clearPolling = () => {
    if (pollingIntervalRef.current) {
      clearInterval(pollingIntervalRef.current);
      pollingIntervalRef.current = null;
    }
  };

  /**
   * Check processing status of uploaded media
   */
  const checkProcessingStatus = async (uploadId: string) => {
    try {
      const response = await fetch(`/api/mux-status?uploadId=${encodeURIComponent(uploadId)}`);
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to check processing status');  
      }
      
      const statusData = await response.json();
      console.log('Processing status:', statusData);
      console.log('[media-uploader]', statusData.status === 'asset_created', statusData.asset_id);
      
      if (statusData.status === 'asset_created' && statusData.asset_id) {
        // Processing complete - get the asset details to extract playback ID
        await getAssetPlaybackId(statusData.asset_id);
      } else if (statusData.status === 'errored') {
        // Processing failed
        clearPolling();
        setIsProcessing(false);
        setProcessingError(statusData.error || 'Processing failed');
        toast.error('Media processing failed. Please try uploading again.');
      }
      // If status is still 'waiting' or 'asset_created', continue polling
      
    } catch (error) {
      console.error('Error checking processing status:', error);
      clearPolling();
      setIsProcessing(false);
      setProcessingError(error instanceof Error ? error.message : 'Failed to check processing status');
      toast.error('Failed to check processing status. Please try again.');
    }
  };

  /**
   * Get asset playback ID from Mux
   */
  const getAssetPlaybackId = async (assetId: string) => {
    try {
      const response = await fetch(`/api/mux-asset?assetId=${encodeURIComponent(assetId)}`);
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to get asset details');
      }
      
      const assetData = await response.json();
      console.log('Asset details:', assetData);
      
      if (assetData.playback_id) {
        clearPolling();
        setIsProcessing(false);
        onChange(assetData.playback_id);
        if (onDurationChange && typeof assetData.duration === 'number') {
          onDurationChange(Math.round(assetData.duration));
        }
        toast.success('Media processed successfully!');
      } else {
        throw new Error('No playback ID found in asset details');
      }
    } catch (error) {
      console.error('Error getting asset playback ID:', error);
      clearPolling();
      setIsProcessing(false);
      setProcessingError(error instanceof Error ? error.message : 'Failed to get media playback information');
      toast.error('Processing completed but failed to get playback information.');
    }
  };

  /**
   * Start polling for processing status
   */
  const startPolling = (uploadId: string) => {
    setIsProcessing(true);
    setProcessingError(null);
    
    // Start polling every 15 seconds
    pollingIntervalRef.current = setInterval(() => {
      checkProcessingStatus(uploadId);
    }, 15000);
    
    // Also check immediately
    checkProcessingStatus(uploadId);
  };

  /**
   * Cleanup polling on unmount
   */
  useEffect(() => {
    return () => {
      clearPolling();
    };
  }, []);

  /**
   * Generate a signed upload URL from Mux
   */
  const generateUploadUrl = async () => {
    try {
      setIsLoading(true);
      console.log('Requesting upload URL from /api/mux-upload...');
      
      const response = await fetch('/api/mux-upload', {
        method: 'POST',
      });

      console.log('Upload URL response status:', response.status);

      if (!response.ok) {
        const errorData = await response.json();
        console.error('Upload URL error response:', errorData);
        
        const errorMessage = errorData.details 
          ? `${errorData.error}: ${errorData.details}`
          : errorData.error || 'Failed to create upload URL';
        
        toast.error(errorMessage);
        throw new Error(errorMessage);
      }

      const data = await response.json();
      console.log('Upload URL success:', data);
      
      if (!data.uploadUrl) {
        throw new Error('No upload URL returned from server');
      }
      
      setUploadUrl(data.uploadUrl);
      setUploadId(data.uploadId || '');
      return data.uploadUrl;
    } catch (error) {
      console.error('Error generating upload URL:', error);
      
      const errorMessage = error instanceof Error 
        ? error.message 
        : 'Failed to initialize upload. Please try again.';
      
      toast.error(errorMessage);
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * Initialize upload URL when component mounts
   */
  useEffect(() => {
    if (!disabled && !value) {
      generateUploadUrl();
    }
  }, [disabled, value]);

  /**
   * Handle successful upload
   */
  const handleUploadSuccess = (event: CustomEvent) => {
    const detail = event.detail;

    console.log('[media-uploader]', event);

    setIsUploading(false);

    // Check if we have an upload ID to start polling
    if (uploadId) {
      toast.success('Media uploaded successfully! Processing...');
      startPolling(uploadId);
    } else {
      // Fallback to the old behavior if no upload ID
      if (detail?.asset?.playback_ids?.[0]?.id) {
        const playbackId = detail.asset.playback_ids[0].id;
        onChange(playbackId);
        toast.success('Media uploaded successfully!');
      } else {
        console.error('No playback ID found in upload response:', detail);
        toast.error('Upload completed but no playback ID found');
      }
    }
  };

  /**
   * Handle upload error
   */
  const handleUploadError = (event: CustomEvent) => {
    console.error('Upload error:', event.detail);
    toast.error('Upload failed. Please try again.');
    setIsUploading(false);
    
    // Generate a new upload URL for retry
    generateUploadUrl();
  };

  /**
   * Handle upload start
   */
  const handleUploadStart = () => {
    setIsUploading(true);
  };

  /**
   * Handle clear action
   */
  const handleClear = () => {
    clearPolling();
    setIsProcessing(false);
    setProcessingError(null);
    
    if (onClear) {
      onClear();
    } else {
      onChange('');
    }
    // Generate new upload URL for next upload
    generateUploadUrl();
  };

  /**
   * Get accepted file types based on accept prop
   */
  const getAcceptedTypes = () => {
    switch (accept) {
      case 'video':
        return 'video/*';
      case 'audio':
        return 'audio/*';
      case 'both':
      default:
        return 'video/*,audio/*';
    }
  };

  /**
   * Get icon based on accept prop
   */
  const getIcon = () => {
    switch (accept) {
      case 'video':
        return <Video className="w-6 h-6 text-gray-600" />;
      case 'audio':
        return <Music className="w-6 h-6 text-gray-600" />;
      case 'both':
      default:
        return <Upload className="w-6 h-6 text-gray-600" />;
    }
  };

  /**
   * Get label text based on accept prop
   */
  const getLabelText = () => {
    switch (accept) {
      case 'video':
        return 'Upload Video';
      case 'audio':
        return 'Upload Audio';
      case 'both':
      default:
        return 'Upload Media';
    }
  };

  return (
    <div className={`space-y-4 ${className}`}>
      {/* Processing State */}
      {isProcessing && (
        <Card className="p-4">
          <div className="flex items-center gap-4">
            <div className="relative flex-shrink-0">
              <div className="w-32 h-32 bg-blue-50 rounded-lg border-2 border-blue-200 flex items-center justify-center">
                <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
              </div>
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-blue-900">Processing Media</p>
              <p className="text-xs text-blue-600 mb-2">Your media is being processed by Mux. This may take a few minutes...</p>
              {processingError && (
                <p className="text-xs text-red-600 mb-2">Error: {processingError}</p>
              )}
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  clearPolling();
                  setIsProcessing(false);
                  generateUploadUrl();
                }}
                className="mt-2"
                disabled={disabled}
              >
                <X className="w-4 h-4 mr-1" />
                Cancel
              </Button>
            </div>
          </div>
        </Card>
      )}

      {/* Current Media Preview */}
      {value && !isUploading && !isProcessing && (
        <Card className="p-4">
          <div className="flex items-start gap-4">
            <div className="relative flex-shrink-0">
              <div className="w-32 h-32 bg-gray-100 rounded-lg border flex items-center justify-center">
                {accept === 'audio' ? (
                  <Music className="w-8 h-8 text-gray-400" />
                ) : (
                  <Video className="w-8 h-8 text-gray-400" />
                )}
              </div>
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-gray-100 truncate">Current Media</p>
              <p className="text-xs text-gray-500 truncate">Playback ID: {value}</p>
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
      {!value && !isProcessing && (
        <Card className="p-6">
          <div className="text-center">
            {isLoading ? (
              <div className="space-y-4">
                <div className="mx-auto w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center">
                  <Upload className="w-6 h-6 text-gray-600 animate-pulse" />
                </div>
                <p className="text-sm text-gray-600">Initializing uploader...</p>
              </div>
            ) : uploadUrl ? (
              <div className="space-y-4">
                <div className="mx-auto w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center mb-4">
                  {getIcon()}
                </div>
                <h3 className="text-lg font-medium text-gray-100 mb-2">{getLabelText()}</h3>
                <p className="text-sm text-gray-600 mb-4">
                  Select a {accept === 'both' ? 'video or audio' : accept} file to upload
                </p>
                
                <MuxUploader
                  endpoint={uploadUrl}
                  onSuccess={handleUploadSuccess as any}
                  onError={handleUploadError as any}
                  onUploadStart={handleUploadStart}
                  style={{
                    borderRadius: '0.5rem',
                  } as React.CSSProperties}
                />
                
                {isUploading && (
                  <p className="text-sm text-blue-600 mt-2">Uploading...</p>
                )}
              </div>
            ) : (
              <div className="space-y-4">
                <div className="mx-auto w-12 h-12 bg-red-100 rounded-full flex items-center justify-center">
                  <X className="w-6 h-6 text-red-600" />
                </div>
                <p className="text-sm text-red-600">Failed to initialize uploader</p>
                <Button
                  type="button"
                  variant="outline"
                  onClick={generateUploadUrl}
                  disabled={disabled || isLoading}
                >
                  Retry
                </Button>
              </div>
            )}
          </div>
        </Card>
      )}
    </div>
  );
}
