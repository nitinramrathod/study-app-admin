import { describe, expect, it, vi } from 'vitest';

vi.mock('react-native', () => ({ Platform: { OS: 'android' } }));
vi.mock('expo-notifications', () => ({
  setNotificationHandler: vi.fn(),
  cancelAllScheduledNotificationsAsync: vi.fn(),
  getPermissionsAsync: vi.fn(),
  requestPermissionsAsync: vi.fn(),
  setNotificationChannelAsync: vi.fn(),
  scheduleNotificationAsync: vi.fn(),
  AndroidImportance: { HIGH: 4 },
  SchedulableTriggerInputTypes: { TIME_INTERVAL: 'timeInterval' },
}));

import { buildReminderPayloads } from '../notificationService';

describe('buildReminderPayloads', () => {
  it('includes active student name and daily task wording for BOTH subjects', () => {
    const res = buildReminderPayloads({
      studentName: 'Aarav',
      frequency: 'DAILY',
      subject: 'BOTH',
      mathDone: false,
      englishDone: false,
      standard: 4,
      pendingWords: 3,
      dailyWordTarget: 5,
      language: 'en',
    });

    expect(res).toHaveLength(2);
    expect(res[0].title).toContain('Aarav');
    expect(res[0].title).toContain('Daily Math Task');
    expect(res[0].body).toContain('Aarav');
    expect(res[0].body).toContain('daily');
    expect(res[0].subject).toBe('MATH');
    expect(res[0].route).toBe('/?subject=MATH');
    expect(res[1].title).toContain('Aarav');
    expect(res[1].title).toContain('Daily English Words');
    expect(res[1].body).toContain('3 of 5');
    expect(res[1].body).toContain('daily');
    expect(res[1].subject).toBe('ENGLISH');
    expect(res[1].route).toBe('/?subject=ENGLISH');
  });

  it('uses weekly task wording when frequency is WEEKLY', () => {
    const res = buildReminderPayloads({
      studentName: 'Diya',
      frequency: 'WEEKLY',
      subject: 'BOTH',
      mathDone: false,
      englishDone: false,
      standard: 7,
      pendingWords: 4,
      dailyWordTarget: 10,
      language: 'en',
    });

    expect(res).toHaveLength(2);
    expect(res[0].title).toContain('Diya');
    expect(res[0].title).toContain('Weekly Math Task');
    expect(res[0].body).toContain('weekly');
    expect(res[1].title).toContain('Weekly English Words');
    expect(res[1].body).toContain('weekly');
    expect(res[1].body).toContain('4 of 10');
  });

  it('skips completed tasks and returns empty when frequency is OFF', () => {
    expect(
      buildReminderPayloads({
        studentName: 'Rohan',
        frequency: 'DAILY',
        subject: 'BOTH',
        mathDone: true,
        englishDone: false,
        standard: 5,
        pendingWords: 2,
        dailyWordTarget: 5,
      })
    ).toHaveLength(1);

    expect(
      buildReminderPayloads({
        studentName: 'Rohan',
        frequency: 'OFF',
        subject: 'BOTH',
        mathDone: false,
        englishDone: false,
        standard: 5,
        pendingWords: 5,
        dailyWordTarget: 5,
      })
    ).toEqual([]);
  });
});
