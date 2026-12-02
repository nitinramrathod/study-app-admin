import { Fragment } from 'react';
import { Image, Linking, Platform, Text, View, type TextStyle } from 'react-native';
import { parseHtmlToBlocks, type InlineSpan } from '../utils/htmlParser';

const CODE_FONT = Platform.select({
  ios: 'Menlo',
  android: 'monospace',
  default: 'monospace',
});

function normalizeSafeUrl(rawUrl: string): string | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  if (/^www\./i.test(trimmed)) return `https://${trimmed}`;
  if (/^(https?:\/\/|mailto:|tel:)/i.test(trimmed)) return trimmed;
  return null;
}

function isSafeImageUri(uri: string): boolean {
  const trimmed = uri.trim();
  return /^(https?:\/\/|data:image\/)/i.test(trimmed);
}

function resolveTextDecoration(span: InlineSpan): TextStyle['textDecorationLine'] {
  const underline = Boolean(span.underline || span.href);
  const strike = Boolean(span.strikethrough);
  if (underline && strike) return 'underline line-through';
  if (underline) return 'underline';
  if (strike) return 'line-through';
  return undefined;
}

function renderInlineSpans(spans: InlineSpan[], baseStyle: TextStyle, preserveBaseColor = false) {
  return spans.map((s, idx) => {
    const color = s.href
      ? '#38bdf8'
      : s.code
        ? '#fde68a'
        : s.bold && !preserveBaseColor
          ? '#ffffff'
          : baseStyle.color;

    const style: TextStyle = {
      ...baseStyle,
      fontWeight: s.bold ? '800' : baseStyle.fontWeight,
      fontStyle: s.italic ? 'italic' : baseStyle.fontStyle,
      textDecorationLine: resolveTextDecoration(s) ?? baseStyle.textDecorationLine,
      color,
      fontFamily: s.code ? CODE_FONT : baseStyle.fontFamily,
      backgroundColor: s.code ? '#1e293b' : undefined,
      fontSize: s.sub || s.sup ? 11 : baseStyle.fontSize,
      lineHeight: s.sub || s.sup ? 16 : baseStyle.lineHeight,
    };

    if (s.href) {
      const safeUrl = normalizeSafeUrl(s.href);
      return (
        <Text
          key={idx}
          style={style}
          onPress={safeUrl ? () => void Linking.openURL(safeUrl) : undefined}
        >
          {s.text}
        </Text>
      );
    }

    return (
      <Text key={idx} style={style}>
        {s.text}
      </Text>
    );
  });
}

export function HtmlContent({ html }: { html: string }) {
  if (!html) return null;

  const blocks = parseHtmlToBlocks(html);
  if (blocks.length === 0) return null;

  return (
    <View className="gap-2">
      {blocks.map((block, idx) => {
        if (block.type === 'image') {
          if (!isSafeImageUri(block.uri)) return null;
          return (
            <Image
              key={idx}
              source={{ uri: block.uri }}
              accessibilityLabel={block.alt}
              style={{
                width: '100%',
                height: 200,
                borderRadius: 12,
                marginVertical: 6,
                backgroundColor: '#0f172a',
              }}
              resizeMode="contain"
            />
          );
        }

        if (block.type === 'hr') {
          return <View key={idx} className="h-px bg-slate-700 my-2" />;
        }

        if (block.type === 'code_block') {
          return (
            <View key={idx} className="bg-slate-950 border border-slate-800 rounded-xl p-3 my-1">
              <Text
                className="text-amber-200 text-xs leading-5"
                style={{ fontFamily: CODE_FONT }}
              >
                {block.code}
              </Text>
            </View>
          );
        }

        if (block.type === 'heading') {
          const isLarge = block.level <= 2;
          return (
            <Text
              key={idx}
              className={`text-sky-300 font-extrabold mt-1 ${
                isLarge ? 'text-lg leading-7' : 'text-base leading-6'
              }`}
            >
              {renderInlineSpans(
                block.spans,
                { color: '#7dd3fc', fontWeight: '800' },
                true
              )}
            </Text>
          );
        }

        if (block.type === 'list_item') {
          const indent = 8 + block.depth * 16;
          return (
            <View key={idx} className="flex-row items-start" style={{ paddingLeft: indent }}>
              {block.ordered ? (
                <Text className="text-sky-300 font-extrabold text-sm leading-7 mr-2 min-w-[20px]">
                  {block.index}.
                </Text>
              ) : (
                <Text className="text-amber-400 font-bold text-sm leading-7 mr-2">•</Text>
              )}
              <Text className="text-slate-100 text-sm leading-7 flex-1">
                {renderInlineSpans(block.spans, { color: '#f1f5f9' })}
              </Text>
            </View>
          );
        }

        if (block.type === 'blockquote') {
          return (
            <View
              key={idx}
              className="border-l-2 border-sky-400 pl-3 py-1 my-1 bg-slate-950/50 rounded-r-xl"
            >
              <Text className="text-slate-300 text-sm leading-7 italic">
                {renderInlineSpans(block.spans, { color: '#cbd5e1', fontStyle: 'italic' })}
              </Text>
            </View>
          );
        }

        return (
          <Fragment key={idx}>
            <Text className="text-slate-100 text-sm leading-7">
              {renderInlineSpans(block.spans, { color: '#f1f5f9' })}
            </Text>
          </Fragment>
        );
      })}
    </View>
  );
}
