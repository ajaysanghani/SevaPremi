'use client';

import { useEffect } from 'react';
import { recordReferralClick } from '../record-click';

export function ReferralClickTracker({ referralCode }: { referralCode: string }) {
  useEffect(() => {
    void recordReferralClick(referralCode);
  }, [referralCode]);

  return null;
}
