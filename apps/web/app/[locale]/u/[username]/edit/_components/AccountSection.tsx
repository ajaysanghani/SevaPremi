'use client';

import { useState, useTransition } from 'react';
import { Check } from 'lucide-react';
import { useRouter } from '@/i18n/routing';
import { updateUsername, updateDisplayName } from '../actions';

const USERNAME_COOLDOWN_DAYS = 30;

type Props = {
  username: string;
  displayName: string;
  usernameChangedAt: string | null;
  /** Set when an editor/admin is editing someone else's profile. */
  targetProfileId?: string;
};

export function AccountSection({
  username,
  displayName: initialDisplayName,
  usernameChangedAt,
  targetProfileId,
}: Props) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [newUsername, setNewUsername] = useState(username);
  const [newDisplayName, setNewDisplayName] = useState(initialDisplayName);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const daysUntilChange = usernameChangedAt
    ? Math.max(
        0,
        Math.ceil(
          (new Date(usernameChangedAt).getTime() +
            USERNAME_COOLDOWN_DAYS * 86_400_000 -
            Date.now()) /
            86_400_000,
        ),
      )
    : 0;
  const canChangeUsername = daysUntilChange === 0;
  const usernameChanged = newUsername !== username;
  const displayNameChanged = newDisplayName !== initialDisplayName;
  const hasChanges = usernameChanged || displayNameChanged;

  function handleSave() {
    startTransition(async () => {
      setError(null);

      if (displayNameChanged) {
        const res = await updateDisplayName({ displayName: newDisplayName }, targetProfileId);
        if (!res.ok) {
          setError(res.error);
          return;
        }
      }

      if (usernameChanged) {
        const res = await updateUsername({ username: newUsername }, targetProfileId);
        if (!res.ok) {
          setError(res.error);
          return;
        }
        router.push(`/u/${newUsername}/edit` as never);
        return;
      }

      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
      router.refresh();
    });
  }

  return (
    <section
      aria-labelledby="account-section-heading"
      className="bg-surface border-border mx-auto max-w-xl rounded-2xl border p-6"
    >
      <h2 id="account-section-heading" className="text-ink text-base font-semibold">
        Account
      </h2>
      <p className="text-ink-muted mt-1 text-sm">Your public name and username on SevaPremi.</p>

      <div className="mt-5 space-y-4">
        {/* Display name */}
        <div>
          <label
            htmlFor="display-name"
            className="text-ink-muted mb-1.5 block text-xs font-medium uppercase tracking-wider"
          >
            Display name
          </label>
          <input
            id="display-name"
            type="text"
            value={newDisplayName}
            onChange={(e) => setNewDisplayName(e.target.value)}
            maxLength={80}
            className="focus:border-brand-500 text-ink border-border bg-surface-sunken/30 w-full rounded-lg border px-3 py-2 text-sm outline-none focus:ring-1 focus:ring-[rgb(var(--brand-500))]"
            placeholder="Your full name"
          />
        </div>

        {/* Username */}
        <div>
          <label
            htmlFor="username"
            className="text-ink-muted mb-1.5 block text-xs font-medium uppercase tracking-wider"
          >
            Username
          </label>
          <div className="relative">
            <span className="text-ink-muted absolute inset-y-0 left-3 flex items-center text-sm">
              /u/
            </span>
            <input
              id="username"
              type="text"
              value={newUsername}
              onChange={(e) => setNewUsername(e.target.value.toLowerCase().replace(/\s/g, '_'))}
              disabled={!canChangeUsername}
              maxLength={20}
              className="focus:border-brand-500 text-ink border-border bg-surface-sunken/30 w-full rounded-lg border py-2 pl-8 pr-3 text-sm outline-none focus:ring-1 focus:ring-[rgb(var(--brand-500))] disabled:cursor-not-allowed disabled:opacity-50"
              placeholder="yourname"
            />
          </div>
          {!canChangeUsername && (
            <p className="text-ink-muted mt-1.5 text-xs">
              Username can be changed again in{' '}
              <span className="text-ink font-medium">
                {daysUntilChange} day{daysUntilChange === 1 ? '' : 's'}
              </span>
              .
            </p>
          )}
          {canChangeUsername && (
            <p className="text-ink-muted mt-1.5 text-xs">
              Letters, numbers, _ and - only · 3–20 characters. Old links to your profile will stop
              working.
            </p>
          )}
        </div>
      </div>

      {error && (
        <p role="alert" className="mt-4 rounded-lg bg-red-50 px-4 py-2.5 text-sm text-red-700">
          {error}
        </p>
      )}

      <div className="mt-5 flex items-center gap-3">
        <button
          type="button"
          onClick={handleSave}
          disabled={isPending || !hasChanges}
          className="bg-brand-700 hover:bg-brand-800 inline-flex min-h-[44px] items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isPending ? 'Saving…' : 'Save account'}
        </button>
        {saved && (
          <span className="flex items-center gap-1 text-sm font-medium text-green-600">
            <Check size={14} /> Saved
          </span>
        )}
      </div>
    </section>
  );
}
