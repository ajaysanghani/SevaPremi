'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { SMART_HUMAN_ROLES, type SmartHumanRole } from '@sevapremi/validators';
import { ROLE_COPY, type RoleCopy } from '../content';

const STORAGE_KEY = 'sevapremi.kzmp.role';
const DEFAULT_ROLE: SmartHumanRole = 'parent';

type RoleContextValue = {
  role: SmartHumanRole;
  copy: RoleCopy;
  setRole: (role: SmartHumanRole) => void;
};

const RoleContext = createContext<RoleContextValue | null>(null);

function copyFor(role: SmartHumanRole): RoleCopy {
  return ROLE_COPY.find((r) => r.key === role) ?? ROLE_COPY[0]!;
}

function isRole(value: string | null): value is SmartHumanRole {
  return value !== null && (SMART_HUMAN_ROLES as readonly string[]).includes(value);
}

/**
 * Holds the visitor's chosen role for every island on the page: the chips, the
 * primary CTAs, the sticky bar label, the coaching copy and the WhatsApp
 * prefill all read from here.
 *
 * The server always renders the Parent default, so the markup is stable; the
 * stored choice is applied after mount. Storage is per-device and best-effort
 * — a private window or blocked site data simply keeps the default.
 */
export function RoleProvider({ children }: { children: ReactNode }) {
  const [role, setRoleState] = useState<SmartHumanRole>(DEFAULT_ROLE);

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(STORAGE_KEY);
      if (isRole(stored)) setRoleState(stored);
    } catch {
      // Storage unavailable — the default stands.
    }
  }, []);

  const setRole = useCallback((next: SmartHumanRole) => {
    setRoleState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Storage unavailable — the choice still applies for this visit.
    }
  }, []);

  const value = useMemo(() => ({ role, copy: copyFor(role), setRole }), [role, setRole]);

  return <RoleContext.Provider value={value}>{children}</RoleContext.Provider>;
}

export function useRole(): RoleContextValue {
  const ctx = useContext(RoleContext);
  if (!ctx) throw new Error('useRole must be used inside <RoleProvider>');
  return ctx;
}
