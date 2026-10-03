'use client';

import { useState, useTransition } from 'react';
import { Check, Pencil, X } from 'lucide-react';
import { useRouter } from '@/i18n/routing';
import { updateDisplayName, updateIntro } from '../edit/actions';

type Props = {
  locale: string;
  initialDisplayName: string;
  initialTagline: string;
  initialBio: string;
  /** Set when an editor/admin is editing someone else's profile. */
  targetProfileId?: string;
  /** Heading shown when collapsed — "Edit your details" vs an admin variant. */
  isOwner: boolean;
};

export function InlineProfileEditor({
  locale,
  initialDisplayName,
  initialTagline,
  initialBio,
  targetProfileId,
  isOwner,
}: Props) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [open, setOpen] = useState(false);
  const [displayName, setDisplayName] = useState(initialDisplayName);
  const [tagline, setTagline] = useState(initialTagline);
  const [bio, setBio] = useState(initialBio);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const dirty =
    displayName !== initialDisplayName || tagline !== initialTagline || bio !== initialBio;

  function reset() {
    setDisplayName(initialDisplayName);
    setTagline(initialTagline);
    setBio(initialBio);
    setError(null);
    setOpen(false);
  }

  function handleSave() {
    startTransition(async () => {
      setError(null);

      if (displayName !== initialDisplayName) {
        const res = await updateDisplayName({ displayName }, targetProfileId);
        if (!res.ok) {
          setError(res.error);
          return;
        }
      }

      if (tagline !== initialTagline || bio !== initialBio) {
        const res = await updateIntro(
          locale,
          { tagline: tagline || null, bio: bio || null },
          targetProfileId,
        );
        if (!res.ok) {
          setError(res.error);
          return;
        }
      }

      setSaved(true);
      setOpen(false);
      setTimeout(() => setSaved(false), 2000);
      router.refresh();
    });
  }

  if (!open) {
    return (
      <div className="border-border bg-surface-sunken flex items-center justify-between rounded-xl border border-dashed px-5 py-3">
        <p className="text-ink-muted text-sm">
          {isOwner ? 'Edit your name, tagline and bio here.' : 'Editing as an admin.'}
        </p>
        <div className="flex items-center gap-3">
          {saved && (
            <span className="text-success flex items-center gap-1 text-sm font-medium">
              <Check size={14} aria-hidden="true" /> Saved
            </span>
          )}
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="border-border text-ink hover:bg-surface inline-flex min-h-[44px] items-center gap-1.5 rounded-full border px-4 py-2 text-sm font-medium"
          >
            <Pencil size={14} aria-hidden="true" /> Edit details
          </button>
        </div>
      </div>
    );
  }

  return (
    <section
      aria-label="Edit profile details"
      className="border-border bg-surface-raised space-y-4 rounded-2xl border p-5"
    >
      <div>
        <label
          htmlFor="inline-display-name"
          className="text-ink-muted mb-1.5 block text-xs font-medium"
        >
          Display name
        </label>
        <input
          id="inline-display-name"
          type="text"
          value={displayName}
          onChange={(e) => setDisplayName(e.target.value)}
          maxLength={80}
          className="border-border bg-surface text-ink focus-visible:outline-ring w-full rounded-lg border px-3 py-2 text-sm outline-none focus-visible:outline-2"
        />
      </div>

      <div>
        <label htmlFor="inline-tagline" className="text-ink-muted mb-1.5 block text-xs font-medium">
          Tagline
        </label>
        <input
          id="inline-tagline"
          type="text"
          value={tagline}
          onChange={(e) => setTagline(e.target.value)}
          maxLength={120}
          placeholder="One line about you"
          className="border-border bg-surface text-ink focus-visible:outline-ring w-full rounded-lg border px-3 py-2 text-sm outline-none focus-visible:outline-2"
        />
      </div>

      <div>
        <label htmlFor="inline-bio" className="text-ink-muted mb-1.5 block text-xs font-medium">
          Bio
        </label>
        <textarea
          id="inline-bio"
          value={bio}
          onChange={(e) => setBio(e.target.value)}
          maxLength={500}
          rows={4}
          placeholder="A few sentences about who you are and what you care about."
          className="border-border bg-surface text-ink focus-visible:outline-ring w-full rounded-lg border px-3 py-2 text-sm outline-none focus-visible:outline-2"
        />
      </div>

      {error && (
        <p role="alert" className="rounded-lg bg-red-50 px-4 py-2.5 text-sm text-red-700">
          {error}
        </p>
      )}

      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={handleSave}
          disabled={isPending || !dirty}
          className="bg-brand-700 hover:bg-brand-800 inline-flex min-h-[44px] items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isPending ? 'Saving…' : 'Save'}
        </button>
        <button
          type="button"
          onClick={reset}
          disabled={isPending}
          className="border-border text-ink hover:bg-surface-sunken inline-flex min-h-[44px] items-center gap-1.5 rounded-full border px-4 py-2 text-sm"
        >
          <X size={14} aria-hidden="true" /> Cancel
        </button>
      </div>
    </section>
  );
}
