import { useState } from 'react';
import { Linking, Pressable, Text, View } from 'react-native';
import { WebView } from 'react-native-webview';

export function extractYouTubeId(url?: string): string | null {
  if (!url) return null;
  const match = url
    .trim()
    .match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{6,15})/);
  return match?.[1] ?? null;
}

export function formatRichText(text: string): string {
  if (!text) return '';
  return text
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|h1|h2|h3|h4)>/gi, '\n')
    .replace(/<li[^>]*>/gi, '• ')
    .replace(/<\/li>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

const CHROME_MOBILE_UA =
  'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Mobile Safari/537.36';

export function YouTubePlayer({ videoId }: { videoId: string }) {
  const [useMobileWeb, setUseMobileWeb] = useState(false);

  const watchUrl = `https://www.youtube.com/watch?v=${videoId}`;
  const mobileWatchUrl = `https://m.youtube.com/watch?v=${videoId}`;
  const html = `<!DOCTYPE html>
<html>
  <head>
    <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0">
    <style>
      * { margin: 0; padding: 0; box-sizing: border-box; }
      html, body { width: 100%; height: 100%; background: #020617; overflow: hidden; }
      iframe { width: 100%; height: 100%; border: 0; }
    </style>
  </head>
  <body>
    <iframe
      src="https://www.youtube-nocookie.com/embed/${videoId}?playsinline=1&rel=0&modestbranding=1"
      referrerpolicy="strict-origin-when-cross-origin"
      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
      allowfullscreen
    ></iframe>
  </body>
</html>`;

  return (
    <View>
      <View style={{ height: useMobileWeb ? 320 : 220, width: '100%', backgroundColor: '#020617' }}>
        <WebView
          key={useMobileWeb ? 'mobile' : 'embed'}
          source={
            useMobileWeb
              ? { uri: mobileWatchUrl }
              : { html, baseUrl: 'https://www.youtube-nocookie.com' }
          }
          userAgent={CHROME_MOBILE_UA}
          originWhitelist={['*']}
          javaScriptEnabled
          domStorageEnabled
          allowsFullscreenVideo
          allowsInlineMediaPlayback
          mediaPlaybackRequiresUserAction={false}
          mixedContentMode="always"
          setSupportMultipleWindows={false}
          style={{ flex: 1, backgroundColor: '#020617' }}
        />
      </View>
      <View className="bg-slate-900 border-t border-slate-800 py-2 px-3 flex-row items-center justify-between gap-2">
        <Pressable
          onPress={() => setUseMobileWeb((v) => !v)}
          className="flex-1 bg-slate-800 py-1.5 px-2.5 rounded-lg items-center"
        >
          <Text className="text-amber-300 text-[11px] font-bold">
            {useMobileWeb ? 'Switch to Embed Player' : 'Error 152? Use Mobile Player'}
          </Text>
        </Pressable>
        <Pressable
          onPress={() => void Linking.openURL(watchUrl)}
          className="flex-1 bg-slate-800 py-1.5 px-2.5 rounded-lg items-center"
        >
          <Text className="text-sky-400 text-[11px] font-bold">Open in YouTube App ↗</Text>
        </Pressable>
      </View>
    </View>
  );
}
