/**
 * Validate a post-auth `next` redirect target.
 *
 * Accepts only locale-prefixed, same-origin paths (e.g. `/en/problems/foo`) and
 * rejects absolute URLs, protocol-relative URLs, `javascript:` URIs and Windows
 * path tricks. Centralised here so the auth doorway and its tests share one
 * source of truth (moved out of the retired login-form component).
 */
export function validateNext(next: string | undefined): string | undefined {
  if (!next) return undefined;
  // Reject absolute URLs (`://`) and Windows path tricks (`\`).
  if (next.includes('://') || next.includes('\\')) return undefined;
  // Accept only locale-prefixed same-origin paths: /en, /en/...
  if (!/^\/[a-z]{2}(\/.*)?$/.test(next)) return undefined;
  return next;
}
