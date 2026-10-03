import { describe, it, expect } from 'vitest';
import {
  createSubprojectInput,
  createMilestoneInput,
  createTaskInput,
  advanceStageInput,
  recordImpactInput,
} from './c8-circles';

describe('createSubprojectInput', () => {
  it('U1: accepts valid input', () => {
    expect(
      createSubprojectInput.safeParse({ name: 'Community Survey', kind: 'research' }).success,
    ).toBe(true);
  });

  it('U2: rejects empty name', () => {
    expect(createSubprojectInput.safeParse({ name: '', kind: 'outreach' }).success).toBe(false);
  });

  it('U3: rejects unknown kind', () => {
    expect(createSubprojectInput.safeParse({ name: 'Survey', kind: 'invalid_kind' }).success).toBe(
      false,
    );
  });

  it('U4: accepts optional goalMd', () => {
    expect(
      createSubprojectInput.safeParse({ name: 'X', kind: 'other', goalMd: 'Some goal' }).success,
    ).toBe(true);
  });
});

describe('createMilestoneInput', () => {
  it('U5: accepts valid input with date', () => {
    expect(
      createMilestoneInput.safeParse({ title: 'First check-in', targetDate: '2026-07-01' }).success,
    ).toBe(true);
  });

  it('U6: accepts input without a date', () => {
    expect(createMilestoneInput.safeParse({ title: 'First check-in' }).success).toBe(true);
  });

  it('U7: rejects badly formatted date', () => {
    expect(createMilestoneInput.safeParse({ title: 'X', targetDate: '01-07-2026' }).success).toBe(
      false,
    );
  });

  it('U8: accepts empty string date (treated as no date)', () => {
    expect(createMilestoneInput.safeParse({ title: 'X', targetDate: '' }).success).toBe(true);
  });
});

describe('createTaskInput', () => {
  it('U9: accepts minimal input', () => {
    expect(createTaskInput.safeParse({ title: 'Send emails', kind: 'outreach' }).success).toBe(
      true,
    );
  });

  it('U10: rejects empty title', () => {
    expect(createTaskInput.safeParse({ title: '', kind: 'other' }).success).toBe(false);
  });

  it('U11: rejects invalid assignee UUID', () => {
    expect(
      createTaskInput.safeParse({ title: 'X', kind: 'other', assigneeProfileId: 'not-a-uuid' })
        .success,
    ).toBe(false);
  });

  it('U12: accepts empty string assigneeProfileId (treated as unassigned)', () => {
    expect(
      createTaskInput.safeParse({ title: 'X', kind: 'other', assigneeProfileId: '' }).success,
    ).toBe(true);
  });

  it('U13: rejects malformed dueOn date', () => {
    expect(
      createTaskInput.safeParse({ title: 'X', kind: 'other', dueOn: '2026/07/01' }).success,
    ).toBe(false);
  });
});

describe('advanceStageInput', () => {
  it('U14: accepts valid stage', () => {
    expect(advanceStageInput.safeParse({ toStage: 'active' }).success).toBe(true);
  });

  it('U15: accepts all valid stages', () => {
    for (const s of ['forming', 'active', 'stalled', 'closed']) {
      expect(advanceStageInput.safeParse({ toStage: s }).success).toBe(true);
    }
  });

  it('U16: rejects unknown stage', () => {
    expect(advanceStageInput.safeParse({ toStage: 'paused' }).success).toBe(false);
  });

  it('U17: accepts optional reason', () => {
    expect(
      advanceStageInput.safeParse({ toStage: 'active', reason: 'Pilot kicked off' }).success,
    ).toBe(true);
  });

  it('U18: rejects reason over 500 chars', () => {
    expect(
      advanceStageInput.safeParse({ toStage: 'active', reason: 'x'.repeat(501) }).success,
    ).toBe(false);
  });
});

describe('recordImpactInput', () => {
  it('U19: accepts valid metric', () => {
    expect(
      recordImpactInput.safeParse({ metricName: 'Households reached', value: 50 }).success,
    ).toBe(true);
  });

  it('U20: accepts metric with unit', () => {
    expect(
      recordImpactInput.safeParse({ metricName: 'Trees planted', value: 100, unit: 'trees' })
        .success,
    ).toBe(true);
  });

  it('U21: rejects empty metricName', () => {
    expect(recordImpactInput.safeParse({ metricName: '', value: 10 }).success).toBe(false);
  });

  it('U22: rejects non-numeric value', () => {
    expect(
      recordImpactInput.safeParse({ metricName: 'X', value: 'many' as unknown as number }).success,
    ).toBe(false);
  });
});
