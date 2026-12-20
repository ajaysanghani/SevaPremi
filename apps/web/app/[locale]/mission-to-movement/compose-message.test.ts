import { describe, expect, it } from 'vitest';
import { composeMissionMessage } from './compose-message';

describe('composeMissionMessage', () => {
  it('includes what was filled in and leaves out blanks, email and mobile', () => {
    const message = composeMissionMessage({
      fullName: 'Asha',
      email: 'asha@example.com',
      mobile: '9876543210',
      city: 'Pune',
      state: '',
      support: ['Mentors', 'Funding'],
      missionSentence: '  ',
      agreePrivacy: true,
    });
    expect(message.split('\n').slice(1)).toEqual([
      'Name: Asha',
      'City: Pune',
      'Looking for: Mentors, Funding',
    ]);
  });
});
