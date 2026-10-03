import { describe, it, expect } from 'vitest';
import {
  BLUEPRINT_SECTION_KINDS,
  blueprintSectionInput,
  blueprintSectionsInput,
  isPremiumSectionDefault,
} from './blueprint-section';

describe('blueprint sections', () => {
  it('exposes exactly the 7 section kinds', () => {
    expect(BLUEPRINT_SECTION_KINDS).toEqual([
      'problem_dossier',
      'solution_blueprint',
      'playbook',
      'sop',
      'roles',
      'tools',
      'metrics',
    ]);
  });

  it('premium defaults: playbook/sop/tools are premium, the rest free', () => {
    expect(isPremiumSectionDefault('playbook')).toBe(true);
    expect(isPremiumSectionDefault('sop')).toBe(true);
    expect(isPremiumSectionDefault('tools')).toBe(true);
    expect(isPremiumSectionDefault('problem_dossier')).toBe(false);
    expect(isPremiumSectionDefault('solution_blueprint')).toBe(false);
    expect(isPremiumSectionDefault('roles')).toBe(false);
    expect(isPremiumSectionDefault('metrics')).toBe(false);
  });

  it('accepts a valid section', () => {
    const r = blueprintSectionInput.safeParse({
      section_kind: 'playbook',
      body_md: 'Phase 1…',
      position: 2,
    });
    expect(r.success).toBe(true);
  });

  it('rejects an unknown section_kind', () => {
    expect(blueprintSectionInput.safeParse({ section_kind: 'nope' }).success).toBe(false);
  });

  it('rejects more than 7 sections in a set', () => {
    const sections = Array.from({ length: 8 }, () => ({ section_kind: 'sop', body_md: '' }));
    const r = blueprintSectionsInput.safeParse({
      blueprint_content_id: '00000000-0000-0000-0000-000000000001',
      sections,
    });
    expect(r.success).toBe(false);
  });
});
