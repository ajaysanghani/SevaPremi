import { iconResponse } from '@/lib/og-logo';

export const size = { width: 32, height: 32 };
export const contentType = 'image/png';

export default function Icon() {
  return iconResponse(32);
}
