import { CheckCircle2, FileUp, Loader2, X } from 'lucide-react';
import { useRef, useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
  usePresignUploadMutation,
  type StorageFolder,
} from '@/features/courses/api/storageApi';
import { cn } from '@/lib/utils';

interface R2FileUploaderProps {
  folder: StorageFolder;
  accept?: string;
  label?: string;
  value?: string;
  onUploaded: (result: { publicUrl: string; r2Key: string }) => void;
  onClear?: () => void;
  className?: string;
}

function uploadFileWithProgress(
  uploadUrl: string,
  file: File,
  onProgress: (percent: number) => void,
): Promise<void> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('PUT', uploadUrl, true);
    xhr.setRequestHeader('Content-Type', file.type || 'application/octet-stream');

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) {
        onProgress(Math.round((event.loaded / event.total) * 100));
      }
    };

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve();
      } else {
        reject(new Error(`Upload failed with status ${xhr.status}`));
      }
    };

    xhr.onerror = () => reject(new Error('Network error during R2 upload'));
    xhr.send(file);
  });
}

export function R2FileUploader({
  folder,
  accept,
  label = 'Upload file to Cloudflare R2',
  value,
  onUploaded,
  onClear,
  className,
}: R2FileUploaderProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [presignUpload] = usePresignUploadMutation();
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [fileName, setFileName] = useState<string | null>(null);

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setUploading(true);
    setProgress(0);
    setFileName(file.name);

    try {
      const presigned = await presignUpload({
        fileName: file.name,
        contentType: file.type || 'application/octet-stream',
        folder,
        fileSizeBytes: file.size,
      }).unwrap();

      await uploadFileWithProgress(presigned.upload_url, file, setProgress);
      onUploaded({ publicUrl: presigned.public_url, r2Key: presigned.r2_key });
      toast.success(`Uploaded ${file.name}`);
    } catch (err) {
      const message =
        (err as { data?: { message?: string }; message?: string })?.data?.message ||
        (err as Error)?.message ||
        'Upload failed';
      toast.error(message);
      setFileName(null);
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  return (
    <div className={cn('space-y-2', className)}>
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        onChange={handleFileChange}
        className="hidden"
      />

      <div className="flex items-center gap-2 rounded-md border border-dashed p-3 bg-muted/20">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={uploading}
          onClick={() => inputRef.current?.click()}
        >
          {uploading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <FileUp className="h-4 w-4" />
          )}
          {uploading ? `Uploading ${progress}%` : label}
        </Button>

        {value && !uploading && (
          <div className="flex flex-1 items-center justify-between gap-2 min-w-0">
            <span className="flex items-center gap-1.5 truncate text-xs text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{fileName || value}</span>
            </span>
            {onClear && (
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-6 w-6 shrink-0"
                onClick={() => {
                  setFileName(null);
                  onClear();
                }}
              >
                <X className="h-3.5 w-3.5" />
              </Button>
            )}
          </div>
        )}
      </div>

      {uploading && (
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
          <div
            className="h-full bg-primary transition-all duration-150"
            style={{ width: `${progress}%` }}
          />
        </div>
      )}
    </div>
  );
}
