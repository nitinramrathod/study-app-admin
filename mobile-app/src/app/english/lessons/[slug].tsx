import { useEffect, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { CheckCircle2, PlayCircle, Sparkles, Square, Volume2 } from 'lucide-react-native';
import type { EnglishLessonPayload } from '../../../../shared/contracts';
import { HtmlContent } from '../../../components/HtmlContent';
import { LessonDetailSkeleton } from '../../../components/SkeletonLoaders';
import { extractYouTubeId, formatRichText, YouTubePlayer } from '../../../components/YouTubePlayer';
import { getEnglishLessonBySlug } from '../../../db/database';
import { useAppStore } from '../../../store/useAppStore';
import { playClickSound, speakText, stopSpeech } from '../../../utils/soundEffects';

export default function EnglishLessonDetailScreen() {
  const router = useRouter();
  const { t } = useTranslation();
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const { globalLanguage, completedSlugs, soundEffectsEnabled, finishEnglishLesson } =
    useAppStore();

  const [lesson, setLesson] = useState<EnglishLessonPayload | null>(null);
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
      getEnglishLessonBySlug(slug)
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

  if (loading) return <LessonDetailSkeleton accent="violet" />;

  if (!lesson) {
    return (
      <SafeAreaView
        edges={['bottom', 'left', 'right']}
        className="flex-1 bg-slate-950 items-center justify-center px-6"
      >
        <Text className="text-white text-lg font-extrabold mb-2">Lesson unavailable</Text>
        <Text className="text-slate-400 text-xs text-center mb-5">
          Please sync English lessons from the home menu or go back.
        </Text>
        <Pressable
          onPress={() => router.back()}
          className="bg-violet-600 px-5 py-3 rounded-2xl"
        >
          <Text className="text-white font-bold text-sm">{t('backHome')}</Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  const videoId = extractYouTubeId(lesson.youtubeUrl);
  const allAnswered =
    lesson.basicQuestions.length > 0 &&
    lesson.basicQuestions.every((_, i) => answers[i] !== undefined);

  const handleToggleRead = () => {
    playClickSound(soundEffectsEnabled);
    if (isReading) {
      stopSpeech();
      setIsReading(false);
      return;
    }
    const parts = [
      lesson.title[lang],
      lesson.summary[lang],
      ...lesson.theoryPoints.map((p) => `${p.heading[lang]}. ${formatRichText(p.explanation[lang])}`),
      ...lesson.examples.map((ex) => `${ex.en}. ${ex.hi}`),
    ];
    setIsReading(true);
    speakText(parts.join('. '), lang, () => setIsReading(false));
  };

  const handleSubmitQuiz = async () => {
    playClickSound(soundEffectsEnabled);
    setSubmitted(true);
    const correctCount = lesson.basicQuestions.filter(
      (q, i) => answers[i] === q.correctIndex
    ).length;
    if (correctCount >= Math.ceil(lesson.basicQuestions.length * 0.6) && !alreadyCompleted) {
      await finishEnglishLesson(
        lesson.slug,
        lesson.title.en,
        lesson.standard,
        lesson.studyPointsReward
      );
    }
  };

  return (
    <SafeAreaView edges={['bottom', 'left', 'right']} className="flex-1 bg-slate-950">
      <ScrollView className="flex-1 bg-slate-950 px-5 pt-4" contentContainerStyle={{ paddingBottom: 40 }}>
      <Text className="text-white text-2xl font-extrabold mb-2">{lesson.title[lang]}</Text>
      <Text className="text-slate-400 text-sm mb-4 leading-5">{lesson.summary[lang]}</Text>

      <Pressable
        onPress={handleToggleRead}
        className={`flex-row items-center justify-center py-3 px-4 rounded-2xl mb-5 border ${
          isReading ? 'bg-rose-600 border-rose-300' : 'bg-sky-600 border-sky-300'
        }`}
      >
        {isReading ? <Square size={16} color="#fff" /> : <Volume2 size={18} color="#fff" />}
        <Text className="text-white font-extrabold text-sm ml-2">
          {isReading ? t('stopReading') : t('readLesson')}
        </Text>
      </Pressable>

      {videoId && (
        <View className="bg-slate-900 border border-rose-500/40 rounded-3xl overflow-hidden mb-5">
          <View className="flex-row items-center px-4 py-2.5 bg-rose-950/40 border-b border-rose-500/20">
            <PlayCircle size={16} color="#fb7185" />
            <Text className="text-rose-300 font-bold text-xs ml-2">{t('videoLesson')}</Text>
          </View>
          <YouTubePlayer videoId={videoId} />
        </View>
      )}

      {/* 1. Simple Theoretical Study Points */}
      {lesson.theoryPoints.map((pt, idx) => (
        <View key={idx} className="bg-slate-900 border border-slate-800 rounded-3xl p-5 mb-4">
          <Text className="text-violet-400 text-base font-extrabold mb-2">{pt.heading[lang]}</Text>
          <HtmlContent html={pt.explanation[lang]} />
          {pt.ruleHighlight && (
            <View className="bg-slate-950 border border-violet-500/40 rounded-2xl p-3 mt-3">
              <Text className="text-amber-300 font-bold text-xs text-center">
                ✨ {pt.ruleHighlight}
              </Text>
            </View>
          )}
        </View>
      ))}

      {/* 2. Illustrated Examples */}
      {lesson.examples.length > 0 && (
        <View className="mb-6">
          <Text className="text-white text-lg font-extrabold mb-3">{t('solvedExamples')}</Text>
          {lesson.examples.map((ex, idx) => (
            <View key={idx} className="bg-slate-900 border border-slate-800 rounded-3xl p-4 mb-3">
              <Text className="text-white font-bold text-sm mb-1">{ex.en}</Text>
              <Text className="text-sky-300 text-xs mb-1.5">{ex.hi}</Text>
              {ex.breakdown && (
                <Text className="text-emerald-400 text-xs font-semibold">→ {ex.breakdown}</Text>
              )}
            </View>
          ))}
        </View>
      )}

      {/* 3. Instant Check: Basic Questions on Learned Topic */}
      <View className="bg-violet-950/30 border border-violet-800/60 rounded-3xl p-5">
        <View className="flex-row items-center justify-between mb-4">
          <Text className="text-white text-lg font-extrabold">Basic Questions Check</Text>
          {alreadyCompleted && (
            <View className="flex-row items-center bg-emerald-950 px-2.5 py-1 rounded-full">
              <CheckCircle2 size={14} color="#34d399" />
              <Text className="text-emerald-400 text-xs font-bold ml-1">{t('completedBadge')}</Text>
            </View>
          )}
        </View>

        {lesson.basicQuestions.map((q, qIdx) => {
          const chosen = answers[qIdx];
          return (
            <View key={qIdx} className="mb-5">
              <Text className="text-slate-200 font-bold text-sm mb-2.5">
                {qIdx + 1}. {q.question[lang]}
              </Text>
              <View className="flex-row flex-wrap gap-2">
                {q.options.map((opt, oIdx) => {
                  const selected = chosen === oIdx;
                  const isRight = q.correctIndex === oIdx;
                  let bg = 'bg-slate-900 border-slate-700';
                  if (submitted) {
                    if (isRight) bg = 'bg-emerald-900/70 border-emerald-400';
                    else if (selected) bg = 'bg-rose-900/70 border-rose-400';
                  } else if (selected) {
                    bg = 'bg-violet-600 border-violet-400';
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
              {submitted && (
                <Text className="text-amber-300 text-xs mt-2">{q.explanation[lang]}</Text>
              )}
            </View>
          );
        })}

        {!submitted ? (
          <Pressable
            disabled={!allAnswered}
            onPress={handleSubmitQuiz}
            className={`py-3.5 rounded-2xl flex-row items-center justify-center ${
              allAnswered ? 'bg-violet-600' : 'bg-slate-800 opacity-50'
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
      </ScrollView>
    </SafeAreaView>
  );
}
