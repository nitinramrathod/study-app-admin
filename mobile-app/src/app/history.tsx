import { useEffect, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { getActivityHistory, type ActivityHistoryRecord } from '../db/database';
import { useAppStore } from '../store/useAppStore';

function formatExactDateTime(iso: string): string {
  const d = new Date(iso);
  const datePart = d.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
  const timePart = d.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
  return `${datePart} • ${timePart}`;
}

export default function HistoryScreen() {
  const { t } = useTranslation();
  const activeProfile = useAppStore((s) => s.activeProfile);
  const [entries, setEntries] = useState<ActivityHistoryRecord[]>([]);

  useEffect(() => {
    if (activeProfile) {
      getActivityHistory(activeProfile.id).then(setEntries);
    }
  }, [activeProfile]);

  return (
    <SafeAreaView edges={['bottom', 'left', 'right']} className="flex-1 bg-slate-950">
      <ScrollView className="flex-1 bg-slate-950 px-5 pt-4" contentContainerStyle={{ paddingBottom: 32 }}>
      {entries.length === 0 ? (
        <View className="bg-slate-900 border border-slate-800 rounded-3xl p-6 items-center mt-4">
          <Text className="text-slate-400 text-center text-sm">{t('noSessionsYet')}</Text>
        </View>
      ) : (
        entries.map((item) => {
          const isEnglish = item.subject === 'ENGLISH';
          return (
            <View key={item.id} className="bg-slate-900 border border-slate-800 rounded-2xl p-4 mb-3">
              <View className="flex-row items-center justify-between mb-2">
                <View className="flex-row items-center gap-2">
                  <View
                    className={`px-2.5 py-0.5 rounded-full ${
                      isEnglish ? 'bg-violet-950 border border-violet-500/50' : 'bg-sky-950 border border-sky-500/50'
                    }`}
                  >
                    <Text
                      className={`text-[10px] font-extrabold ${
                        isEnglish ? 'text-violet-300' : 'text-sky-300'
                      }`}
                    >
                      {isEnglish ? 'English' : 'Math'} • Std {item.standard}
                    </Text>
                  </View>
                  <Text className="text-slate-400 text-[10px] font-semibold">
                    {formatExactDateTime(item.created_at)}
                  </Text>
                </View>

                <Text className="text-emerald-400 font-extrabold text-sm">
                  +{item.points_earned} pts
                </Text>
              </View>

              <Text className="text-white font-bold text-sm mb-1">{item.title}</Text>

              <View className="flex-row justify-between items-center">
                <Text className="text-slate-400 text-xs">
                  Accuracy: {item.accuracy_pct}% • Timeouts (Not Given): {item.not_given_count}
                </Text>
              </View>
            </View>
          );
        })
      )}
      </ScrollView>
    </SafeAreaView>
  );
}
