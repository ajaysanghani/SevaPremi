import { describe, it, expect } from 'vitest';
import { renderCompletionCertificate, sha256 } from '../index';

const FIXTURE = {
  certificateId: 'SP-2026-A4F2C9',
  legalFullName: 'Anita Devi',
  localityText: 'Bir, Himachal Pradesh',
  approvedDurationMonths: 6,
  hoursLogged: 540,
  mentorName: 'Ajay Sanghani',
  completionApprovedAtIso: '2026-11-09T10:00:00.000Z',
  appUrl: 'https://sevapremi.in',
};

describe('renderCompletionCertificate', () => {
  it('returns a non-empty Buffer with the PDF magic header', async () => {
    const { buffer } = await renderCompletionCertificate(FIXTURE);
    expect(buffer.byteLength).toBeGreaterThan(1024);
    const head = buffer.subarray(0, 5).toString('ascii');
    expect(head).toBe('%PDF-');
  });

  it('produces a sha256 that matches a fresh hash of the buffer', async () => {
    const { buffer, sha256: digest } = await renderCompletionCertificate(FIXTURE);
    expect(digest).toMatch(/^[a-f0-9]{64}$/);
    expect(digest).toBe(sha256(buffer));
  });

  it('renders different bytes when the certificate id changes', async () => {
    const a = await renderCompletionCertificate(FIXTURE);
    const b = await renderCompletionCertificate({ ...FIXTURE, certificateId: 'SP-2026-DEADBE' });
    expect(a.sha256).not.toBe(b.sha256);
  });

  it('renders different bytes when hours logged changes', async () => {
    const a = await renderCompletionCertificate(FIXTURE);
    const b = await renderCompletionCertificate({ ...FIXTURE, hoursLogged: 500 });
    expect(a.sha256).not.toBe(b.sha256);
  });
});
