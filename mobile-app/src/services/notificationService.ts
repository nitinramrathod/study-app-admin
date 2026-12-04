import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import type {
  LanguageCode,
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

export interface ReminderSyncParams {
  studentName: string;
  frequency: ReminderFrequency;
  subject: ReminderSubject;
  mathDone: boolean;
  englishDone: boolean;
  standard: StandardNumber;
  pendingWords?: number;
  dailyWordTarget?: number;
  language?: LanguageCode;
}

export interface ScheduledReminderPayload {
  title: string;
  body: string;
  route: string;
  subject: 'MATH' | 'ENGLISH';
}

export function buildReminderPayloads(params: ReminderSyncParams): ScheduledReminderPayload[] {
  if (params.frequency === 'OFF') return [];

  const safeName = params.studentName.trim() || 'Champion';
  const isWeekly = params.frequency === 'WEEKLY';
  const lang: LanguageCode = params.language ?? 'en';
  const payloads: ScheduledReminderPayload[] = [];

  if ((params.subject === 'MATH' || params.subject === 'BOTH') && !params.mathDone) {
    payloads.push({
      title:
        lang === 'hi'
          ? isWeekly
            ? `📅 ${safeName} • साप्ताहिक गणित लक्ष्य (कक्षा ${params.standard})`
            : `⏰ ${safeName} • दैनिक गणित लक्ष्य (कक्षा ${params.standard})`
          : isWeekly
            ? `📅 ${safeName} • Weekly Math Task (Std ${params.standard})`
            : `⏰ ${safeName} • Daily Math Task (Std ${params.standard})`,
      body:
        lang === 'hi'
          ? isWeekly
            ? `नमस्ते ${safeName}! अपना साप्ताहिक गणित कार्य पूरा करने के लिए 5 प्रश्न हल करें!`
            : `नमस्ते ${safeName}! अपना दैनिक गणित कार्य पूरा करने के लिए आज के 5 प्रश्न हल करें!`
          : isWeekly
            ? `Hi ${safeName}! Complete your weekly 5-question Math task to reach your goal!`
            : `Hi ${safeName}! Complete your daily 5-question Math task to keep your streak!`,
      route: '/?subject=MATH',
      subject: 'MATH',
    });
  }

  const targetWords = params.dailyWordTarget ?? 5;
  const pendingWords = params.pendingWords ?? 0;

  if (
    (params.subject === 'ENGLISH' || params.subject === 'BOTH') &&
    !params.englishDone &&
    pendingWords > 0
  ) {
    payloads.push({
      title:
        lang === 'hi'
          ? isWeekly
            ? `📖 ${safeName} • साप्ताहिक अंग्रेजी शब्द (कक्षा ${params.standard})`
            : `📖 ${safeName} • दैनिक अंग्रेजी शब्द (कक्षा ${params.standard})`
          : isWeekly
            ? `📖 ${safeName} • Weekly English Words (Std ${params.standard})`
            : `📖 ${safeName} • Daily English Words (Std ${params.standard})`,
      body:
        lang === 'hi'
          ? isWeekly
            ? `नमस्ते ${safeName}! आपके साप्ताहिक अंग्रेजी शब्द कार्य के ${pendingWords}/${targetWords} शब्द बाकी हैं।`
            : `नमस्ते ${safeName}! आपके दैनिक अंग्रेजी शब्द कार्य के ${pendingWords}/${targetWords} शब्द बाकी हैं।`
          : isWeekly
            ? `Hi ${safeName}! Complete your weekly English task — ${pendingWords} of ${targetWords} words left!`
            : `Hi ${safeName}! Complete your daily English task — ${pendingWords} of ${targetWords} words left today!`,
      route: '/?subject=ENGLISH',
      subject: 'ENGLISH',
    });
  }

  return payloads;
}

export async function syncReminderNotifications(params: ReminderSyncParams): Promise<void> {
  try {
    await Notifications.cancelAllScheduledNotificationsAsync();

    const payloads = buildReminderPayloads(params);
    if (payloads.length === 0) return;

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

    for (const item of payloads) {
      await Notifications.scheduleNotificationAsync({
        content: {
          title: item.title,
          body: item.body,
          data: { route: item.route, subject: item.subject },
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
