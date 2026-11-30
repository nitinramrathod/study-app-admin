import { Fragment } from 'react';
import { Image, Linking, Text, View, type TextStyle } from 'react-native';

function decodeEntities(str: string): string {
  return str
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

interface InlineSpan {
  text: string;
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  code?: boolean;
  href?: string;
}

function parseInline(html: string): InlineSpan[] {
  const spans: InlineSpan[] = [];
  const tokenRegex = /(<\/?(?:b|strong|i|em|u|code|a|br)(?:\s+[^>]*)?>)/gi;
  const parts = html.split(tokenRegex);

  let bold = false;
  let italic = false;
  let underline = false;
  let code = false;
  let href: string | undefined;

  for (const part of parts) {
    if (!part) continue;
    const lower = part.toLowerCase();
    if (lower === '<b>' || lower === '<strong>') {
      bold = true;
    } else if (lower === '</b>' || lower === '</strong>') {
      bold = false;
    } else if (lower === '<i>' || lower === '<em>') {
      italic = true;
    } else if (lower === '</i>' || lower === '</em>') {
      italic = false;
    } else if (lower === '<u>') {
      underline = true;
    } else if (lower === '</u>') {
      underline = false;
    } else if (lower === '<code>') {
      code = true;
    } else if (lower === '</code>') {
      code = false;
    } else if (lower.startsWith('<a ')) {
      const m = part.match(/href=["']([^"']+)["']/i);
      href = m?.[1];
    } else if (lower === '</a>') {
      href = undefined;
    } else if (lower.startsWith('<br')) {
      spans.push({ text: '\n' });
    } else if (part.startsWith('<')) {
      // Skip unknown inline tags
    } else {
      const cleaned = decodeEntities(part);
      if (cleaned) {
        spans.push({ text: cleaned, bold, italic, underline, code, href });
      }
    }
  }
  return spans;
}

function renderInlineSpans(spans: InlineSpan[], baseStyle?: TextStyle) {
  return spans.map((s, idx) => {
    const style: TextStyle = {
      ...baseStyle,
      fontWeight: s.bold ? '800' : baseStyle?.fontWeight,
      fontStyle: s.italic ? 'italic' : baseStyle?.fontStyle,
      textDecorationLine: s.underline || s.href ? 'underline' : undefined,
      color: s.href ? '#38bdf8' : s.code ? '#fde68a' : baseStyle?.color,
      fontFamily: s.code ? 'monospace' : undefined,
    };

    if (s.href) {
      const targetUrl = s.href;
      return (
        <Text
          key={idx}
          style={style}
          onPress={() => {
            if (targetUrl.startsWith('http://') || targetUrl.startsWith('https://')) {
              void Linking.openURL(targetUrl);
            }
          }}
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

  // Plain text without HTML tags
  if (!/<[a-z][\s\S]*>/i.test(html)) {
    return <Text className="text-slate-200 text-sm leading-6">{html}</Text>;
  }

  // Split into block-level chunks: headings, paragraphs, list items, images
  const blockRegex =
    /(<h[1-4][^>]*>[\s\S]*?<\/h[1-4]>|<li[^>]*>[\s\S]*?<\/li>|<p[^>]*>[\s\S]*?<\/p>|<div[^>]*>[\s\S]*?<\/div>|<img[^>]*\/?>)/gi;
  const rawBlocks = html
    .replace(/<\/?(?:ul|ol)[^>]*>/gi, '')
    .split(blockRegex)
    .map((b) => b.trim())
    .filter(Boolean);

  return (
    <View className="gap-2">
      {rawBlocks.map((block, idx) => {
        const lower = block.toLowerCase();

        // Image tag
        if (lower.startsWith('<img')) {
          const srcMatch = block.match(/src=["']([^"']+)["']/i);
          const uri = srcMatch?.[1];
          if (!uri) return null;
          return (
            <Image
              key={idx}
              source={{ uri }}
              style={{ width: '100%', height: 180, borderRadius: 14, backgroundColor: '#0f172a' }}
              resizeMode="contain"
            />
          );
        }

        // Heading tag
        if (/^<h[1-4]/i.test(lower)) {
          const inner = block.replace(/^<h[1-4][^>]*>|<\/h[1-4]>$/gi, '');
          const isLarge = lower.startsWith('<h1') || lower.startsWith('<h2');
          return (
            <Text
              key={idx}
              className={`text-sky-300 font-extrabold mt-1 ${
                isLarge ? 'text-lg leading-7' : 'text-base leading-6'
              }`}
            >
              {renderInlineSpans(parseInline(inner), { color: '#7dd3fc', fontWeight: '800' })}
            </Text>
          );
        }

        // List item
        if (lower.startsWith('<li')) {
          const inner = block.replace(/^<li[^>]*>|<\/li>$/gi, '');
          return (
            <View key={idx} className="flex-row items-start pl-1">
              <Text className="text-amber-400 font-bold text-sm mr-2">•</Text>
              <Text className="text-slate-200 text-sm leading-6 flex-1">
                {renderInlineSpans(parseInline(inner), { color: '#e2e8f0' })}
              </Text>
            </View>
          );
        }

        // Paragraph / div / inline fallback
        const inner = block.replace(/^<(?:p|div)[^>]*>|<\/(?:p|div)>$/gi, '');
        return (
          <Fragment key={idx}>
            <Text className="text-slate-200 text-sm leading-6">
              {renderInlineSpans(parseInline(inner), { color: '#e2e8f0' })}
            </Text>
          </Fragment>
        );
      })}
    </View>
  );
}
