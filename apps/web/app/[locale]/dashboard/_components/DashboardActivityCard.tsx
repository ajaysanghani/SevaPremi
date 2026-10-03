import { Activity } from 'lucide-react';
import type { MeterPageClass } from '@sevapremi/validators';
import { Link } from '@/i18n/routing';
import { readMeterState, readTier } from '@/lib/meter/server';
import { getMeterSettings } from '@/lib/meter/settings';
import { PAGE_CLASS_LABEL } from '@/lib/meter/config';

/**
 * "Today's activity" — reads the sp_m cookie server-side (no DB) and shows a
 * progress ring + per-class breakdown + an upgrade nudge. The dashboard itself
 * is meter-exempt, so opening it never moves these numbers.
 */
export async function DashboardActivityCard() {
  const [{ tier }, state, settings] = await Promise.all([
    readTier(),
    readMeterState(),
    getMeterSettings(),
  ]);

  const daily = settings.limits[tier].daily;
  const used = state.t;
  const pct = daily > 0 ? Math.min(1, used / daily) : 0;

  // SVG ring geometry.
  const r = 34;
  const circ = 2 * Math.PI * r;
  const offset = circ * (1 - pct);
  const near = pct >= 0.8;

  const tally = (Object.entries(state.c) as [MeterPageClass, number][])
    .filter(([, n]) => n > 0)
    .sort((a, b) => b[1] - a[1]);

  return (
    <section
      aria-labelledby="dash-activity-heading"
      className="rounded-2xl border border-[rgb(var(--border))] bg-white p-6 shadow-sm"
    >
      <div className="flex items-start justify-between">
        <h2
          id="dash-activity-heading"
          className="text-xs font-semibold uppercase tracking-wider text-[rgb(var(--muted-foreground))]"
        >
          Today's activity
        </h2>
        <Activity size={20} className="text-brand-400 shrink-0" aria-hidden="true" />
      </div>

      <div className="mt-4 flex items-center gap-5">
        {/* Progress ring */}
        <div className="relative shrink-0">
          <svg width="84" height="84" viewBox="0 0 84 84" aria-hidden="true">
            <circle cx="42" cy="42" r={r} fill="none" stroke="#e5e7eb" strokeWidth="8" />
            <circle
              cx="42"
              cy="42"
              r={r}
              fill="none"
              stroke={near ? '#d97706' : '#047857'}
              strokeWidth="8"
              strokeLinecap="round"
              strokeDasharray={circ}
              strokeDashoffset={offset}
              transform="rotate(-90 42 42)"
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-lg font-bold tabular-nums text-gray-900">{used}</span>
            <span className="text-[10px] text-[rgb(var(--muted-foreground))]">of {daily}</span>
          </div>
        </div>

        <div className="min-w-0 flex-1">
          {tally.length > 0 ? (
            <ul className="space-y-1">
              {tally.map(([cls, n]) => (
                <li key={cls} className="flex items-center justify-between text-sm text-gray-600">
                  <span className="truncate capitalize">{PAGE_CLASS_LABEL[cls]}</span>
                  <span className="ml-3 shrink-0 tabular-nums">{n}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-[rgb(var(--muted-foreground))]">
              No pages counted yet today. Explore freely — your tally resets at midnight.
            </p>
          )}
        </div>
      </div>

      {tier === 'registered' && (
        <Link
          href={'/membership' as never}
          className="text-brand-700 hover:text-brand-800 mt-4 inline-block text-xs font-medium"
        >
          {near
            ? 'Running low — members get 5× the room for ₹365/yr →'
            : 'Become a member for 5× more browsing · ₹365/yr →'}
        </Link>
      )}
      {tier === 'paid' && (
        <p className="mt-4 text-xs text-[rgb(var(--muted-foreground))]">
          Member access — thanks for keeping SevaPremi independent.
        </p>
      )}
    </section>
  );
}
