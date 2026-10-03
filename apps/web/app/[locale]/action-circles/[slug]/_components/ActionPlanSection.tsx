'use client';

import { useState, useTransition } from 'react';
import { useRouter } from '@/i18n/routing';
import { CheckCircle2, Circle, IndianRupee, Plus, X } from 'lucide-react';
import {
  createSubproject,
  createMilestone,
  createTask,
  completeTask,
  completeMilestone,
} from '../actions';

// ---------------------------------------------------------------------------
// Types (plain objects from the RSC; no Drizzle types on the client)
// ---------------------------------------------------------------------------
export type SubprojectRow = {
  id: string;
  kind: string;
  name: string;
  status: string;
  budget_paise: number | null;
};

export type MilestoneRow = {
  id: string;
  subproject_id: string | null;
  title: string;
  target_date: string | null;
  status: string;
  completed_at: string | null;
  budget_paise: number | null;
};

export type TaskRow = {
  id: string;
  subproject_id: string | null;
  milestone_id: string | null;
  title: string;
  kind: string;
  assignee_profile_id: string | null;
  status: string;
  due_on: string | null;
  budget_paise: number | null;
};

export type MemberOption = {
  profileId: string;
  displayName: string;
};

type Props = {
  circleId: string;
  circleSlug: string;
  isMember: boolean;
  subprojects: SubprojectRow[];
  milestones: MilestoneRow[];
  tasks: TaskRow[];
  members: MemberOption[];
};

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
const KIND_LABELS: Record<string, string> = {
  research: 'Research',
  funding: 'Funding',
  events: 'Events',
  promotion: 'Promotion',
  outreach: 'Outreach',
  advocacy: 'Advocacy',
  monitoring: 'Monitoring',
  legal_action: 'Legal',
  procurement: 'Procurement',
  other: 'Other',
};

const TASK_KIND_LABELS: Record<string, string> = {
  crowdfund: 'Crowdfund',
  vendor_hire: 'Hire vendor',
  volunteer: 'Volunteer',
  docs: 'Docs',
  event: 'Event',
  outreach: 'Outreach',
  other: 'Task',
};

function formatRupees(paise: number | null | undefined): string {
  if (paise == null || paise === 0) return '';
  return `₹${Math.round(paise / 100).toLocaleString('en-IN')}`;
}

function parseBudget(raw: string): number | undefined {
  const n = parseInt(raw.replace(/,/g, ''), 10);
  return isNaN(n) || n < 0 ? undefined : n;
}

// ---------------------------------------------------------------------------
// Shared UI helpers
// ---------------------------------------------------------------------------
function SectionHeader({
  title,
  count,
  onAdd,
  adding,
}: {
  title: string;
  count: number;
  onAdd?: () => void;
  adding?: boolean;
}) {
  return (
    <div className="flex items-center justify-between px-5 py-3">
      <p className="text-xs font-semibold uppercase tracking-wider text-[rgb(var(--muted-foreground))]">
        {title} <span className="font-normal">({count})</span>
      </p>
      {onAdd && !adding && (
        <button
          type="button"
          onClick={onAdd}
          className="inline-flex min-h-[32px] items-center gap-1 rounded-full border border-[rgb(var(--border))] px-3 py-1 text-xs font-medium hover:bg-[rgb(var(--muted))]"
          aria-label={`Add ${title.toLowerCase()}`}
        >
          <Plus size={12} aria-hidden="true" />
          Add
        </button>
      )}
    </div>
  );
}

function inputCls() {
  return 'focus:border-brand-500 w-full rounded-lg border border-[rgb(var(--border))] bg-[rgb(var(--muted))]/30 px-3 py-2 text-sm text-[rgb(var(--foreground))] outline-none focus:ring-1';
}

function BudgetInput({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <div className="relative">
      <span className="absolute inset-y-0 left-3 flex items-center text-sm text-[rgb(var(--muted-foreground))]">
        ₹
      </span>
      <input
        type="number"
        min={0}
        step={1}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Budget (optional)"
        className="focus:border-brand-500 w-full rounded-lg border border-[rgb(var(--border))] bg-[rgb(var(--muted))]/30 py-2 pl-7 pr-3 text-sm text-[rgb(var(--foreground))] outline-none focus:ring-1"
        aria-label="Budget in rupees"
      />
    </div>
  );
}

function FormRow({ children }: { children: React.ReactNode }) {
  return <div className="space-y-2 px-5 pb-4">{children}</div>;
}

function FormActions({
  pending,
  onCancel,
  label,
}: {
  pending: boolean;
  onCancel: () => void;
  label: string;
}) {
  return (
    <div className="flex items-center gap-2 pt-1">
      <button
        type="submit"
        disabled={pending}
        className="bg-brand-700 hover:bg-brand-800 inline-flex min-h-[36px] items-center rounded-full px-4 py-1.5 text-xs font-semibold text-white disabled:opacity-50"
      >
        {pending ? 'Saving…' : label}
      </button>
      <button
        type="button"
        onClick={onCancel}
        className="inline-flex min-h-[36px] items-center gap-1 rounded-full border border-[rgb(var(--border))] px-3 py-1.5 text-xs hover:bg-[rgb(var(--muted))]"
      >
        <X size={11} aria-hidden="true" />
        Cancel
      </button>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Main component
// ---------------------------------------------------------------------------
export function ActionPlanSection({
  circleId,
  circleSlug,
  isMember,
  subprojects,
  milestones,
  tasks,
  members,
}: Props) {
  const router = useRouter();

  // Subproject form
  const [showSP, setShowSP] = useState(false);
  const [spName, setSpName] = useState('');
  const [spKind, setSpKind] = useState('other');
  const [spBudget, setSpBudget] = useState('');
  const [spError, setSpError] = useState<string | null>(null);
  const [spPending, startSP] = useTransition();

  // Milestone form
  const [showMS, setShowMS] = useState(false);
  const [msTitle, setMsTitle] = useState('');
  const [msDate, setMsDate] = useState('');
  const [msBudget, setMsBudget] = useState('');
  const [msError, setMsError] = useState<string | null>(null);
  const [msPending, startMS] = useTransition();

  // Task form
  const [showTask, setShowTask] = useState(false);
  const [taskTitle, setTaskTitle] = useState('');
  const [taskKind, setTaskKind] = useState('other');
  const [taskAssignee, setTaskAssignee] = useState('');
  const [taskDue, setTaskDue] = useState('');
  const [taskBudget, setTaskBudget] = useState('');
  const [taskError, setTaskError] = useState<string | null>(null);
  const [taskPending, startTask] = useTransition();

  const assigneeMap = new Map(members.map((m) => [m.profileId, m.displayName]));

  function refresh() {
    router.refresh();
  }

  function handleSP(e: React.FormEvent) {
    e.preventDefault();
    startSP(async () => {
      setSpError(null);
      const res = await createSubproject(circleId, {
        name: spName,
        kind: spKind,
        budgetInr: parseBudget(spBudget),
      });
      if (!res.ok) {
        setSpError(res.error);
        return;
      }
      setSpName('');
      setSpKind('other');
      setSpBudget('');
      setShowSP(false);
      refresh();
    });
  }

  function handleMS(e: React.FormEvent) {
    e.preventDefault();
    startMS(async () => {
      setMsError(null);
      const res = await createMilestone(circleId, circleSlug, {
        title: msTitle,
        targetDate: msDate || undefined,
        budgetInr: parseBudget(msBudget),
      });
      if (!res.ok) {
        setMsError(res.error);
        return;
      }
      setMsTitle('');
      setMsDate('');
      setMsBudget('');
      setShowMS(false);
      refresh();
    });
  }

  function handleTask(e: React.FormEvent) {
    e.preventDefault();
    startTask(async () => {
      setTaskError(null);
      const res = await createTask(circleId, circleSlug, {
        title: taskTitle,
        kind: taskKind,
        assigneeProfileId: taskAssignee || undefined,
        dueOn: taskDue || undefined,
        budgetInr: parseBudget(taskBudget),
      });
      if (!res.ok) {
        setTaskError(res.error);
        return;
      }
      setTaskTitle('');
      setTaskKind('other');
      setTaskAssignee('');
      setTaskDue('');
      setTaskBudget('');
      setShowTask(false);
      refresh();
    });
  }

  function handleCompleteTask(taskId: string) {
    startTask(async () => {
      await completeTask(taskId, circleSlug);
      refresh();
    });
  }

  function handleCompleteMS(milestoneId: string) {
    startMS(async () => {
      await completeMilestone(milestoneId, circleSlug);
      refresh();
    });
  }

  // Budget rollup across all items
  const totalBudgetPaise =
    subprojects.reduce((s, sp) => s + (sp.budget_paise ?? 0), 0) +
    milestones.reduce((s, m) => s + (m.budget_paise ?? 0), 0) +
    tasks.reduce((s, t) => s + (t.budget_paise ?? 0), 0);

  const totalItems = subprojects.length + milestones.length + tasks.length;

  return (
    <section
      aria-labelledby="action-plan-heading"
      className="rounded-xl border border-[rgb(var(--border))] bg-[rgb(var(--card))]"
    >
      {/* Heading + budget rollup */}
      <div className="flex items-center justify-between p-5 pb-3">
        <h2
          id="action-plan-heading"
          className="text-sm font-semibold uppercase tracking-wide text-[rgb(var(--muted-foreground))]"
        >
          Action Plan
        </h2>
        {totalBudgetPaise > 0 ? (
          <span className="flex items-center gap-1 text-sm font-semibold text-[rgb(var(--foreground))]">
            <IndianRupee size={13} aria-hidden="true" />
            {Math.round(totalBudgetPaise / 100).toLocaleString('en-IN')} committed
          </span>
        ) : (
          totalItems === 0 &&
          !isMember && (
            <span className="text-xs text-[rgb(var(--muted-foreground))]">Join to contribute</span>
          )
        )}
      </div>

      {/* ── TASKS ──────────────────────────────────────────── */}
      <div className="border-t border-[rgb(var(--border))]">
        <SectionHeader
          title="Tasks"
          count={tasks.length}
          onAdd={isMember ? () => setShowTask(true) : undefined}
          adding={showTask}
        />

        {showTask && (
          <FormRow>
            <form onSubmit={handleTask} className="space-y-2">
              <input
                className={inputCls()}
                placeholder="Task title"
                value={taskTitle}
                onChange={(e) => setTaskTitle(e.target.value)}
                required
                maxLength={200}
                autoFocus
              />
              <div className="flex gap-2">
                <select
                  className={inputCls()}
                  value={taskKind}
                  onChange={(e) => setTaskKind(e.target.value)}
                  aria-label="Task type"
                >
                  {Object.entries(TASK_KIND_LABELS).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </select>
                <input
                  className={inputCls()}
                  type="date"
                  value={taskDue}
                  onChange={(e) => setTaskDue(e.target.value)}
                  aria-label="Due date"
                />
              </div>
              {members.length > 0 && (
                <select
                  className={inputCls()}
                  value={taskAssignee}
                  onChange={(e) => setTaskAssignee(e.target.value)}
                  aria-label="Assignee"
                >
                  <option value="">Unassigned</option>
                  {members.map((m) => (
                    <option key={m.profileId} value={m.profileId}>
                      {m.displayName}
                    </option>
                  ))}
                </select>
              )}
              <BudgetInput value={taskBudget} onChange={setTaskBudget} />
              {taskError && (
                <p role="alert" className="text-xs text-red-600">
                  {taskError}
                </p>
              )}
              <FormActions
                pending={taskPending}
                onCancel={() => setShowTask(false)}
                label="Add task"
              />
            </form>
          </FormRow>
        )}

        {tasks.length === 0 ? (
          <p className="px-5 pb-4 text-sm text-[rgb(var(--muted-foreground))]">No tasks yet.</p>
        ) : (
          <ul className="space-y-1 px-5 pb-4">
            {tasks.map((t) => {
              const done = t.status === 'done';
              return (
                <li key={t.id} className="flex items-start gap-3 py-1">
                  {isMember && !done ? (
                    <button
                      type="button"
                      onClick={() => handleCompleteTask(t.id)}
                      className="mt-0.5 shrink-0 text-[rgb(var(--muted-foreground))] hover:text-emerald-600"
                      aria-label={`Mark "${t.title}" done`}
                    >
                      <Circle size={16} aria-hidden="true" />
                    </button>
                  ) : (
                    <CheckCircle2
                      size={16}
                      className={`mt-0.5 shrink-0 ${done ? 'text-emerald-600' : 'text-[rgb(var(--muted-foreground))]'}`}
                      aria-hidden="true"
                    />
                  )}
                  <div className="min-w-0 flex-1">
                    <span
                      className={`text-sm ${done ? 'text-[rgb(var(--muted-foreground))] line-through' : 'text-[rgb(var(--foreground))]'}`}
                    >
                      {t.title}
                    </span>
                    <div className="mt-0.5 flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-[rgb(var(--muted-foreground))]">
                      {t.assignee_profile_id && (
                        <span>{assigneeMap.get(t.assignee_profile_id) ?? '…'}</span>
                      )}
                      {t.due_on && <span>Due {t.due_on}</span>}
                      {t.kind !== 'other' && <span>{TASK_KIND_LABELS[t.kind] ?? t.kind}</span>}
                      {t.budget_paise != null && t.budget_paise > 0 && (
                        <span className="font-medium text-[rgb(var(--foreground))]">
                          {formatRupees(t.budget_paise)}
                        </span>
                      )}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {/* ── MILESTONES ─────────────────────────────────────── */}
      <div className="border-t border-[rgb(var(--border))]">
        <SectionHeader
          title="Milestones"
          count={milestones.length}
          onAdd={isMember ? () => setShowMS(true) : undefined}
          adding={showMS}
        />

        {showMS && (
          <FormRow>
            <form onSubmit={handleMS} className="space-y-2">
              <input
                className={inputCls()}
                placeholder="Milestone title"
                value={msTitle}
                onChange={(e) => setMsTitle(e.target.value)}
                required
                maxLength={200}
                autoFocus
              />
              <input
                className={inputCls()}
                type="date"
                value={msDate}
                onChange={(e) => setMsDate(e.target.value)}
                aria-label="Target date"
              />
              <BudgetInput value={msBudget} onChange={setMsBudget} />
              {msError && (
                <p role="alert" className="text-xs text-red-600">
                  {msError}
                </p>
              )}
              <FormActions
                pending={msPending}
                onCancel={() => setShowMS(false)}
                label="Add milestone"
              />
            </form>
          </FormRow>
        )}

        {milestones.length === 0 ? (
          <p className="px-5 pb-4 text-sm text-[rgb(var(--muted-foreground))]">
            No milestones yet.
          </p>
        ) : (
          <ul className="space-y-1 px-5 pb-4">
            {milestones.map((m) => {
              const done = m.status === 'done' || !!m.completed_at;
              return (
                <li key={m.id} className="flex items-start gap-3 py-1">
                  {isMember && !done ? (
                    <button
                      type="button"
                      onClick={() => handleCompleteMS(m.id)}
                      className="mt-0.5 shrink-0 text-[rgb(var(--muted-foreground))] hover:text-emerald-600"
                      aria-label={`Mark "${m.title}" done`}
                    >
                      <Circle size={16} aria-hidden="true" />
                    </button>
                  ) : (
                    <CheckCircle2
                      size={16}
                      className={`mt-0.5 shrink-0 ${done ? 'text-emerald-600' : 'text-[rgb(var(--muted-foreground))]'}`}
                      aria-hidden="true"
                    />
                  )}
                  <div className="min-w-0 flex-1">
                    <span
                      className={`text-sm font-medium ${done ? 'text-[rgb(var(--muted-foreground))] line-through' : 'text-[rgb(var(--foreground))]'}`}
                    >
                      {m.title}
                    </span>
                    <div className="mt-0.5 flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-[rgb(var(--muted-foreground))]">
                      {m.target_date && <span>Target: {m.target_date}</span>}
                      {m.budget_paise != null && m.budget_paise > 0 && (
                        <span className="font-medium text-[rgb(var(--foreground))]">
                          {formatRupees(m.budget_paise)}
                        </span>
                      )}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {/* ── SUBPROJECTS ────────────────────────────────────── */}
      <div className="border-t border-[rgb(var(--border))]">
        <SectionHeader
          title="Subprojects"
          count={subprojects.length}
          onAdd={isMember ? () => setShowSP(true) : undefined}
          adding={showSP}
        />

        {showSP && (
          <FormRow>
            <form onSubmit={handleSP} className="space-y-2">
              <input
                className={inputCls()}
                placeholder="Subproject name"
                value={spName}
                onChange={(e) => setSpName(e.target.value)}
                required
                maxLength={200}
                autoFocus
              />
              <select
                className={inputCls()}
                value={spKind}
                onChange={(e) => setSpKind(e.target.value)}
                aria-label="Subproject type"
              >
                {Object.entries(KIND_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
              <BudgetInput value={spBudget} onChange={setSpBudget} />
              {spError && (
                <p role="alert" className="text-xs text-red-600">
                  {spError}
                </p>
              )}
              <FormActions
                pending={spPending}
                onCancel={() => setShowSP(false)}
                label="Add subproject"
              />
            </form>
          </FormRow>
        )}

        {subprojects.length === 0 ? (
          <p className="px-5 pb-4 text-sm text-[rgb(var(--muted-foreground))]">
            No subprojects yet.
          </p>
        ) : (
          <ul className="space-y-1.5 px-5 pb-4">
            {subprojects.map((sp) => (
              <li
                key={sp.id}
                className="flex items-center gap-3 rounded-lg border border-[rgb(var(--border))] px-3 py-2"
              >
                <span className="rounded-full bg-[rgb(var(--muted))] px-2 py-0.5 text-[11px] font-medium text-[rgb(var(--muted-foreground))]">
                  {KIND_LABELS[sp.kind] ?? sp.kind}
                </span>
                <span className="flex-1 text-sm text-[rgb(var(--foreground))]">{sp.name}</span>
                {sp.budget_paise != null && sp.budget_paise > 0 && (
                  <span className="text-xs font-medium text-[rgb(var(--foreground))]">
                    {formatRupees(sp.budget_paise)}
                  </span>
                )}
                <span className="text-xs capitalize text-[rgb(var(--muted-foreground))]">
                  {sp.status}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
