import { useEffect, useRef, type ReactNode } from 'react';
import {
  Animated,
  Easing,
  Platform,
  Pressable,
  Text,
  View,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { SvgXml } from 'react-native-svg';

export type HomeNavIconName =
  | '1-2-3-audio'
  | 'abcd-phonics'
  | 'daily-vocab'
  | 'english-games'
  | 'english-study-room'
  | 'fruit-counting'
  | 'magic-tracing'
  | 'math-games'
  | 'math-study-room'
  | 'progress-and-history'
  | 'vocabulary-revision';

const ICON_XML: Record<HomeNavIconName, string> = {
  '1-2-3-audio': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64">
  <path d="M12 10 H34 C37 10 39 12 39 15 V27 C39 30 37 32 34 32 H21 L15 37 L16 32 H12 C9 32 7 30 7 27 V15 C7 12 9 10 12 10 Z" fill="#6366F1" />
  <text x="23" y="25" font-family="Arial, sans-serif" font-weight="bold" font-size="14" fill="#FFFFFF" text-anchor="middle">1-2</text>
  <path d="M29 28 H51 C54 28 56 30 56 33 V45 C56 48 54 50 51 50 H47 L48 55 L42 50 H29 C26 50 24 48 24 45 V33 C24 30 26 28 29 28 Z" fill="#10B981" stroke="#FFFFFF" stroke-width="2" />
  <text x="40" y="43" font-family="Noto Sans Devanagari, Arial, sans-serif" font-weight="bold" font-size="14" fill="#FFFFFF" text-anchor="middle">१-२</text>
  <line x1="46" y1="14" x2="46" y2="20" stroke="#F59E0B" stroke-width="3" stroke-linecap="round" />
  <line x1="51" y1="11" x2="51" y2="23" stroke="#F59E0B" stroke-width="3" stroke-linecap="round" />
  <line x1="56" y1="15" x2="56" y2="19" stroke="#F59E0B" stroke-width="3" stroke-linecap="round" />
</svg>`,

  'abcd-phonics': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64">
  <rect x="10" y="10" width="40" height="46" rx="8" fill="#FFF8E7" stroke="#F59E0B" stroke-width="3" />
  <text x="22" y="30" font-family="Arial, sans-serif" font-weight="bold" font-size="16" fill="#EF4444" text-anchor="middle">A</text>
  <circle cx="37" cy="26" r="6" fill="#EF4444" />
  <path d="M37 20 C37 17, 40 16, 41 17" fill="none" stroke="#16A34A" stroke-width="2.2" stroke-linecap="round" />
  <line x1="18" y1="40" x2="42" y2="40" stroke="#CBD5E1" stroke-width="3" stroke-linecap="round" />
  <line x1="18" y1="47" x2="32" y2="47" stroke="#CBD5E1" stroke-width="3" stroke-linecap="round" />
  <circle cx="48" cy="48" r="11" fill="#3B82F6" stroke="#FFFFFF" stroke-width="2" />
  <path d="M43 46 H45.5 L49 43 V53 L45.5 50 H43 Z" fill="#FFFFFF" />
  <path d="M51.5 45.5 C53 47, 53 49, 51.5 50.5" fill="none" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round" />
</svg>`,

  'daily-vocab': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120">
  <rect x="8" y="8" width="104" height="104" rx="28" fill="#FFF4E5" />
  <rect x="24" y="34" width="56" height="66" rx="12" transform="rotate(-6 52 67)" fill="#FF6B6B" />
  <rect x="28" y="32" width="56" height="66" rx="12" fill="#FFFFFF" stroke="#FF6B6B" stroke-width="3" />
  <text x="56" y="72" font-family="Arial Rounded MT Bold, Arial, sans-serif" font-weight="bold" font-size="28" fill="#2B2D42" text-anchor="middle">Aa</text>
  <line x1="40" y1="84" x2="72" y2="84" stroke="#CBD5E1" stroke-width="4" stroke-linecap="round" />
  <path d="M68 22 H98 C103 22 106 25 106 30 V46 C106 51 103 54 98 54 H82 L73 62 L75 54 H68 C63 54 60 51 60 46 V30 C60 25 63 22 68 22 Z" fill="#2EC4B6" />
  <line x1="74" y1="34" x2="74" y2="42" stroke="#FFFFFF" stroke-width="3.5" stroke-linecap="round" />
  <line x1="83" y1="29" x2="83" y2="47" stroke="#FFFFFF" stroke-width="3.5" stroke-linecap="round" />
  <line x1="92" y1="32" x2="92" y2="44" stroke="#FFFFFF" stroke-width="3.5" stroke-linecap="round" />
</svg>`,

  'english-games': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64">
  <defs>
    <linearGradient id="bookBlue" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#60A5FA" />
      <stop offset="100%" stop-color="#2563EB" />
    </linearGradient>
    <linearGradient id="padPurple" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#A855F7" />
      <stop offset="100%" stop-color="#6D28D9" />
    </linearGradient>
  </defs>
  <rect x="8" y="8" width="30" height="36" rx="6" fill="url(#bookBlue)" />
  <rect x="12" y="8" width="4" height="36" fill="#1D4ED8" />
  <text x="25" y="29" font-family="Arial Rounded MT Bold, Arial, sans-serif" font-weight="bold" font-size="14" fill="#FFFFFF" text-anchor="middle">Aa</text>
  <path d="M22 36 H48 C54 36, 58 41, 57 48 L55 54 C54 57, 50 58, 48 55 L44 50 H26 L22 55 C20 58, 16 57, 15 54 L13 48 C12 41, 16 36, 22 36 Z" fill="url(#padPurple)" stroke="#FFFFFF" stroke-width="2" />
  <path d="M22 41 V47 M19 44 H25" stroke="#FFFFFF" stroke-width="2.5" stroke-linecap="round" />
  <circle cx="46" cy="42" r="2" fill="#FDE047" />
  <circle cx="49" cy="45" r="2" fill="#34D399" />
  <circle cx="48" cy="16" r="10" fill="#10B981" stroke="#FFFFFF" stroke-width="2" />
  <polyline points="43.5,16 46.5,19 52.5,13" fill="none" stroke="#FFFFFF" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" />
</svg>`,

  'english-study-room': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64">
  <circle cx="32" cy="34" r="22" fill="#3B82F6" fill-opacity="0.14" />
  <rect x="12" y="16" width="34" height="38" rx="8" fill="#FFFFFF" stroke="#3B82F6" stroke-width="3" />
  <text x="23" y="31" font-family="Arial, sans-serif" font-weight="bold" font-size="13" fill="#2563EB" text-anchor="middle">Aa</text>
  <line x1="18" y1="38" x2="39" y2="38" stroke="#93C5FD" stroke-width="3" stroke-linecap="round" />
  <line x1="18" y1="45" x2="33" y2="45" stroke="#93C5FD" stroke-width="3" stroke-linecap="round" />
  <circle cx="48" cy="18" r="10" fill="#10B981" />
  <polyline points="43.5,18 46.5,21 52.5,15" fill="none" stroke="#FFFFFF" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" />
</svg>`,

  'fruit-counting': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64">
  <defs>
    <linearGradient id="appleGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#FF6B6B" />
      <stop offset="100%" stop-color="#DC2626" />
    </linearGradient>
    <linearGradient id="basketGrad" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#F59E0B" />
      <stop offset="100%" stop-color="#B45309" />
    </linearGradient>
  </defs>
  <path d="M12 24 C12 14, 24 10, 32 14" fill="none" stroke="#94A3B8" stroke-width="3" stroke-linecap="round" stroke-dasharray="3 5" />
  <circle cx="34" cy="18" r="10" fill="url(#appleGrad)" />
  <path d="M34 8 C34 4, 38 3, 40 5" fill="none" stroke="#16A34A" stroke-width="2.5" stroke-linecap="round" />
  <ellipse cx="38" cy="7" rx="3.5" ry="2" transform="rotate(-25 38 7)" fill="#22C55E" />
  <circle cx="21" cy="34" r="8" fill="#FB923C" />
  <path d="M10 34 H50 L45 54 C44 57, 42 58, 39 58 H21 C18 58, 16 57, 15 54 Z" fill="url(#basketGrad)" />
  <rect x="8" y="32" width="44" height="5" rx="2.5" fill="#D97706" />
  <rect x="33" y="42" width="25" height="15" rx="7.5" fill="#3B82F6" stroke="#FFFFFF" stroke-width="2" />
  <text x="45.5" y="52.5" font-family="Arial Rounded MT Bold, Arial, sans-serif" font-weight="bold" font-size="10" fill="#FFFFFF" text-anchor="middle">123</text>
</svg>`,

  'magic-tracing': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64">
  <circle cx="26" cy="34" r="18" fill="#8B5CF6" fill-opacity="0.18" />
  <circle cx="24" cy="36" r="11" fill="none" stroke="#8B5CF6" stroke-width="3.5" stroke-dasharray="4 4" />
  <path d="M12 46 Q28 54, 48 36" fill="none" stroke="#EC4899" stroke-width="4" stroke-linecap="round" />
  <path d="M46 10 L54 18 L36 36 L27 37 L28 28 Z" fill="#3B82F6" />
  <path d="M46 10 L54 18 L50 22 L42 14 Z" fill="#93C5FD" />
  <path d="M16 14 L17.5 18 L21.5 19.5 L17.5 21 L16 25 L14.5 21 L10.5 19.5 L14.5 18 Z" fill="#F59E0B" />
</svg>`,

  'math-games': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64">
  <defs>
    <linearGradient id="mathPadGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#F59E0B" />
      <stop offset="100%" stop-color="#D97706" />
    </linearGradient>
    <linearGradient id="mathTileGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#38BDF8" />
      <stop offset="100%" stop-color="#0284C7" />
    </linearGradient>
  </defs>
  <rect x="8" y="8" width="30" height="30" rx="8" fill="url(#mathTileGrad)" />
  <text x="17" y="21" font-family="Arial, sans-serif" font-weight="bold" font-size="12" fill="#FFFFFF" text-anchor="middle">+</text>
  <text x="29" y="21" font-family="Arial, sans-serif" font-weight="bold" font-size="12" fill="#FEF08A" text-anchor="middle">×</text>
  <text x="17" y="33" font-family="Arial, sans-serif" font-weight="bold" font-size="12" fill="#FEF08A" text-anchor="middle">−</text>
  <text x="29" y="33" font-family="Arial, sans-serif" font-weight="bold" font-size="12" fill="#FFFFFF" text-anchor="middle">÷</text>
  <path d="M22 36 H48 C54 36, 58 41, 57 48 L55 54 C54 57, 50 58, 48 55 L44 50 H26 L22 55 C20 58, 16 57, 15 54 L13 48 C12 41, 16 36, 22 36 Z" fill="url(#mathPadGrad)" stroke="#FFFFFF" stroke-width="2" />
  <path d="M22 41 V47 M19 44 H25" stroke="#FFFFFF" stroke-width="2.5" stroke-linecap="round" />
  <circle cx="46" cy="42" r="2" fill="#FFFFFF" />
  <circle cx="49" cy="45" r="2" fill="#6EE7B7" />
  <circle cx="48" cy="16" r="10" fill="#10B981" stroke="#FFFFFF" stroke-width="2" />
  <path d="M48 11 L49.5 14.2 L53 14.7 L50.5 17.1 L51.1 20.6 L48 18.9 L44.9 20.6 L45.5 17.1 L43 14.7 L46.5 14.2 Z" fill="#FFFFFF" />
</svg>`,

  'math-study-room': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64">
  <circle cx="32" cy="34" r="22" fill="#6366F1" fill-opacity="0.16" />
  <rect x="10" y="14" width="38" height="40" rx="8" fill="#FFFFFF" stroke="#6366F1" stroke-width="3" />
  <text x="29" y="30" font-family="Arial, sans-serif" font-weight="bold" font-size="11" fill="#4F46E5" text-anchor="middle">1+2=3</text>
  <line x1="17" y1="37" x2="41" y2="37" stroke="#A5B4FC" stroke-width="3" stroke-linecap="round" />
  <line x1="17" y1="44" x2="34" y2="44" stroke="#A5B4FC" stroke-width="3" stroke-linecap="round" />
  <circle cx="49" cy="17" r="10" fill="#F59E0B" stroke="#FFFFFF" stroke-width="2" />
  <text x="49" y="21" font-family="Arial, sans-serif" font-weight="bold" font-size="11" fill="#FFFFFF" text-anchor="middle">π</text>
</svg>`,

  'progress-and-history': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64">
  <defs>
    <linearGradient id="goldTrophy" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#FDE047" />
      <stop offset="100%" stop-color="#F59E0B" />
    </linearGradient>
    <linearGradient id="barBlue" x1="0%" y1="100%" x2="0%" y2="0%">
      <stop offset="0%" stop-color="#3B82F6" />
      <stop offset="100%" stop-color="#60A5FA" />
    </linearGradient>
    <linearGradient id="barGreen" x1="0%" y1="100%" x2="0%" y2="0%">
      <stop offset="0%" stop-color="#10B981" />
      <stop offset="100%" stop-color="#34D399" />
    </linearGradient>
  </defs>
  <rect x="8" y="36" width="8" height="18" rx="3" fill="url(#barBlue)" />
  <rect x="19" y="26" width="8" height="28" rx="3" fill="url(#barGreen)" />
  <path d="M33 18 H28 C25 18, 25 26, 30 26 H34" fill="none" stroke="#F59E0B" stroke-width="3" stroke-linecap="round" />
  <path d="M51 18 H56 C59 18, 59 26, 54 26 H50" fill="none" stroke="#F59E0B" stroke-width="3" stroke-linecap="round" />
  <path d="M32 14 H52 V25 C52 32, 47 36, 42 36 C37 36, 32 32, 32 25 Z" fill="url(#goldTrophy)" />
  <rect x="40" y="35" width="4" height="11" fill="#D97706" />
  <rect x="33" y="46" width="18" height="8" rx="3" fill="#1E293B" />
  <path d="M42 18 L43.5 21.5 L47 22 L44.5 24.5 L45 28 L42 26.2 L39 28 L39.5 24.5 L37 22 L40.5 21.5 Z" fill="#FFFFFF" />
</svg>`,

  'vocabulary-revision': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 200" width="240" height="200">
  <defs>
    <linearGradient id="backCardGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#34D399" />
      <stop offset="100%" stop-color="#059669" />
    </linearGradient>
    <linearGradient id="frontCardGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#60A5FA" />
      <stop offset="100%" stop-color="#3B82F6" />
    </linearGradient>
    <linearGradient id="reviseLoopGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#FDE047" />
      <stop offset="100%" stop-color="#F97316" />
    </linearGradient>
    <linearGradient id="checkBadgeGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#4ADE80" />
      <stop offset="100%" stop-color="#16A34A" />
    </linearGradient>
  </defs>
  <path d="M36 92 C34 76, 42 64, 54 56" fill="none" stroke="#1E1B4B" stroke-width="3.2" stroke-linecap="round" />
  <path d="M38 148 C44 162, 54 170, 68 174" fill="none" stroke="#1E1B4B" stroke-width="3.2" stroke-linecap="round" />
  <path d="M202 126 C202 142, 194 154, 182 162" fill="none" stroke="#1E1B4B" stroke-width="3.2" stroke-linecap="round" />
  <path d="M40 50 L42 54.5 L46.5 56.5 L42 58.5 L40 63 L38 58.5 L33.5 56.5 L38 54.5 Z" fill="#FACC15" stroke="#1E1B4B" stroke-width="1.8" stroke-linejoin="round" />
  <path d="M198 48 L200.5 53.5 L206 56 L200.5 58.5 L198 64 L195.5 58.5 L190 56 L195.5 53.5 Z" fill="#FACC15" stroke="#1E1B4B" stroke-width="1.8" stroke-linejoin="round" />
  <path d="M126 16 L127.8 20.2 L132 22 L127.8 23.8 L126 28 L124.2 23.8 L120 22 L124.2 20.2 Z" fill="#1E1B4B" />
  <circle cx="80" cy="28" r="2.8" fill="#1E1B4B" />
  <circle cx="192" cy="96" r="2.8" fill="#1E1B4B" />
  <g transform="translate(88, 96) rotate(-14)">
    <rect x="-42" y="-52" width="84" height="104" rx="16" fill="url(#backCardGrad)" stroke="#1E1B4B" stroke-width="3.8" />
    <rect x="-33" y="-43" width="66" height="86" rx="10" fill="#ECFDF5" stroke="#1E1B4B" stroke-width="2.4" />
    <line x1="-22" y1="-26" x2="10" y2="-26" stroke="#059669" stroke-width="4" stroke-linecap="round" />
    <line x1="-22" y1="-14" x2="2" y2="-14" stroke="#6EE7B7" stroke-width="3.5" stroke-linecap="round" />
  </g>
  <g transform="translate(132, 102) rotate(8)">
    <rect x="-42" y="-50" width="88" height="108" rx="16" fill="#1E3A8A" stroke="#1E1B4B" stroke-width="3.8" />
    <rect x="-46" y="-54" width="88" height="108" rx="16" fill="url(#frontCardGrad)" stroke="#1E1B4B" stroke-width="3.8" />
    <rect x="-37" y="-45" width="70" height="90" rx="10" fill="#FFFFFF" stroke="#1E1B4B" stroke-width="2.6" />
    <text x="-2" y="-8" font-family="Arial Rounded MT Bold, Arial, sans-serif" font-weight="bold" font-size="30" fill="#2563EB" stroke="#1E1B4B" stroke-width="1.6" text-anchor="middle">Aa</text>
    <rect x="-24" y="6" width="44" height="6" rx="3" fill="#F59E0B" />
    <rect x="-24" y="18" width="32" height="5.5" rx="2.75" fill="#93C5FD" />
    <rect x="-24" y="29" width="38" height="5.5" rx="2.75" fill="#CBD5E1" />
  </g>
  <path d="M58 64 C76 34, 128 28, 158 50" fill="none" stroke="#1E1B4B" stroke-width="11" stroke-linecap="round" />
  <path d="M58 64 C76 34, 128 28, 158 50" fill="none" stroke="url(#reviseLoopGrad)" stroke-width="5.5" stroke-linecap="round" />
  <polygon points="168,56 150,56 160,40" fill="url(#reviseLoopGrad)" stroke="#1E1B4B" stroke-width="3.2" stroke-linejoin="round" />
  <path d="M174 146 C152 174, 102 178, 72 154" fill="none" stroke="#1E1B4B" stroke-width="11" stroke-linecap="round" />
  <path d="M174 146 C152 174, 102 178, 72 154" fill="none" stroke="url(#reviseLoopGrad)" stroke-width="5.5" stroke-linecap="round" />
  <polygon points="62,146 80,148 69,163" fill="url(#reviseLoopGrad)" stroke="#1E1B4B" stroke-width="3.2" stroke-linejoin="round" />
  <g transform="translate(174, 134)">
    <circle cx="0" cy="0" r="18" fill="url(#checkBadgeGrad)" stroke="#1E1B4B" stroke-width="3.6" />
    <polyline points="-8,0 -2,6 9,-6" fill="none" stroke="#FFFFFF" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round" />
  </g>
</svg>`,
};

export function HomeNavIcon({
  name,
  size = 38,
}: {
  name: HomeNavIconName;
  size?: number;
}) {
  return <SvgXml xml={ICON_XML[name]} width={size} height={size} />;
}

/**
 * Playful, glossy, bubbly liquid-style title for child-friendly navigation cards.
 */
export function LiquidNavTitle({
  children,
  size = 'md',
  dark = false,
  numberOfLines = 1,
  style,
}: {
  children: ReactNode;
  size?: 'lg' | 'md' | 'sm';
  dark?: boolean;
  numberOfLines?: number;
  style?: StyleProp<TextStyle>;
}) {
  const fontSize = size === 'lg' ? 24 : size === 'sm' ? 16 : 18;
  const lineHeight = size === 'lg' ? 29 : size === 'sm' ? 20 : 23;
  return (
    <View className="self-start">
      <View
        pointerEvents="none"
        className={`h-1.5 w-8 rounded-full mb-1 ${
          dark ? 'bg-white/60' : 'bg-white/40'
        }`}
      />
      <Text
        numberOfLines={numberOfLines}
        adjustsFontSizeToFit
        minimumFontScale={0.82}
        style={[
          {
            fontSize,
            lineHeight,
            fontWeight: '900',
            letterSpacing: 0.4,
            fontFamily: Platform.select({
              ios: 'AvenirNext-Heavy',
              android: 'sans-serif-condensed',
              default: 'System',
            }),
            color: dark ? '#0f172a' : '#ffffff',
            textShadowColor: dark
              ? 'rgba(255, 255, 255, 0.65)'
              : 'rgba(15, 23, 42, 0.55)',
            textShadowOffset: { width: 0, height: 2 },
            textShadowRadius: 4,
          },
          style,
        ]}
      >
        {children}
      </Text>
    </View>
  );
}

/**
 * Animated navigation tile with a floating background watermark icon and
 * a shake + pop animation on both the button and its foreground icon when tapped.
 */
export function AnimatedHomeNavButton({
  iconName,
  onPress,
  className = '',
  containerClassName = '',
  style,
  watermarkSize = 92,
  watermarkOpacity = 0.24,
  children,
}: {
  iconName: HomeNavIconName;
  onPress: () => void;
  className?: string;
  containerClassName?: string;
  style?: StyleProp<ViewStyle>;
  watermarkSize?: number;
  watermarkOpacity?: number;
  children: (iconBadge: ReactNode) => ReactNode;
}) {
  const pressScale = useRef(new Animated.Value(1)).current;
  const shakeAnim = useRef(new Animated.Value(0)).current;
  const idleAnim = useRef(new Animated.Value(0)).current;
  const iconPop = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(idleAnim, {
          toValue: 1,
          duration: 1800,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(idleAnim, {
          toValue: 0,
          duration: 1800,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [idleAnim]);

  const triggerShakeAndPop = () => {
    shakeAnim.setValue(0);
    Animated.parallel([
      Animated.spring(pressScale, {
        toValue: 0.95,
        friction: 5,
        useNativeDriver: true,
      }),
      Animated.sequence([
        Animated.timing(shakeAnim, {
          toValue: 1,
          duration: 55,
          useNativeDriver: true,
        }),
        Animated.timing(shakeAnim, {
          toValue: -1,
          duration: 55,
          useNativeDriver: true,
        }),
        Animated.timing(shakeAnim, {
          toValue: 0.6,
          duration: 50,
          useNativeDriver: true,
        }),
        Animated.timing(shakeAnim, {
          toValue: 0,
          duration: 50,
          useNativeDriver: true,
        }),
      ]),
      Animated.sequence([
        Animated.timing(iconPop, {
          toValue: 1.2,
          duration: 90,
          useNativeDriver: true,
        }),
        Animated.spring(iconPop, {
          toValue: 1,
          friction: 4,
          useNativeDriver: true,
        }),
      ]),
    ]).start();
  };

  const handlePressOut = () => {
    Animated.spring(pressScale, {
      toValue: 1,
      friction: 5,
      useNativeDriver: true,
    }).start();
  };

  const buttonRotate = shakeAnim.interpolate({
    inputRange: [-1, 0, 1],
    outputRange: ['-2.5deg', '0deg', '2.5deg'],
  });

  const idleFloatY = idleAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [2, -3],
  });

  const idleRotate = idleAnim.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: ['-4deg', '3deg', '-4deg'],
  });

  const watermarkRotate = idleAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['-10deg', '-4deg'],
  });

  const iconBadge = (
    <Animated.View
      style={{
        transform: [
          { translateY: idleFloatY },
          { rotate: idleRotate },
          { scale: iconPop },
        ],
      }}
    >
      <HomeNavIcon name={iconName} size={38} />
    </Animated.View>
  );

  return (
    <Animated.View
      style={[
        style,
        {
          transform: [{ scale: pressScale }, { rotate: buttonRotate }],
        },
      ]}
      className={containerClassName}
    >
      <Pressable
        onPressIn={triggerShakeAndPop}
        onPressOut={handlePressOut}
        onPress={onPress}
        className={`relative overflow-hidden ${className}`}
      >
        {/* Background Floating Watermark Icon */}
        <Animated.View
          pointerEvents="none"
          style={{
            position: 'absolute',
            right: -10,
            bottom: -10,
            opacity: watermarkOpacity,
            transform: [
              { translateY: idleFloatY },
              { rotate: watermarkRotate },
              { scale: iconPop },
            ],
          }}
        >
          <HomeNavIcon name={iconName} size={watermarkSize} />
        </Animated.View>

        {children(iconBadge)}
      </Pressable>
    </Animated.View>
  );
}
