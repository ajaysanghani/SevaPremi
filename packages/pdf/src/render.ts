import { createHash } from 'node:crypto';

// SHA-256 helper used by both offer letter and (later) completion certificate.
// Returns lowercase hex matching the DB CHECK pattern `^[a-f0-9]{64}$`.
export function sha256(buffer: Buffer | Uint8Array): string {
  return createHash('sha256').update(buffer).digest('hex');
}
