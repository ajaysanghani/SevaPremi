import { describe, it, expect } from 'vitest';
import { renderOfferLetter, sha256 } from '../index';

const FIXTURE = {
  applicationReference: 'a1b2c3d4',
  legalFullName: 'Anita Devi',
  localityText: 'Bir, Himachal Pradesh',
  approvedDurationMonths: 6,
  approvedHoursPerWeek: 25,
  mentorName: 'Ajay Sanghani',
  approvedAtIso: '2026-05-09T10:00:00.000Z',
};

describe('renderOfferLetter', () => {
  it('returns a non-empty Buffer with the PDF magic header', async () => {
    const { buffer } = await renderOfferLetter(FIXTURE);
    expect(buffer.byteLength).toBeGreaterThan(1024);
    // PDFs always start with %PDF-
    const head = buffer.subarray(0, 5).toString('ascii');
    expect(head).toBe('%PDF-');
  });

  it('produces a sha256 that matches a fresh hash of the buffer', async () => {
    const { buffer, sha256: digest } = await renderOfferLetter(FIXTURE);
    expect(digest).toMatch(/^[a-f0-9]{64}$/);
    expect(digest).toBe(sha256(buffer));
  });

  it('renders different bytes for two different recipients', async () => {
    const a = await renderOfferLetter(FIXTURE);
    const b = await renderOfferLetter({ ...FIXTURE, legalFullName: 'Different Name' });
    expect(a.sha256).not.toBe(b.sha256);
  });
});
