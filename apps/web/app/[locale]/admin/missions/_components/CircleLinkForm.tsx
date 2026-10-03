'use client';

import { useTransition, useState } from 'react';
import { linkCircleToMission } from '../actions';

type CircleRow = {
  id: string;
  name: string;
  slug: string;
  mission_id: string | null;
  status: string;
};

type MissionOption = { id: string; name: string };

type Props = {
  circles: CircleRow[];
  missions: MissionOption[];
};

export function CircleLinkForm({ circles, missions }: Props) {
  const [isPending, startTransition] = useTransition();
  const [selectedCircle, setSelectedCircle] = useState('');
  const [selectedMission, setSelectedMission] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedCircle) return;
    setFeedback(null);

    startTransition(async () => {
      const result = await linkCircleToMission({
        circleId: selectedCircle,
        missionId: selectedMission || undefined,
      });
      if (result.ok) {
        setFeedback('Circle updated.');
        setSelectedCircle('');
        setSelectedMission('');
      } else {
        setFeedback(result.error);
      }
    });
  }

  const currentMission = selectedCircle
    ? (circles.find((c) => c.id === selectedCircle)?.mission_id ?? null)
    : null;

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] p-4"
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-[1fr_1fr_auto]">
        {/* Circle selector */}
        <div>
          <label
            htmlFor="circle-select"
            className="block text-xs font-medium text-[rgb(var(--muted-foreground))]"
          >
            Action Circle
          </label>
          <select
            id="circle-select"
            value={selectedCircle}
            onChange={(e) => setSelectedCircle(e.target.value)}
            required
            className="mt-1 block w-full rounded-lg border border-[rgb(var(--border))] bg-[rgb(var(--card))] px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[rgb(var(--brand-500))]"
          >
            <option value="">Select a circle…</option>
            {circles.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
                {c.mission_id ? ' (linked)' : ''}
              </option>
            ))}
          </select>
          {currentMission && (
            <p className="mt-1 text-xs text-[rgb(var(--muted-foreground))]">
              Currently linked to mission ID: {currentMission.slice(0, 8)}…
            </p>
          )}
        </div>

        {/* Mission selector */}
        <div>
          <label
            htmlFor="mission-select"
            className="block text-xs font-medium text-[rgb(var(--muted-foreground))]"
          >
            Mission (leave blank to unlink)
          </label>
          <select
            id="mission-select"
            value={selectedMission}
            onChange={(e) => setSelectedMission(e.target.value)}
            className="mt-1 block w-full rounded-lg border border-[rgb(var(--border))] bg-[rgb(var(--card))] px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[rgb(var(--brand-500))]"
          >
            <option value="">None (unlink)</option>
            {missions.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>
        </div>

        {/* Submit */}
        <div className="flex items-end">
          <button
            type="submit"
            disabled={isPending || !selectedCircle}
            className="inline-flex min-h-[40px] items-center rounded-md bg-[rgb(var(--brand-600))] px-4 py-2 text-sm font-semibold text-white hover:bg-[rgb(var(--brand-700))] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[rgb(var(--brand-500))] disabled:opacity-50"
          >
            {isPending ? 'Saving…' : 'Save'}
          </button>
        </div>
      </div>

      {feedback && (
        <p
          role="status"
          className={[
            'mt-3 text-sm',
            feedback === 'Circle updated.' ? 'text-emerald-700' : 'text-red-600',
          ].join(' ')}
        >
          {feedback}
        </p>
      )}
    </form>
  );
}
