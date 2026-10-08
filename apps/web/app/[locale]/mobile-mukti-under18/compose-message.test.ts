import { describe, it, expect } from 'vitest';
import { smartHumanComposeSchema, type SmartHumanComposeInput } from '@sevapremi/validators';
import { composeMessage, roleLabel, shareLink, shareText, PAGE_URL } from './compose-message';

const base: SmartHumanComposeInput = {
  name: 'Asha Patil',
  role: 'teacher',
  place: 'Patdi',
  pilot: 'yes',
  message: 'We have a Marathi-medium school with 120 children.',
};

describe('composeMessage', () => {
  it('is deterministic — the same form always produces the same message', () => {
    expect(composeMessage(base)).toBe(composeMessage(base));
  });

  it('carries the role, the village and the pilot answer', () => {
    const message = composeMessage(base);
    expect(message).toContain('I am a: Teacher');
    expect(message).toContain('Village / City: Patdi');
    expect(message).toContain('Interested in piloting: Yes');
    expect(message).toContain('Name: Asha Patil');
    expect(message).toContain(base.message);
    expect(message).toContain(PAGE_URL);
  });

  it('says "Not yet" rather than "No" when someone is only following', () => {
    expect(composeMessage({ ...base, pilot: 'no' })).toContain('Interested in piloting: Not yet');
  });

  it('labels each role the way the visitor described themselves', () => {
    expect(roleLabel('parent')).toBe('Parent');
    expect(roleLabel('community_leader')).toBe('Community leader');
    expect(roleLabel('youth_mentor')).toBe('Youth mentor');
    expect(roleLabel('ngo')).toBe('NGO team');
  });

  it('heads the message with the block it was sent from', () => {
    expect(composeMessage(base, 'workshop')).toContain(
      'Mobile Mukti Under 18 — co-creation workshop',
    );
    expect(composeMessage(base, 'suggestion')).toContain('Mobile Mukti Under 18 — a suggestion');
  });

  it('drops the free-text block when nothing was typed', () => {
    const message = composeMessage({ ...base, message: '   ' });
    expect(message).not.toContain('Anything you want to add');
    expect(message).toContain('Name: Asha Patil');
  });

  it('trims what the visitor typed', () => {
    const parsed = smartHumanComposeSchema.parse({ ...base, name: '  Asha  ', place: ' Patdi ' });
    expect(composeMessage(parsed)).toContain('Name: Asha');
    expect(composeMessage(parsed)).toContain('Village / City: Patdi');
  });

  it('survives a round trip through encodeURIComponent', () => {
    const message = composeMessage(base);
    expect(decodeURIComponent(encodeURIComponent(message))).toBe(message);
  });
});

describe('share links', () => {
  it('tags each channel on the canonical URL', () => {
    expect(shareLink('whatsapp')).toBe(`${PAGE_URL}?ref=whatsapp`);
    expect(shareLink('copy')).toBe(`${PAGE_URL}?ref=copy`);
    expect(shareLink('qr')).toBe(`${PAGE_URL}?ref=qr`);
  });

  it('writes the share text to a parent, with the link at the end', () => {
    const text = shareText('whatsapp');
    expect(text).toContain('No app, nothing being sold');
    expect(text.endsWith(shareLink('whatsapp'))).toBe(true);
  });
});
