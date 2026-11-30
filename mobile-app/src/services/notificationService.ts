import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import type {
  ReminderFrequency,
  ReminderSubject,
  StandardNumber,
} from '../../shared/contracts';

try {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowAlert: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
      shouldShowBanner: true,
      shouldShowList: true,
    }),
  });
} catch {
  // Ignore in non-native/test environments
}

export async function syncReminderNotifications(params: {
  frequency: ReminderFrequency;
  subject: ReminderSubject;
  mathDone: boolean;
  englishDone: boolean;
  standard: StandardNumber;
  pendingWords?: number;
  dailyWordTarget?: number;
}): Promise<void> {
  try {
    await Notifications.cancelAllScheduledNotificationsAsync();

    if (params.frequency === 'OFF') return;

    const perms = await Notifications.getPermissionsAsync();
    let granted = perms.granted;
    if (!granted) {
      const req = await Notifications.requestPermissionsAsync();
      granted = req.granted;
    }
    if (!granted) return;

    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('study-reminders', {
        name: 'Study Reminders',
        importance: Notifications.AndroidImportance.HIGH,
        vibrationPattern: [0, 250, 250, 250],
        sound: 'default',
      });
    }

    const fourHoursSeconds = 4 * 60 * 60;
    const periodLabel = params.frequency === 'WEEKLY' ? "this week's" : "today's";

    if (
      (params.subject === 'MATH' || params.subject === 'BOTH') &&
      !params.mathDone
    ) {
      await Notifications.scheduleNotificationAsync({
        content: {
          title: `Math Guru • Std ${params.standard}`,
          body: `Solve ${periodLabel} 5 quick Math problems to stay on track!`,
          data: { route: '/game/play?operation=MIXED&level=1&timer=1&daily=1' },
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
          seconds: fourHoursSeconds,
          repeats: true,
        },
      });
    }

    const pendingWords = params.pendingWords ?? 0;
    const targetWords = params.dailyWordTarget ?? 5;

    if (
      (params.subject === 'ENGLISH' || params.subject === 'BOTH') &&
      !params.englishDone &&
      pendingWords > 0
    ) {
      await Notifications.scheduleNotificationAsync({
        content: {
          title: `English Words • Std ${params.standard}`,
          body: `You have ${pendingWords} of ${targetWords} words left today! Tap to practice.`,
          data: { route: '/english/vocab' },
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
          seconds: fourHoursSeconds,
          repeats: true,
        },
      });
    }
  } catch {
    // Graceful no-op if notifications are unsupported
  }
}
