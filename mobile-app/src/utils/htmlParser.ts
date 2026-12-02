const NAMED_ENTITIES: Record<string, string> = {
  nbsp: ' ',
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  lsquo: '‘',
  rsquo: '’',
  ldquo: '“',
  rdquo: '”',
  ndash: '–',
  mdash: '—',
  hellip: '…',
  bull: '•',
  times: '×',
  divide: '÷',
  plusmn: '±',
  minus: '−',
  deg: '°',
  pi: 'π',
  radic: '√',
  infin: '∞',
  le: '≤',
  ge: '≥',
  ne: '≠',
  approx: '≈',
  sup2: '²',
  sup3: '³',
  frac12: '½',
  frac14: '¼',
  frac34: '¾',
};

export function decodeHtmlEntities(str: string): string {
  if (!str || !str.includes('&')) return str;
  return str.replace(/&(#x[0-9a-fA-F]+|#\d+|[a-zA-Z0-9]+);/g, (full, entity: string) => {
    if (entity.startsWith('#x') || entity.startsWith('#X')) {
      const code = Number.parseInt(entity.slice(2), 16);
      if (Number.isFinite(code) && code >= 0 && code <= 0x10ffff) {
        return String.fromCodePoint(code);
      }
      return full;
    }
    if (entity.startsWith('#')) {
      const code = Number.parseInt(entity.slice(1), 10);
      if (Number.isFinite(code) && code >= 0 && code <= 0x10ffff) {
        return String.fromCodePoint(code);
      }
      return full;
    }
    return NAMED_ENTITIES[entity] ?? NAMED_ENTITIES[entity.toLowerCase()] ?? full;
  });
}

export interface InlineSpan {
  text: string;
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  strikethrough?: boolean;
  code?: boolean;
  sub?: boolean;
  sup?: boolean;
  href?: string;
}

export type HtmlBlock =
  | { type: 'heading'; level: 1 | 2 | 3 | 4; spans: InlineSpan[] }
  | { type: 'paragraph'; spans: InlineSpan[] }
  | { type: 'list_item'; ordered: boolean; index: number; depth: number; spans: InlineSpan[] }
  | { type: 'blockquote'; spans: InlineSpan[] }
  | { type: 'code_block'; code: string }
  | { type: 'image'; uri: string; alt?: string }
  | { type: 'hr' };

interface StyleFrame {
  tag: string;
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  strikethrough?: boolean;
  code?: boolean;
  sub?: boolean;
  sup?: boolean;
  href?: string;
}

interface ListState {
  ordered: boolean;
  counter: number;
}

type BlockKind = 'paragraph' | 'heading' | 'list_item' | 'blockquote' | 'code_block';

interface ActiveBlock {
  kind: BlockKind;
  level?: 1 | 2 | 3 | 4;
  ordered?: boolean;
  index?: number;
  depth?: number;
  spans: InlineSpan[];
  hasExplicitBr?: boolean;
}

const VOID_TAGS = new Set([
  'area',
  'base',
  'br',
  'col',
  'embed',
  'hr',
  'img',
  'input',
  'link',
  'meta',
  'param',
  'source',
  'track',
  'wbr',
]);

const SKIP_CONTENT_TAGS = new Set(['script', 'style', 'head']);

function parseAttribute(attrs: string, name: string): string | undefined {
  const regex = new RegExp(`(?:^|\\s)${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s"'=<>` + '`]+))', 'i');
  const match = attrs.match(regex);
  return match?.[1] ?? match?.[2] ?? match?.[3];
}

function parseInlineStyleFlags(styleAttr: string | undefined): Partial<StyleFrame> {
  if (!styleAttr) return {};
  const flags: Partial<StyleFrame> = {};
  const declarations = styleAttr.split(';');
  for (const decl of declarations) {
    const colonIdx = decl.indexOf(':');
    if (colonIdx === -1) continue;
    const prop = decl.slice(0, colonIdx).trim().toLowerCase();
    const val = decl.slice(colonIdx + 1).trim().toLowerCase();
    if (!val) continue;

    if (prop === 'font-weight') {
      const numeric = Number.parseInt(val, 10);
      if (val === 'bold' || val === 'bolder' || (Number.isFinite(numeric) && numeric >= 600)) {
        flags.bold = true;
      }
    } else if (prop === 'font-style') {
      if (val === 'italic' || val === 'oblique') {
        flags.italic = true;
      }
    } else if (prop === 'text-decoration' || prop === 'text-decoration-line') {
      if (val.includes('underline')) flags.underline = true;
      if (val.includes('line-through')) flags.strikethrough = true;
    }
  }
  return flags;
}

function computeInlineStyle(stack: StyleFrame[]): Omit<InlineSpan, 'text'> {
  const result: Omit<InlineSpan, 'text'> = {};
  for (const frame of stack) {
    if (frame.bold) result.bold = true;
    if (frame.italic) result.italic = true;
    if (frame.underline) result.underline = true;
    if (frame.strikethrough) result.strikethrough = true;
    if (frame.code) result.code = true;
    if (frame.sub) result.sub = true;
    if (frame.sup) result.sup = true;
    if (frame.href) result.href = frame.href;
  }
  return result;
}

function spansEqual(a: InlineSpan, b: InlineSpan): boolean {
  return (
    Boolean(a.bold) === Boolean(b.bold) &&
    Boolean(a.italic) === Boolean(b.italic) &&
    Boolean(a.underline) === Boolean(b.underline) &&
    Boolean(a.strikethrough) === Boolean(b.strikethrough) &&
    Boolean(a.code) === Boolean(b.code) &&
    Boolean(a.sub) === Boolean(b.sub) &&
    Boolean(a.sup) === Boolean(b.sup) &&
    a.href === b.href
  );
}

function appendSpan(spans: InlineSpan[], next: InlineSpan): void {
  if (!next.text) return;
  const last = spans[spans.length - 1];
  if (last && spansEqual(last, next)) {
    last.text += next.text;
  } else {
    spans.push(next);
  }
}

function trimEdgeBreaksAndSpaces(spans: InlineSpan[]): InlineSpan[] {
  const cloned = spans.map((s) => ({ ...s }));

  while (cloned.length > 0) {
    const first = cloned[0];
    first.text = first.text.replace(/^[\n ]+/, '');
    if (!first.text) cloned.shift();
    else break;
  }

  while (cloned.length > 0) {
    const last = cloned[cloned.length - 1];
    last.text = last.text.replace(/[\n ]+$/, '');
    if (!last.text) cloned.pop();
    else break;
  }

  return cloned;
}

function isHeadingTag(tag: string): tag is 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6' {
  return tag === 'h1' || tag === 'h2' || tag === 'h3' || tag === 'h4' || tag === 'h5' || tag === 'h6';
}

function headingLevel(tag: 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6'): 1 | 2 | 3 | 4 {
  const n = Number(tag[1]);
  if (n <= 1) return 1;
  if (n === 2) return 2;
  if (n === 3) return 3;
  return 4;
}

/**
 * Parses rich HTML produced by admin-web's contentEditable RichTextEditor
 * (and general HTML) into structured blocks for native React Native rendering.
 */
export function parseHtmlToBlocks(html: string): HtmlBlock[] {
  if (!html) return [];

  // Plain text without HTML tags: keep line breaks as paragraphs
  if (!/<[a-z!/][\s\S]*>/i.test(html)) {
    const decoded = decodeHtmlEntities(html).trim();
    if (!decoded) return [];
    return decoded
      .split(/\n{2,}/)
      .map((p) => p.trim())
      .filter(Boolean)
      .map((p) => ({ type: 'paragraph', spans: [{ text: p }] }));
  }

  const blocks: HtmlBlock[] = [];
  const styleStack: StyleFrame[] = [];
  const listStack: ListState[] = [];
  let activeBlock: ActiveBlock | null = null;
  let skipDepth = 0;

  const flushActiveBlock = () => {
    if (!activeBlock) return;
    if (activeBlock.kind === 'code_block') {
      const code = activeBlock.spans.map((s) => s.text).join('').replace(/^\n+|\n+$/g, '');
      if (code) {
        blocks.push({ type: 'code_block', code });
      }
      activeBlock = null;
      return;
    }

    const cleaned = trimEdgeBreaksAndSpaces(activeBlock.spans);
    if (cleaned.length > 0) {
      if (activeBlock.kind === 'heading') {
        blocks.push({
          type: 'heading',
          level: activeBlock.level ?? 3,
          spans: cleaned,
        });
      } else if (activeBlock.kind === 'list_item') {
        blocks.push({
          type: 'list_item',
          ordered: Boolean(activeBlock.ordered),
          index: activeBlock.index ?? 1,
          depth: activeBlock.depth ?? 0,
          spans: cleaned,
        });
      } else if (activeBlock.kind === 'blockquote') {
        blocks.push({
          type: 'blockquote',
          spans: cleaned,
        });
      } else {
        blocks.push({
          type: 'paragraph',
          spans: cleaned,
        });
      }
    }
    activeBlock = null;
  };

  const ensureBlock = (kind: BlockKind = 'paragraph') => {
    if (!activeBlock) {
      activeBlock = { kind, spans: [] };
    }
  };

  // Tokenize into tags, comments, or text runs
  const tokenRegex = /(<!--[\s\S]*?-->|<[^>]+>)/g;
  const parts = html.split(tokenRegex);

  for (const part of parts) {
    if (!part) continue;

    // HTML comments
    if (part.startsWith('<!--')) continue;

    // HTML tag
    if (part.startsWith('<') && part.endsWith('>')) {
      const inner = part.slice(1, -1).trim();
      if (!inner) continue;

      const isClosing = inner.startsWith('/');
      const isSelfClosing = inner.endsWith('/');
      const rawTagBody = isClosing ? inner.slice(1).trim() : inner.replace(/\/$/, '').trim();
      const spaceIdx = rawTagBody.search(/\s/);
      const tag = (spaceIdx === -1 ? rawTagBody : rawTagBody.slice(0, spaceIdx)).toLowerCase();
      const attrs = spaceIdx === -1 ? '' : rawTagBody.slice(spaceIdx + 1);

      if (!tag) continue;

      if (SKIP_CONTENT_TAGS.has(tag)) {
        if (isClosing) {
          skipDepth = Math.max(0, skipDepth - 1);
        } else if (!isSelfClosing) {
          skipDepth += 1;
        }
        continue;
      }
      if (skipDepth > 0) continue;

      // Closing tags
      if (isClosing) {
        if (tag === 'ul' || tag === 'ol') {
          flushActiveBlock();
          listStack.pop();
        } else if (
          tag === 'li' ||
          tag === 'p' ||
          tag === 'div' ||
          tag === 'section' ||
          tag === 'article' ||
          tag === 'blockquote' ||
          tag === 'pre' ||
          isHeadingTag(tag)
        ) {
          flushActiveBlock();
        } else {
          // Pop matching inline style frame from top of stack
          for (let i = styleStack.length - 1; i >= 0; i--) {
            if (styleStack[i].tag === tag) {
              styleStack.splice(i, 1);
              break;
            }
          }
        }
        continue;
      }

      // Opening / self-closing tags
      if (tag === 'br') {
        if (activeBlock) {
          // Only add newline if we already have content in the block
          if (activeBlock.spans.some((s) => s.text.trim().length > 0)) {
            appendSpan(activeBlock.spans, { text: '\n' });
          }
          activeBlock.hasExplicitBr = true;
        }
        continue;
      }

      if (tag === 'hr') {
        flushActiveBlock();
        blocks.push({ type: 'hr' });
        continue;
      }

      if (tag === 'img') {
        const src = parseAttribute(attrs, 'src')?.trim();
        const alt = parseAttribute(attrs, 'alt')?.trim();
        if (src) {
          // Preserve active list item/paragraph text before image, then resume cleanly if more follows
          const prevKind = activeBlock?.kind;
          flushActiveBlock();
          blocks.push({ type: 'image', uri: decodeHtmlEntities(src), alt: alt ? decodeHtmlEntities(alt) : undefined });
          if (prevKind === 'blockquote') {
            activeBlock = { kind: 'blockquote', spans: [] };
          }
        }
        continue;
      }

      if (tag === 'ul' || tag === 'ol') {
        flushActiveBlock();
        const startAttr = tag === 'ol' ? parseAttribute(attrs, 'start') : undefined;
        const startNum = startAttr ? Number.parseInt(startAttr, 10) : 1;
        listStack.push({
          ordered: tag === 'ol',
          counter: Number.isFinite(startNum) ? startNum - 1 : 0,
        });
        continue;
      }

      if (tag === 'li') {
        flushActiveBlock();
        const currentList = listStack[listStack.length - 1];
        if (currentList) {
          currentList.counter += 1;
          activeBlock = {
            kind: 'list_item',
            ordered: currentList.ordered,
            index: currentList.counter,
            depth: Math.max(0, listStack.length - 1),
            spans: [],
          };
        } else {
          activeBlock = {
            kind: 'list_item',
            ordered: false,
            index: 1,
            depth: 0,
            spans: [],
          };
        }
        continue;
      }

      if (isHeadingTag(tag)) {
        flushActiveBlock();
        activeBlock = { kind: 'heading', level: headingLevel(tag), spans: [] };
        continue;
      }

      if (tag === 'blockquote') {
        flushActiveBlock();
        activeBlock = { kind: 'blockquote', spans: [] };
        continue;
      }

      if (tag === 'pre') {
        flushActiveBlock();
        activeBlock = { kind: 'code_block', spans: [] };
        continue;
      }

      if (tag === 'p' || tag === 'div' || tag === 'section' || tag === 'article') {
        flushActiveBlock();
        activeBlock = { kind: 'paragraph', spans: [] };
        continue;
      }

      // Inline formatting tags (b, strong, i, em, u, s, del, strike, code, sub, sup, a, span, font, etc.)
      if (!VOID_TAGS.has(tag) && !isSelfClosing) {
        const styleFlags = parseInlineStyleFlags(parseAttribute(attrs, 'style'));
        const frame: StyleFrame = { tag, ...styleFlags };
        if (tag === 'b' || tag === 'strong') frame.bold = true;
        else if (tag === 'i' || tag === 'em') frame.italic = true;
        else if (tag === 'u') frame.underline = true;
        else if (tag === 's' || tag === 'strike' || tag === 'del') frame.strikethrough = true;
        else if (tag === 'code') frame.code = true;
        else if (tag === 'sub') frame.sub = true;
        else if (tag === 'sup') frame.sup = true;
        else if (tag === 'a') {
          const href = parseAttribute(attrs, 'href')?.trim();
          if (href) frame.href = decodeHtmlEntities(href);
        }
        styleStack.push(frame);
      }
      continue;
    }

    // Text node
    if (skipDepth > 0) continue;

    const isPre = activeBlock?.kind === 'code_block';
    let text = isPre ? part : part.replace(/[\r\n\t]+/g, ' ').replace(/ {2,}/g, ' ');
    text = decodeHtmlEntities(text);

    if (!text) continue;

    // Ignore pure formatting whitespace outside any active block
    if (!activeBlock && !text.trim()) continue;

    ensureBlock('paragraph');
    const current = activeBlock!;
    if (current.spans.length === 0 && !isPre) {
      text = text.replace(/^ +/, '');
      if (!text) continue;
    }
    // Avoid doubling a space right after a <br> newline
    if (!isPre && current.spans.length > 0 && current.spans[current.spans.length - 1].text.endsWith('\n')) {
      text = text.replace(/^ +/, '');
      if (!text) continue;
    }

    const activeStyle = computeInlineStyle(styleStack);
    appendSpan(current.spans, { text, ...activeStyle });
  }

  flushActiveBlock();
  return blocks;
}

/**
 * Strips HTML tags and decodes entities into clean readable text (e.g. for TTS Read Aloud).
 */
export function htmlToPlainText(html: string): string {
  if (!html) return '';
  if (!/<[a-z!/][\s\S]*>/i.test(html)) {
    return decodeHtmlEntities(html).replace(/\n{3,}/g, '\n\n').trim();
  }
  const blocks = parseHtmlToBlocks(html);
  const lines: string[] = [];
  for (const block of blocks) {
    if (block.type === 'image' || block.type === 'hr') continue;
    if (block.type === 'code_block') {
      lines.push(block.code);
      continue;
    }
    const text = block.spans.map((s) => s.text).join('').trim();
    if (!text) continue;
    if (block.type === 'list_item') {
      lines.push(block.ordered ? `${block.index}. ${text}` : `• ${text}`);
    } else {
      lines.push(text);
    }
  }
  return lines.join('\n').replace(/\n{3,}/g, '\n\n').trim();
}
