'use client';

import { useState, useTransition } from 'react';
import { useRouter } from '@/i18n/routing';
import { Plus, TrendingUp, X } from 'lucide-react';
import { advanceStage, recordImpactMetric } from '../actions';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------
export type StageTransitionRow = {
  id: string;
  from_stage: string | null;
  to_stage: string;
  occurred_at: string;
  reason: string | null;
};

export type ImpactMetricRow = {
  id: string;
  metric_name: string;
  value: string;
  unit: string | null;
  recorded_at: string;
};

type Props = {
  circleId: string;
  circleSlug: string;
  currentStage: string | null;
  isLeader: boolean;
  isMember: boolean;
  transitions: StageTransitionRow[];
  metrics: ImpactMetricRow[];
};

// ---------------------------------------------------------------------------
// Stage definitions
// ---------------------------------------------------------------------------
const STAGES: { key: string; label: string; description: string }[] = [
  { key: 'forming', label: 'Forming', description: 'Planning & recruiting' },
  { key: 'active', label: 'Active', description: 'Work in progress' },
  { key: 'stalled', label: 'Stalled', description: 'Needs help' },
  { key: 'closed', label: 'Closed', description: 'Completed or ended' },
];

const STAGE_ORDER = ['forming', 'active', 'closed'];

function stageIndex(stage: string | null) {
  const idx = STAGE_ORDER.indexOf(stage ?? 'forming');
  return idx === -1 ? 0 : idx;
}

function nextStages(current: string | null): string[] {
  if (current === 'closed') return [];
  const all = ['forming', 'active', 'stalled', 'closed'];
  return all.filter((s) => s !== (current ?? 'forming'));
}

function stageLabel(key: string) {
  return STAGES.find((s) => s.key === key)?.label ?? key;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
function inputCls() {
  return 'focus:border-brand-500 w-full rounded-lg border border-[rgb(var(--border))] bg-[rgb(var(--muted))]/30 px-3 py-2 text-sm text-[rgb(var(--foreground))] outline-none focus:ring-1';
}

function formatDate(iso: string) {
  try {
    return new Date(iso).toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return iso.slice(0, 10);
  }
}

function formatValue(raw: string, unit: string | null) {
  const n = parseFloat(raw);
  const num = isNaN(n) ? raw : n.toLocaleString('en-IN');
  return unit ? `${num} ${unit}` : num;
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------
export function ProgressSection({
  circleId,
  circleSlug,
  currentStage,
  isLeader,
  isMember,
  transitions,
  metrics,
}: Props) {
  const router = useRouter();

  // Stage advance form
  const [showStageForm, setShowStageForm] = useState(false);
  const [toStage, setToStage] = useState('');
  const [stageReason, setStageReason] = useState('');
  const [stageError, setStageError] = useState<string | null>(null);
  const [stagePending, startStage] = useTransition();

  // Impact form
  const [showImpactForm, setShowImpactForm] = useState(false);
  const [metricName, setMetricName] = useState('');
  const [metricValue, setMetricValue] = useState('');
  const [metricUnit, setMetricUnit] = useState('');
  const [impactError, setImpactError] = useState<string | null>(null);
  const [impactPending, startImpact] = useTransition();

  function refresh() {
    router.refresh();
  }

  function handleStage(e: React.FormEvent) {
    e.preventDefault();
    startStage(async () => {
      setStageError(null);
      const res = await advanceStage(circleId, circleSlug, currentStage, {
        toStage,
        reason: stageReason || undefined,
      });
      if (!res.ok) {
        setStageError(res.error);
        return;
      }
      setToStage('');
      setStageReason('');
      setShowStageForm(false);
      refresh();
    });
  }

  function handleImpact(e: React.FormEvent) {
    e.preventDefault();
    startImpact(async () => {
      setImpactError(null);
      const num = parseFloat(metricValue);
      if (isNaN(num)) {
        setImpactError('Value must be a number.');
        return;
      }
      const res = await recordImpactMetric(circleId, circleSlug, {
        metricName,
        value: num,
        unit: metricUnit || undefined,
      });
      if (!res.ok) {
        setImpactError(res.error);
        return;
      }
      setMetricName('');
      setMetricValue('');
      setMetricUnit('');
      setShowImpactForm(false);
      refresh();
    });
  }

  const currentIdx = stageIndex(currentStage);
  const available = nextStages(currentStage);
  const effectiveStage = currentStage ?? 'forming';

  return (
    <section
      aria-labelledby="progress-heading"
      className="rounded-xl border border-[rgb(var(--border))] bg-[rgb(var(--card))]"
    >
      {/* Heading */}
      <div className="flex items-center justify-between p-5 pb-3">
        <h2
          id="progress-heading"
          className="text-sm font-semibold uppercase tracking-wide text-[rgb(var(--muted-foreground))]"
        >
          Progress &amp; Impact
        </h2>
        <TrendingUp size={16} className="text-[rgb(var(--muted-foreground))]" aria-hidden="true" />
      </div>

      {/* ── STAGE MACHINE ──────────────────────────────────── */}
      <div className="border-t border-[rgb(var(--border))] px-5 py-4">
        {/* Linear progress: forming → active → closed */}
        <div className="flex items-center gap-0" aria-label="Circle stage">
          {STAGE_ORDER.map((stage, i) => {
            const done = i < currentIdx;
            const active = stage === effectiveStage && effectiveStage !== 'stalled';
            const isStalled = effectiveStage === 'stalled';
            return (
              <div key={stage} className="flex min-w-0 flex-1 flex-col items-center">
                <div className="flex w-full items-center">
                  {i > 0 && (
                    <div
                      className={`h-0.5 flex-1 ${done || (active && i <= currentIdx) ? 'bg-emerald-500' : 'bg-[rgb(var(--border))]'}`}
                    />
                  )}
                  <span
                    className={[
                      'grid h-7 w-7 shrink-0 place-items-center rounded-full border-2 text-xs font-bold',
                      done
                        ? 'border-emerald-500 bg-emerald-500 text-white'
                        : active && !isStalled
                          ? 'border-brand-600 bg-brand-600 text-white'
                          : 'border-[rgb(var(--border))] bg-[rgb(var(--background))] text-[rgb(var(--muted-foreground))]',
                    ].join(' ')}
                    aria-current={active && !isStalled ? 'step' : undefined}
                  >
                    {done ? '✓' : i + 1}
                  </span>
                  {i < STAGE_ORDER.length - 1 && (
                    <div
                      className={`h-0.5 flex-1 ${done ? 'bg-emerald-500' : 'bg-[rgb(var(--border))]'}`}
                    />
                  )}
                </div>
                <span
                  className={`mt-1.5 text-center text-[11px] font-medium ${active && !isStalled ? 'text-brand-700' : done ? 'text-emerald-600' : 'text-[rgb(var(--muted-foreground))]'}`}
                >
                  {stageLabel(stage)}
                </span>
              </div>
            );
          })}
        </div>

        {/* Stalled warning */}
        {effectiveStage === 'stalled' && (
          <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-700">
            This circle is stalled and needs help. SevaLeaders can mark it active or closed.
          </p>
        )}

        {/* Advance stage — SevaLeader only */}
        {isLeader && available.length > 0 && !showStageForm && (
          <button
            type="button"
            onClick={() => {
              setToStage(available[0] ?? '');
              setShowStageForm(true);
            }}
            className="mt-4 inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-[rgb(var(--border))] px-3 py-1.5 text-xs font-medium hover:bg-[rgb(var(--muted))]"
          >
            Change stage
          </button>
        )}

        {isLeader && showStageForm && (
          <form onSubmit={handleStage} className="mt-4 space-y-2">
            <select
              className={inputCls()}
              value={toStage}
              onChange={(e) => setToStage(e.target.value)}
              aria-label="Move to stage"
              required
            >
              <option value="" disabled>
                Move to…
              </option>
              {available.map((s) => (
                <option key={s} value={s}>
                  {stageLabel(s)}
                </option>
              ))}
            </select>
            <input
              className={inputCls()}
              placeholder="Reason (optional)"
              value={stageReason}
              onChange={(e) => setStageReason(e.target.value)}
              maxLength={500}
            />
            {stageError && (
              <p role="alert" className="text-xs text-red-600">
                {stageError}
              </p>
            )}
            <div className="flex gap-2">
              <button
                type="submit"
                disabled={stagePending || !toStage}
                className="bg-brand-700 hover:bg-brand-800 inline-flex min-h-[36px] items-center rounded-full px-4 py-1.5 text-xs font-semibold text-white disabled:opacity-50"
              >
                {stagePending ? 'Saving…' : 'Move stage'}
              </button>
              <button
                type="button"
                onClick={() => setShowStageForm(false)}
                className="inline-flex min-h-[36px] items-center gap-1 rounded-full border border-[rgb(var(--border))] px-3 py-1.5 text-xs hover:bg-[rgb(var(--muted))]"
              >
                <X size={11} aria-hidden="true" />
                Cancel
              </button>
            </div>
          </form>
        )}
      </div>

      {/* ── IMPACT METRICS ─────────────────────────────────── */}
      <div className="border-t border-[rgb(var(--border))] px-5 py-4">
        <div className="flex items-center justify-between">
          <p className="text-xs font-semibold uppercase tracking-wider text-[rgb(var(--muted-foreground))]">
            Impact <span className="font-normal">({metrics.length})</span>
          </p>
          {isMember && !showImpactForm && (
            <button
              type="button"
              onClick={() => setShowImpactForm(true)}
              className="inline-flex min-h-[32px] items-center gap-1 rounded-full border border-[rgb(var(--border))] px-3 py-1 text-xs font-medium hover:bg-[rgb(var(--muted))]"
            >
              <Plus size={12} aria-hidden="true" />
              Add
            </button>
          )}
        </div>

        {showImpactForm && (
          <form onSubmit={handleImpact} className="mt-3 space-y-2">
            <input
              className={inputCls()}
              placeholder="What was measured? (e.g. Households reached)"
              value={metricName}
              onChange={(e) => setMetricName(e.target.value)}
              required
              maxLength={100}
              autoFocus
            />
            <div className="flex gap-2">
              <input
                className={inputCls()}
                type="number"
                step="any"
                placeholder="Value"
                value={metricValue}
                onChange={(e) => setMetricValue(e.target.value)}
                required
                aria-label="Metric value"
              />
              <input
                className={inputCls()}
                placeholder="Unit (optional, e.g. households)"
                value={metricUnit}
                onChange={(e) => setMetricUnit(e.target.value)}
                maxLength={50}
                aria-label="Unit"
              />
            </div>
            {impactError && (
              <p role="alert" className="text-xs text-red-600">
                {impactError}
              </p>
            )}
            <div className="flex gap-2">
              <button
                type="submit"
                disabled={impactPending}
                className="bg-brand-700 hover:bg-brand-800 inline-flex min-h-[36px] items-center rounded-full px-4 py-1.5 text-xs font-semibold text-white disabled:opacity-50"
              >
                {impactPending ? 'Saving…' : 'Record'}
              </button>
              <button
                type="button"
                onClick={() => setShowImpactForm(false)}
                className="inline-flex min-h-[36px] items-center gap-1 rounded-full border border-[rgb(var(--border))] px-3 py-1.5 text-xs hover:bg-[rgb(var(--muted))]"
              >
                <X size={11} aria-hidden="true" />
                Cancel
              </button>
            </div>
          </form>
        )}

        {metrics.length === 0 ? (
          <p className="mt-3 text-sm text-[rgb(var(--muted-foreground))]">
            No impact recorded yet.
          </p>
        ) : (
          <dl className="mt-3 space-y-2">
            {metrics.map((m) => (
              <div key={m.id} className="flex items-baseline justify-between gap-4">
                <dt className="text-sm text-[rgb(var(--muted-foreground))]">{m.metric_name}</dt>
                <dd className="text-sm font-semibold tabular-nums text-[rgb(var(--foreground))]">
                  {formatValue(m.value, m.unit)}
                </dd>
              </div>
            ))}
          </dl>
        )}
      </div>

      {/* ── TRANSITION HISTORY ─────────────────────────────── */}
      {transitions.length > 0 && (
        <div className="border-t border-[rgb(var(--border))] px-5 py-4">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[rgb(var(--muted-foreground))]">
            History
          </p>
          <ol className="space-y-1.5">
            {transitions.map((t) => (
              <li key={t.id} className="flex items-baseline gap-2 text-xs">
                <span className="shrink-0 text-[rgb(var(--muted-foreground))]">
                  {formatDate(t.occurred_at)}
                </span>
                <span className="text-[rgb(var(--foreground))]">
                  {t.from_stage ? (
                    <>
                      {stageLabel(t.from_stage)} → {stageLabel(t.to_stage)}
                    </>
                  ) : (
                    <>Started in {stageLabel(t.to_stage)}</>
                  )}
                  {t.reason && (
                    <span className="ml-1 text-[rgb(var(--muted-foreground))]">— {t.reason}</span>
                  )}
                </span>
              </li>
            ))}
          </ol>
        </div>
      )}
    </section>
  );
}
