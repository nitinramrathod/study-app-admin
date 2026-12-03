import { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Animated,
  Modal,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { Check, Pencil, Plus, Sparkles, Trash2, UserPlus, Users, X } from 'lucide-react-native';
import type { StandardNumber } from '../../shared/contracts';
import type { ProfileRecord } from '../db/database';
import { playClickSound } from '../utils/soundEffects';

export const AVATAR_OPTIONS: { key: string; emoji: string; label: string; bg: string }[] = [
  { key: 'owl', emoji: '🦉', label: 'Owl', bg: 'bg-indigo-500/25' },
  { key: 'lion', emoji: '🦁', label: 'Lion', bg: 'bg-amber-500/25' },
  { key: 'panda', emoji: '🐼', label: 'Panda', bg: 'bg-emerald-500/25' },
  { key: 'fox', emoji: '🦊', label: 'Fox', bg: 'bg-orange-500/25' },
  { key: 'rocket', emoji: '🚀', label: 'Rocket', bg: 'bg-sky-500/25' },
];

export const AVATAR_EMOJIS: Record<string, string> = {
  owl: '🦉',
  lion: '🦁',
  panda: '🐼',
  fox: '🦊',
  rocket: '🚀',
};

const STANDARDS: StandardNumber[] = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

interface ProfilePopupModalProps {
  visible: boolean;
  onClose: () => void;
  isEnglishMode: boolean;
  profiles: ProfileRecord[];
  activeProfile: ProfileRecord;
  soundEffectsEnabled: boolean;
  onSwitchProfile: (profileId: string) => Promise<void>;
  onAddProfile: (name: string, avatar: string, standard: StandardNumber) => Promise<void>;
  onEditProfile: (
    profileId: string,
    name: string,
    avatar: string,
    standard: StandardNumber
  ) => Promise<void>;
  onDeleteProfile: (profileId: string) => Promise<void>;
}

export function ProfilePopupModal({
  visible,
  onClose,
  isEnglishMode,
  profiles,
  activeProfile,
  soundEffectsEnabled,
  onSwitchProfile,
  onAddProfile,
  onEditProfile,
  onDeleteProfile,
}: ProfilePopupModalProps) {
  const { t } = useTranslation();

  const [activeTab, setActiveTab] = useState<'list' | 'form'>('list');
  const [editingProfileId, setEditingProfileId] = useState<string | null>(null);
  const [formName, setFormName] = useState('');
  const [formStd, setFormStd] = useState<StandardNumber>(5);
  const [formAvatar, setFormAvatar] = useState('owl');

  const scaleAnim = useRef(new Animated.Value(0.88)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;

  const resetForm = () => {
    setEditingProfileId(null);
    setFormName('');
    setFormStd(activeProfile.standard || 5);
    setFormAvatar('owl');
  };

  useEffect(() => {
    if (visible) {
      setActiveTab('list');
      resetForm();
      scaleAnim.setValue(0.86);
      opacityAnim.setValue(0);
      Animated.parallel([
        Animated.spring(scaleAnim, {
          toValue: 1,
          bounciness: 10,
          speed: 18,
          useNativeDriver: true,
        }),
        Animated.timing(opacityAnim, {
          toValue: 1,
          duration: 180,
          useNativeDriver: true,
        }),
      ]).start();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  const openEditInTab = (p: ProfileRecord) => {
    playClickSound(soundEffectsEnabled);
    setEditingProfileId(p.id);
    setFormName(p.name);
    setFormStd(p.standard);
    setFormAvatar(p.avatar);
    setActiveTab('form');
  };

  const handleSaveProfile = async () => {
    const trimmed = formName.trim();
    if (!trimmed) {
      Alert.alert('Name needed!', 'Please type a player name first.');
      return;
    }
    playClickSound(soundEffectsEnabled);
    if (editingProfileId) {
      await onEditProfile(editingProfileId, trimmed, formAvatar, formStd);
      resetForm();
      setActiveTab('list');
    } else {
      await onAddProfile(trimmed, formAvatar, formStd);
      resetForm();
      onClose();
    }
  };

  const handleDelete = (p: ProfileRecord) => {
    playClickSound(soundEffectsEnabled);
    if (profiles.length <= 1) {
      Alert.alert(
        'Keep One Player!',
        'You need at least one student profile to play. Add another player first if you want to remove this one.'
      );
      return;
    }
    Alert.alert(
      'Delete Student Profile?',
      `Are you sure you want to remove "${p.name}"? All local scores and progress for this student will be deleted.`,
      [
        { text: 'Keep Player', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            await onDeleteProfile(p.id);
            if (editingProfileId === p.id) {
              resetForm();
            }
          },
        },
      ]
    );
  };

  const accentBorder = isEnglishMode ? 'border-fuchsia-400' : 'border-sky-400';
  const headerBg = isEnglishMode ? 'bg-fuchsia-700' : 'bg-indigo-600';
  const listTabActive = isEnglishMode
    ? 'bg-fuchsia-500 border-b-4 border-fuchsia-700'
    : 'bg-sky-500 border-b-4 border-sky-700';

  return (
    <Modal
      visible={visible}
      animationType="none"
      transparent
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View className="flex-1 justify-center items-center px-4 bg-black/80">
        <Pressable className="absolute inset-0" onPress={onClose} />

        <Animated.View
          style={{
            opacity: opacityAnim,
            transform: [{ scale: scaleAnim }],
          }}
          className={`w-full max-w-md max-h-[85%] bg-slate-900 border-4 ${accentBorder} rounded-3xl overflow-hidden shadow-2xl`}
        >
          {/* Playful Kid Header */}
          <View className={`${headerBg} px-5 pt-4 pb-4 flex-row items-center justify-between`}>
            <View className="flex-row items-center flex-1 pr-2">
              <View className="w-12 h-12 rounded-2xl bg-amber-400 border-2 border-amber-200 items-center justify-center mr-3">
                <Text className="text-3xl">{AVATAR_EMOJIS[activeProfile.avatar] ?? '🦉'}</Text>
              </View>
              <View className="flex-1">
                <Text className="text-amber-200 text-[11px] font-black uppercase tracking-wider">
                  🌟 Player Club
                </Text>
                <Text className="text-white text-lg font-black">
                  {activeTab === 'list'
                    ? t('switchProfile')
                    : editingProfileId
                      ? 'Edit Player'
                      : t('addProfile')}
                </Text>
              </View>
            </View>

            <Pressable
              onPress={() => {
                playClickSound(soundEffectsEnabled);
                onClose();
              }}
              className="bg-rose-500 border-b-4 border-rose-700 p-2 rounded-2xl active:scale-95"
            >
              <X size={20} color="#ffffff" strokeWidth={3} />
            </Pressable>
          </View>

          {/* Two Colorful Tabs: 1. Default Players List | 2. Add New Player */}
          <View className="flex-row gap-2.5 px-4 pt-3.5 pb-2 bg-slate-950/60 border-b border-slate-800">
            <Pressable
              onPress={() => {
                playClickSound(soundEffectsEnabled);
                setActiveTab('list');
              }}
              className={`flex-1 py-2.5 px-3 rounded-2xl flex-row items-center justify-center ${
                activeTab === 'list'
                  ? listTabActive
                  : 'bg-slate-800 border-2 border-slate-700'
              }`}
            >
              <Users size={16} color={activeTab === 'list' ? '#ffffff' : '#94a3b8'} />
              <Text
                className={`ml-1.5 font-black text-xs ${
                  activeTab === 'list' ? 'text-white' : 'text-slate-300'
                }`}
              >
                Players ({profiles.length})
              </Text>
            </Pressable>

            <Pressable
              onPress={() => {
                playClickSound(soundEffectsEnabled);
                if (activeTab === 'list') resetForm();
                setActiveTab('form');
              }}
              className={`flex-1 py-2.5 px-3 rounded-2xl flex-row items-center justify-center ${
                activeTab === 'form'
                  ? 'bg-emerald-500 border-b-4 border-emerald-700'
                  : 'bg-slate-800 border-2 border-slate-700'
              }`}
            >
              <UserPlus size={16} color={activeTab === 'form' ? '#ffffff' : '#94a3b8'} />
              <Text
                className={`ml-1.5 font-black text-xs ${
                  activeTab === 'form' ? 'text-white' : 'text-slate-300'
                }`}
              >
                {editingProfileId ? 'Edit Player' : t('addProfile')}
              </Text>
            </Pressable>
          </View>

          {/* Tab Body */}
          <ScrollView
            className="px-4 py-4"
            contentContainerStyle={{ paddingBottom: 18 }}
            showsVerticalScrollIndicator={false}
          >
            {activeTab === 'list' ? (
              <View>
                {profiles.map((p) => {
                  const isSelected = p.id === activeProfile.id;
                  return (
                    <View
                      key={p.id}
                      className={`flex-row items-center justify-between p-3.5 rounded-3xl mb-3 border-2 ${
                        isSelected
                          ? 'bg-indigo-950/90 border-amber-400'
                          : 'bg-slate-800/90 border-slate-700'
                      }`}
                    >
                      <Pressable
                        onPress={async () => {
                          playClickSound(soundEffectsEnabled);
                          await onSwitchProfile(p.id);
                          onClose();
                        }}
                        className="flex-row items-center flex-1 pr-2"
                      >
                        <View
                          className={`w-14 h-14 rounded-2xl items-center justify-center mr-3 border-2 ${
                            isSelected
                              ? 'bg-amber-400/20 border-amber-300'
                              : 'bg-slate-900 border-slate-600'
                          }`}
                        >
                          <Text className="text-3xl">{AVATAR_EMOJIS[p.avatar] ?? '🦉'}</Text>
                        </View>

                        <View className="flex-1">
                          <View className="flex-row items-center flex-wrap gap-1.5">
                            <Text className="text-white font-black text-base">{p.name}</Text>
                            {isSelected && (
                              <View className="bg-amber-400 px-2 py-0.5 rounded-full flex-row items-center">
                                <Sparkles size={10} color="#0f172a" />
                                <Text className="text-slate-950 text-[10px] font-black ml-1">
                                  Playing
                                </Text>
                              </View>
                            )}
                          </View>

                          <View className="flex-row items-center gap-2 mt-1">
                            <View className="bg-sky-500/20 border border-sky-400/40 px-2 py-0.5 rounded-lg">
                              <Text className="text-sky-300 text-[11px] font-extrabold">
                                🎓 {t('standard', { num: p.standard })}
                              </Text>
                            </View>
                            <View className="bg-emerald-500/20 border border-emerald-400/40 px-2 py-0.5 rounded-lg">
                              <Text className="text-emerald-300 text-[11px] font-extrabold">
                                🏆 {p.total_marks} pts
                              </Text>
                            </View>
                          </View>
                        </View>
                      </Pressable>

                      <View className="flex-row items-center gap-2">
                        <Pressable
                          onPress={() => openEditInTab(p)}
                          className="bg-amber-400/20 border border-amber-400/50 p-2.5 rounded-2xl active:scale-95"
                        >
                          <Pencil size={15} color="#fde68a" />
                        </Pressable>
                        <Pressable
                          onPress={() => handleDelete(p)}
                          className="bg-rose-500/20 border border-rose-400/50 p-2.5 rounded-2xl active:scale-95"
                        >
                          <Trash2 size={15} color="#fda4af" />
                        </Pressable>
                      </View>
                    </View>
                  );
                })}

                <Pressable
                  onPress={() => {
                    playClickSound(soundEffectsEnabled);
                    resetForm();
                    setActiveTab('form');
                  }}
                  className="mt-1 bg-emerald-500 border-b-4 border-emerald-700 rounded-2xl py-3.5 flex-row items-center justify-center active:opacity-90"
                >
                  <Plus size={18} color="#ffffff" strokeWidth={3} />
                  <Text className="text-white font-black text-sm ml-1.5">
                    + {t('addProfile')}
                  </Text>
                </Pressable>
              </View>
            ) : (
              <View>
                {editingProfileId && (
                  <View className="flex-row items-center justify-between bg-amber-500/15 border border-amber-400/40 rounded-2xl px-3.5 py-2 mb-3">
                    <Text className="text-amber-200 font-bold text-xs">
                      ✏️ Editing existing player
                    </Text>
                    <Pressable
                      onPress={() => {
                        playClickSound(soundEffectsEnabled);
                        resetForm();
                      }}
                    >
                      <Text className="text-sky-300 font-extrabold text-xs underline">
                        + Switch to New
                      </Text>
                    </Pressable>
                  </View>
                )}

                {/* 1. Name Input */}
                <Text className="text-amber-300 text-xs font-black uppercase tracking-wider mb-1.5">
                  1. {t('studentName')}
                </Text>
                <TextInput
                  value={formName}
                  onChangeText={setFormName}
                  placeholder="Type your cool name..."
                  placeholderTextColor="#64748b"
                  className="bg-slate-950 border-2 border-slate-700 focus:border-sky-400 rounded-2xl px-4 py-3 text-white font-bold text-base mb-4"
                />

                {/* 2. Avatar Picker */}
                <Text className="text-sky-300 text-xs font-black uppercase tracking-wider mb-2">
                  2. Pick Your Buddy!
                </Text>
                <View className="flex-row justify-between gap-1.5 mb-4">
                  {AVATAR_OPTIONS.map((item) => {
                    const selected = formAvatar === item.key;
                    return (
                      <Pressable
                        key={item.key}
                        onPress={() => {
                          playClickSound(soundEffectsEnabled);
                          setFormAvatar(item.key);
                        }}
                        className={`flex-1 py-2.5 rounded-2xl items-center border-2 ${
                          selected
                            ? 'bg-amber-400 border-amber-200'
                            : `bg-slate-800 border-slate-700 ${item.bg}`
                        }`}
                      >
                        <Text className="text-2xl">{item.emoji}</Text>
                        <Text
                          className={`text-[10px] font-black mt-0.5 ${
                            selected ? 'text-slate-950' : 'text-slate-300'
                          }`}
                        >
                          {item.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>

                {/* 3. Standard Picker Grid (1-10) */}
                <Text className="text-emerald-300 text-xs font-black uppercase tracking-wider mb-2">
                  3. {t('selectStandard')}
                </Text>
                <View className="flex-row flex-wrap gap-2 mb-5">
                  {STANDARDS.map((s) => {
                    const selected = formStd === s;
                    return (
                      <Pressable
                        key={s}
                        onPress={() => {
                          playClickSound(soundEffectsEnabled);
                          setFormStd(s);
                        }}
                        className={`w-[18%] py-2.5 rounded-2xl items-center border-2 ${
                          selected
                            ? 'bg-sky-500 border-sky-200'
                            : 'bg-slate-800 border-slate-700'
                        }`}
                      >
                        <Text
                          className={`font-black text-sm ${
                            selected ? 'text-white' : 'text-slate-300'
                          }`}
                        >
                          {s}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>

                {/* Action Row */}
                <View className="flex-row gap-3">
                  <Pressable
                    onPress={() => {
                      playClickSound(soundEffectsEnabled);
                      resetForm();
                      setActiveTab('list');
                    }}
                    className="flex-1 bg-slate-700 border-b-4 border-slate-900 py-3.5 rounded-2xl items-center"
                  >
                    <Text className="text-slate-100 font-black text-sm">{t('cancel')}</Text>
                  </Pressable>
                  <Pressable
                    onPress={handleSaveProfile}
                    className="flex-1 bg-emerald-500 border-b-4 border-emerald-700 py-3.5 rounded-2xl flex-row items-center justify-center"
                  >
                    {editingProfileId ? (
                      <Check size={18} color="#ffffff" strokeWidth={3} />
                    ) : (
                      <Plus size={18} color="#ffffff" strokeWidth={3} />
                    )}
                    <Text className="text-white font-black text-sm ml-1.5">
                      {editingProfileId ? 'Save Changes' : t('createProfile')}
                    </Text>
                  </Pressable>
                </View>
              </View>
            )}
          </ScrollView>
        </Animated.View>
      </View>
    </Modal>
  );
}
