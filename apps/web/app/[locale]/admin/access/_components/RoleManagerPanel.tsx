'use client';

import { useState, useTransition } from 'react';
import { Loader2, Search, ShieldAlert, UserPlus, X } from 'lucide-react';
import { Button } from '@sevapremi/ui';
import { grantRole, revokeRole, searchUsers, type UserHit } from '../actions';

export type ActiveRoleRow = {
  id: string;
  userId: string;
  userName: string;
  role: string;
  scopeCategory: string | null;
  grantedByName: string | null;
  grantedAt: string;
  isSelf: boolean;
};

/** Base roles offered in the grant select. `unit_admin` is synthetic — it
 *  reveals a unit picker and composes `unit_admin_<slug>` on submit. */
const BASE_ROLES = [
  'content_admin',
  'moderator',
  'limits_admin',
  'saathi_admin',
  'verifier',
  'steward',
  'super_admin',
  'unit_admin',
] as const;

const UNIT_SLUGS = [
  'membership',
  'milan',
  'yatra',
  'swavikas',
  'kendra',
  'saathi',
  'mentor',
  'sevashop',
] as const;

const ROLE_LABELS: Record<string, string> = {
  super_admin: 'Super-admin',
  content_admin: 'Content admin (editorial)',
  moderator: 'Moderator',
  limits_admin: 'Limits admin',
  saathi_admin: 'Saathi admin',
  verifier: 'Verifier',
  steward: 'Steward',
  unit_admin: 'Unit admin',
};

function fmtDate(value: string): string {
  try {
    return new Date(value).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return value;
  }
}

function prettyRole(role: string): string {
  if (role.startsWith('unit_admin_')) return `Unit admin · ${role.slice('unit_admin_'.length)}`;
  return ROLE_LABELS[role] ?? role;
}

export function RoleManagerPanel({
  activeRoles,
  locale,
}: {
  activeRoles: ActiveRoleRow[];
  locale: string;
}) {
  void locale;
  const [pending, startTransition] = useTransition();

  // --- grant form state ---
  const [query, setQuery] = useState('');
  const [hits, setHits] = useState<UserHit[]>([]);
  const [searching, setSearching] = useState(false);
  const [selected, setSelected] = useState<UserHit | null>(null);
  const [role, setRole] = useState<string>('content_admin');
  const [unitSlug, setUnitSlug] = useState<string>('membership');
  const [scopeCategory, setScopeCategory] = useState('');
  const [confirmSuper, setConfirmSuper] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  async function runSearch() {
    if (query.trim().length < 2) return;
    setSearching(true);
    try {
      setHits(await searchUsers(query));
    } finally {
      setSearching(false);
    }
  }

  function resetForm() {
    setSelected(null);
    setQuery('');
    setHits([]);
    setRole('content_admin');
    setUnitSlug('membership');
    setScopeCategory('');
    setConfirmSuper(false);
  }

  const isSuper = role === 'super_admin';
  const grantDisabled = pending || !selected || (isSuper && !confirmSuper);

  function onGrant() {
    setError(null);
    setNotice(null);
    if (!selected) return;
    const finalRole = role === 'unit_admin' ? `unit_admin_${unitSlug}` : role;
    startTransition(async () => {
      const res = await grantRole({
        userId: selected.id,
        role: finalRole,
        scopeCategory:
          role === 'verifier' && scopeCategory.trim() ? scopeCategory.trim() : undefined,
      });
      if (res.ok) {
        setNotice(
          `Granted ${prettyRole(finalRole)} to ${selected.displayName || selected.username || 'user'}.`,
        );
        resetForm();
      } else {
        setError(res.error);
      }
    });
  }

  function onRevoke(row: ActiveRoleRow) {
    setError(null);
    setNotice(null);
    startTransition(async () => {
      const res = await revokeRole({ roleId: row.id });
      if (res.ok) {
        setNotice(`Revoked ${prettyRole(row.role)} from ${row.userName}.`);
      } else {
        setError(res.error);
      }
    });
  }

  return (
    <div className="space-y-10">
      {/* Status messages */}
      {error ? (
        <div
          role="alert"
          className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-900"
        >
          {error}
        </div>
      ) : null}
      {notice ? (
        <div
          role="status"
          className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900"
        >
          {notice}
        </div>
      ) : null}

      {/* Grant card */}
      <section className="rounded-lg border border-[rgb(var(--border))] bg-white p-5 shadow-sm">
        <h2 className="mb-4 flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-gray-500">
          <UserPlus className="h-4 w-4" aria-hidden="true" />
          Grant a role
        </h2>

        {/* User search / selection */}
        {selected ? (
          <div className="mb-4 flex items-center justify-between rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm">
            <span>
              <strong>
                {selected.displayName || selected.username || selected.id.slice(0, 8)}
              </strong>
              {selected.username ? (
                <span className="text-gray-500"> @{selected.username}</span>
              ) : null}
            </span>
            <button
              type="button"
              onClick={() => setSelected(null)}
              className="inline-flex min-h-[36px] items-center gap-1 rounded-md px-2 text-gray-600 hover:bg-white"
              aria-label="Clear selected user"
            >
              <X className="h-4 w-4" aria-hidden="true" /> Change
            </button>
          </div>
        ) : (
          <div className="mb-4">
            <label htmlFor="user-search" className="mb-1 block text-sm font-medium text-gray-700">
              Find a member
            </label>
            <div className="flex gap-2">
              <input
                id="user-search"
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    void runSearch();
                  }
                }}
                placeholder="Username or name…"
                className="min-h-[44px] flex-1 rounded-md border border-[rgb(var(--border))] px-3 text-sm"
              />
              <Button
                type="button"
                variant="outline"
                onClick={() => void runSearch()}
                disabled={searching}
              >
                {searching ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Search className="h-4 w-4" />
                )}
                <span className="ml-1">Search</span>
              </Button>
            </div>
            {hits.length > 0 ? (
              <ul className="mt-2 divide-y divide-gray-100 rounded-md border border-gray-100">
                {hits.map((h) => (
                  <li key={h.id}>
                    <button
                      type="button"
                      onClick={() => {
                        setSelected(h);
                        setHits([]);
                        setQuery('');
                      }}
                      className="flex min-h-[44px] w-full items-center justify-between px-3 py-2 text-left text-sm hover:bg-emerald-50"
                    >
                      <span>{h.displayName || h.username || h.id.slice(0, 8)}</span>
                      {h.username ? <span className="text-gray-500">@{h.username}</span> : null}
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        )}

        {/* Role + scope */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="role-select" className="mb-1 block text-sm font-medium text-gray-700">
              Role
            </label>
            <select
              id="role-select"
              value={role}
              onChange={(e) => {
                setRole(e.target.value);
                setConfirmSuper(false);
              }}
              className="min-h-[44px] w-full rounded-md border border-[rgb(var(--border))] px-3 text-sm"
            >
              {BASE_ROLES.map((r) => (
                <option key={r} value={r}>
                  {ROLE_LABELS[r]}
                </option>
              ))}
            </select>
          </div>

          {role === 'unit_admin' ? (
            <div>
              <label htmlFor="unit-select" className="mb-1 block text-sm font-medium text-gray-700">
                Unit
              </label>
              <select
                id="unit-select"
                value={unitSlug}
                onChange={(e) => setUnitSlug(e.target.value)}
                className="min-h-[44px] w-full rounded-md border border-[rgb(var(--border))] px-3 text-sm"
              >
                {UNIT_SLUGS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          ) : null}

          {role === 'verifier' ? (
            <div>
              <label
                htmlFor="scope-category"
                className="mb-1 block text-sm font-medium text-gray-700"
              >
                Category scope <span className="text-gray-400">(optional)</span>
              </label>
              <input
                id="scope-category"
                type="text"
                value={scopeCategory}
                onChange={(e) => setScopeCategory(e.target.value)}
                placeholder="e.g. health"
                className="min-h-[44px] w-full rounded-md border border-[rgb(var(--border))] px-3 text-sm"
              />
            </div>
          ) : null}
        </div>

        {/* super_admin confirmation */}
        {isSuper ? (
          <label className="mt-4 flex items-start gap-2 rounded-md border border-amber-200 bg-amber-50 px-3 py-3 text-sm text-amber-900">
            <input
              type="checkbox"
              checked={confirmSuper}
              onChange={(e) => setConfirmSuper(e.target.checked)}
              className="mt-0.5 h-4 w-4"
            />
            <span className="flex items-start gap-1.5">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />I understand
              this grants full platform control across every unit.
            </span>
          </label>
        ) : null}

        <div className="mt-5">
          <Button type="button" onClick={onGrant} disabled={grantDisabled}>
            {pending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <UserPlus className="h-4 w-4" />
            )}
            <span className="ml-1">Grant role</span>
          </Button>
        </div>
      </section>

      {/* Active roles table */}
      <section>
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-gray-500">
          Active roles ({activeRoles.length})
        </h2>
        {activeRoles.length === 0 ? (
          <p className="rounded-lg border border-dashed border-[rgb(var(--border))] px-4 py-8 text-center text-sm text-[rgb(var(--muted-foreground))]">
            No active platform roles yet. Grant one above to get started.
          </p>
        ) : (
          <div className="overflow-x-auto rounded-lg border border-[rgb(var(--border))]">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="bg-[rgb(var(--muted))] text-xs uppercase tracking-wider text-gray-500">
                <tr>
                  <th className="px-4 py-3 font-medium">Member</th>
                  <th className="px-4 py-3 font-medium">Role</th>
                  <th className="px-4 py-3 font-medium">Granted by</th>
                  <th className="px-4 py-3 font-medium">When</th>
                  <th className="px-4 py-3 text-right font-medium">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {activeRoles.map((row) => (
                  <tr key={row.id}>
                    <td className="px-4 py-3">
                      {row.userName}
                      {row.isSelf ? (
                        <span className="ml-1 text-xs text-gray-400">(you)</span>
                      ) : null}
                    </td>
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-medium text-indigo-900">
                        {prettyRole(row.role)}
                      </span>
                      {row.scopeCategory ? (
                        <span className="ml-1 text-xs text-gray-500">· {row.scopeCategory}</span>
                      ) : null}
                    </td>
                    <td className="px-4 py-3 text-gray-600">{row.grantedByName ?? '—'}</td>
                    <td className="px-4 py-3 text-gray-600">{fmtDate(row.grantedAt)}</td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => onRevoke(row)}
                        disabled={pending}
                        className="inline-flex min-h-[36px] items-center rounded-md border border-rose-200 px-3 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-50"
                      >
                        Revoke
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
