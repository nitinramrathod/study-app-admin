import { useEffect, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { CheckCircle2, PlayCircle, Sparkles, Square, Volume2 } from 'lucide-react-native';
import type { StudyLessonPayload } from '../../../shared/contracts';
import { HtmlContent } from '../../components/HtmlContent';
import { LessonDetailSkeleton } from '../../components/SkeletonLoaders';
import { extractYouTubeId, formatRichText, YouTubePlayer } from '../../components/YouTubePlayer';
import { getLessonBySlug } from '../../db/database';
import { useAppStore } from '../../store/useAppStore';
import { playClickSound, speakText, stopSpeech } from '../../utils/soundEffects';

export default function LessonDetailScreen() {
  const router = useRouter();
  const { t } = useTranslation();
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const { globalLanguage, completedSlugs, soundEffectsEnabled, finishStudyLesson } = useAppStore();

  const [lesson, setLesson] = useState<StudyLessonPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [submitted, setSubmitted] = useState(false);
  const [isReading, setIsReading] = useState(false);

  const lang = globalLanguage;
  const alreadyCompleted = slug ? completedSlugs.includes(slug) : false;

  useEffect(() => {
    let cancelled = false;
    if (slug) {
      setLoading(true);
      getLessonBySlug(slug)
        .then((res) => {
          if (!cancelled) setLesson(res);
        })
        .finally(() => {
          if (!cancelled) setLoading(false);
        });
    } else {
      setLoading(false);
    }
    return () => {
      cancelled = true;
      stopSpeech();
    };
  }, [slug]);

  if (loading) return <LessonDetailSkeleton accent="sky" />;

  if (!lesson) {
    return (
      <SafeAreaView
        edges={['bottom', 'left', 'right']}
        className="flex-1 bg-slate-950 items-center justify-center px-6"
      >
        <Text className="text-white text-lg font-extrabold mb-2">Lesson unavailable</Text>
        <Text className="text-slate-400 text-xs text-center mb-5">
          Please sync lessons from the home menu or go back to the Study Room.
        </Text>
        <Pressable
          onPress={() => router.back()}
          className="bg-sky-600 px-5 py-3 rounded-2xl"
        >
          <Text className="text-white font-bold text-sm">{t('backHome')}</Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  const handleToggleReadLesson = () => {
    playClickSound(soundEffectsEnabled);
    if (isReading) {
      stopSpeech();
      setIsReading(false);
      return;
    }
    const parts: string[] = [
      lesson.title[lang],
      lesson.summary[lang],
      ...lesson.sections.map((s) => `${s.heading[lang]}. ${formatRichText(s.contentMarkdown[lang])}`),
      ...lesson.solvedExamples.map(
        (ex) => `${ex.question[lang]}. ${ex.steps[lang].join('. ')}. ${ex.finalAnswer}`
      ),
    ];
    setIsReading(true);
    speakText(parts.join('. '), lang, () => setIsReading(false));
  };

  const videoId = extractYouTubeId(lesson.youtubeUrl);

  const allAnswered =
    lesson.quickCheck.length > 0 &&
    lesson.quickCheck.every((_, i) => answers[i] !== undefined);

  const handleSubmitQuickCheck = async () => {
    playClickSound(soundEffectsEnabled);
    setSubmitted(true);
    const allCorrect = lesson.quickCheck.every((q, i) => answers[i] === q.correctIndex);
    if (allCorrect && !alreadyCompleted) {
      await finishStudyLesson(lesson.slug, lesson.studyPointsReward);
    }
  };

  return (
    <SafeAreaView edges={['bottom', 'left', 'right']} className="flex-1 bg-slate-950">
      <ScrollView className="flex-1 bg-slate-950 px-5 pt-4" contentContainerStyle={{ paddingBottom: 40 }}>
      <Text className="text-white text-2xl font-extrabold mb-2">{lesson.title[lang]}</Text>
      <Text className="text-slate-400 text-sm mb-4 leading-5">{lesson.summary[lang]}</Text>

      {/* Read Lesson Aloud Button */}
      <Pressable
        onPress={handleToggleReadLesson}
        className={`flex-row items-center justify-center py-3 px-4 rounded-2xl mb-5 border ${
          isReading
            ? 'bg-rose-600 border-rose-300'
            : 'bg-sky-600 border-sky-300'
        }`}
      >
        {isReading ? <Square size={16} color="#fff" /> : <Volume2 size={18} color="#fff" />}
        <Text className="text-white font-extrabold text-sm ml-2">
          {isReading ? t('stopReading') : t('readLesson')}
        </Text>
      </Pressable>

      {/* Embedded YouTube Video Lesson (plays directly inside app) */}
      {videoId && (
        <View className="bg-slate-900 border border-rose-500/40 rounded-3xl overflow-hidden mb-5">
          <View className="flex-row items-center px-4 py-2.5 bg-rose-950/40 border-b border-rose-500/20">
            <PlayCircle size={16} color="#fb7185" />
            <Text className="text-rose-300 font-bold text-xs ml-2">{t('videoLesson')}</Text>
          </View>
          <YouTubePlayer videoId={videoId} />
        </View>
      )}

      {/* Sections */}
      {lesson.sections.map((sec, idx) => (
        <View key={idx} className="bg-slate-900 border border-slate-800 rounded-3xl p-5 mb-4">
          <Text className="text-sky-400 text-base font-extrabold mb-2">{sec.heading[lang]}</Text>
          <HtmlContent html={sec.contentMarkdown[lang]} />
          {sec.formulaBox && (
            <View className="bg-slate-950 border border-indigo-500/40 rounded-2xl p-3.5 mt-3">
              <Text className="text-indigo-300 font-mono text-sm font-bold text-center">
                {sec.formulaBox}
              </Text>
            </View>
          )}
        </View>
      ))}

      {/* Solved Examples */}
      {lesson.solvedExamples.length > 0 && (
        <View className="mb-6">
          <Text className="text-white text-lg font-extrabold mb-3">{t('solvedExamples')}</Text>
          {lesson.solvedExamples.map((ex, idx) => (
            <View key={idx} className="bg-slate-900 border border-slate-800 rounded-3xl p-5 mb-3">
              <Text className="text-amber-300 font-bold text-sm mb-2">{ex.question[lang]}</Text>
              {ex.steps[lang].map((step, sIdx) => (
                <Text key={sIdx} className="text-slate-300 text-xs mb-1">
                  • {step}
                </Text>
              ))}
              <Text className="text-emerald-400 font-extrabold text-sm mt-2">
                Ans: {ex.finalAnswer}
              </Text>
            </View>
          ))}
        </View>
      )}

      {/* Practice Quiz Quick Check */}
      {lesson.quickCheck.length > 0 && (
        <View className="bg-indigo-950/30 border border-indigo-800/60 rounded-3xl p-5">
          <View className="flex-row items-center justify-between mb-4">
            <Text className="text-white text-lg font-extrabold">
              {t('quickCheck')} ({lesson.quickCheck.length})
            </Text>
          {alreadyCompleted && (
            <View className="flex-row items-center bg-emerald-950 px-2.5 py-1 rounded-full">
              <CheckCircle2 size={14} color="#34d399" />
              <Text className="text-emerald-400 text-xs font-bold ml-1">{t('completedBadge')}</Text>
            </View>
          )}
        </View>

        {lesson.quickCheck.map((q, qIdx) => (
          <View key={qIdx} className="mb-5">
            <Text className="text-slate-200 font-bold text-sm mb-2.5">
              {qIdx + 1}. {q.question[lang]}
            </Text>
            <View className="flex-row flex-wrap gap-2">
              {q.options.map((opt, oIdx) => {
                const selected = answers[qIdx] === oIdx;
                const isRight = q.correctIndex === oIdx;
                let bg = 'bg-slate-900 border-slate-700';
                if (submitted) {
                  if (isRight) bg = 'bg-emerald-900/70 border-emerald-400';
                  else if (selected) bg = 'bg-rose-900/70 border-rose-400';
                } else if (selected) {
                  bg = 'bg-indigo-600 border-indigo-400';
                }
                return (
                  <Pressable
                    key={oIdx}
                    onPress={() => {
                      if (!submitted) {
                        playClickSound(soundEffectsEnabled);
                        setAnswers((a) => ({ ...a, [qIdx]: oIdx }));
                      }
                    }}
                    className={`px-4 py-2.5 rounded-xl border ${bg}`}
                  >
                    <Text className="text-white font-bold text-xs">{opt}</Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        ))}

        {!submitted ? (
          <Pressable
            disabled={!allAnswered}
            onPress={handleSubmitQuickCheck}
            className={`py-3.5 rounded-2xl flex-row items-center justify-center ${
              allAnswered ? 'bg-indigo-600' : 'bg-slate-800 opacity-50'
            }`}
          >
            <Sparkles size={18} color="#fff" />
            <Text className="text-white font-bold ml-2">
              {t('submitCheck', { pts: lesson.studyPointsReward })}
            </Text>
          </Pressable>
        ) : (
          <Pressable
            onPress={() => {
              playClickSound(soundEffectsEnabled);
              router.back();
            }}
            className="bg-emerald-600 py-3.5 rounded-2xl items-center"
          >
            <Text className="text-white font-bold">{t('backHome')}</Text>
          </Pressable>
        )}
        </View>
      )}
      </ScrollView>
    </SafeAreaView>
  );
}
