'use client';

import { useRef, useState, useTransition } from 'react';
import Image from 'next/image';
import { Camera } from 'lucide-react';
import { uploadAvatar } from '../actions';

type Props = {
  currentUrl: string | null;
  displayName: string;
  targetProfileId?: string;
  onUploaded?: (url: string) => void;
};

export function AvatarUpload({ currentUrl, displayName, targetProfileId, onUploaded }: Props) {
  const [preview, setPreview] = useState<string | null>(currentUrl);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    // Client-side guard before the round-trip
    if (!file.type.startsWith('image/')) {
      setError('Only image files are allowed.');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setError('Image must be under 2 MB.');
      return;
    }
    setError(null);

    // Optimistic preview
    const objectUrl = URL.createObjectURL(file);
    setPreview(objectUrl);

    const formData = new FormData();
    formData.append('file', file);

    startTransition(async () => {
      const result = await uploadAvatar(formData, targetProfileId);
      if (!result.ok) {
        setError(result.error);
        setPreview(currentUrl); // roll back optimistic preview
        return;
      }
      if (result.url) {
        setPreview(result.url);
        onUploaded?.(result.url);
      }
      URL.revokeObjectURL(objectUrl);
    });
  }

  const initials = displayName
    .split(' ')
    .map((w) => w[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  return (
    <div className="flex items-center gap-4">
      {/* Avatar circle */}
      <div className="relative h-20 w-20 shrink-0">
        {preview ? (
          <Image
            src={preview}
            alt={displayName}
            fill
            sizes="80px"
            className="rounded-full object-cover"
            unoptimized={preview.startsWith('blob:')}
          />
        ) : (
          <div
            className="text-ink-muted bg-surface-sunken flex h-20 w-20 items-center justify-center rounded-full text-lg font-semibold"
            aria-hidden="true"
          >
            {initials}
          </div>
        )}
        {/* Camera overlay button */}
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={pending}
          aria-label="Change profile photo"
          className="absolute inset-0 flex items-center justify-center rounded-full bg-black/40 opacity-0 transition-opacity hover:opacity-100 focus:opacity-100 disabled:cursor-not-allowed"
        >
          <Camera size={20} className="text-white" aria-hidden="true" />
        </button>
      </div>

      {/* Aside text + trigger */}
      <div className="min-w-0">
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={pending}
          className="text-ink text-sm font-medium underline-offset-2 hover:underline disabled:opacity-60"
        >
          {pending ? 'Uploading…' : preview ? 'Change photo' : 'Add photo'}
        </button>
        <p className="text-ink-muted mt-0.5 text-xs">JPG, PNG or WebP · max 2 MB</p>
        {error && (
          <p className="mt-1 text-xs text-red-600" role="alert">
            {error}
          </p>
        )}
      </div>

      {/* Hidden file input */}
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        className="sr-only"
        aria-hidden="true"
        tabIndex={-1}
        onChange={handleChange}
      />
    </div>
  );
}
