import { describe, expect, it } from 'vitest';
import { decodeHtmlEntities, htmlToPlainText, parseHtmlToBlocks } from '../htmlParser';

describe('decodeHtmlEntities', () => {
  it('decodes standard, typographic, math, and numeric entities without double decoding', () => {
    expect(decodeHtmlEntities('a &times; b &divide; c &amp; &lt;tag&gt;')).toBe('a × b ÷ c & <tag>');
    expect(decodeHtmlEntities('&amp;lt;b&amp;gt;')).toBe('&lt;b&gt;');
    expect(decodeHtmlEntities('90&deg; &plusmn; 5&#39; &ldquo;hi&rdquo; &#8730; &#x221E;')).toBe(
      '90° ± 5\' “hi” √ ∞'
    );
  });
});

describe('parseHtmlToBlocks', () => {
  it('handles plain text fallback and preserves paragraph breaks', () => {
    const blocks = parseHtmlToBlocks('First line.\n\nSecond line.');
    expect(blocks).toEqual([
      { type: 'paragraph', spans: [{ text: 'First line.' }] },
      { type: 'paragraph', spans: [{ text: 'Second line.' }] },
    ]);
  });

  it('parses headings, bold, italic, underline, links, and paragraphs from RichTextEditor', () => {
    const html =
      '<h3>Core Formula</h3><p>Use <b>bold</b>, <i>italic</i>, and <u>underlined</u> text. Visit <a href="https://example.com?a=1&amp;b=2">Math Guide</a>.</p>';
    const blocks = parseHtmlToBlocks(html);

    expect(blocks).toEqual([
      { type: 'heading', level: 3, spans: [{ text: 'Core Formula' }] },
      {
        type: 'paragraph',
        spans: [
          { text: 'Use ' },
          { text: 'bold', bold: true },
          { text: ', ' },
          { text: 'italic', italic: true },
          { text: ', and ' },
          { text: 'underlined', underline: true },
          { text: ' text. Visit ' },
          { text: 'Math Guide', href: 'https://example.com?a=1&b=2' },
          { text: '.' },
        ],
      },
    ]);
  });

  it('distinguishes unordered lists and ordered lists with numbering and nesting', () => {
    const html =
      '<ul><li>Bullet one</li><li>Bullet two<ol><li>Step A</li><li>Step B</li></ol></li></ul><ol start="3"><li>Third</li><li>Fourth</li></ol>';
    const blocks = parseHtmlToBlocks(html);

    expect(blocks).toEqual([
      { type: 'list_item', ordered: false, index: 1, depth: 0, spans: [{ text: 'Bullet one' }] },
      { type: 'list_item', ordered: false, index: 2, depth: 0, spans: [{ text: 'Bullet two' }] },
      { type: 'list_item', ordered: true, index: 1, depth: 1, spans: [{ text: 'Step A' }] },
      { type: 'list_item', ordered: true, index: 2, depth: 1, spans: [{ text: 'Step B' }] },
      { type: 'list_item', ordered: true, index: 3, depth: 0, spans: [{ text: 'Third' }] },
      { type: 'list_item', ordered: true, index: 4, depth: 0, spans: [{ text: 'Fourth' }] },
    ]);
  });

  it('extracts images nested inside paragraphs or contentEditable divs without dropping text', () => {
    const html =
      '<div>Look at the triangle:</div><div><img src="https://cdn.example.com/tri.png" alt="Triangle"></div><p>Area = <sup>1</sup>/<sub>2</sub> bh</p>';
    const blocks = parseHtmlToBlocks(html);

    expect(blocks).toEqual([
      { type: 'paragraph', spans: [{ text: 'Look at the triangle:' }] },
      { type: 'image', uri: 'https://cdn.example.com/tri.png', alt: 'Triangle' },
      {
        type: 'paragraph',
        spans: [
          { text: 'Area = ' },
          { text: '1', sup: true },
          { text: '/' },
          { text: '2', sub: true },
          { text: ' bh' },
        ],
      },
    ]);
  });

  it('preserves text inside span tags and applies inline CSS styles', () => {
    const html =
      '<p>Hello <span style="font-weight: 700; font-style: italic;">important</span> <span style="text-decoration: underline;">note</span> and <span>plain span</span>.</p>';
    const blocks = parseHtmlToBlocks(html);

    expect(blocks).toEqual([
      {
        type: 'paragraph',
        spans: [
          { text: 'Hello ' },
          { text: 'important', bold: true, italic: true },
          { text: ' ' },
          { text: 'note', underline: true },
          { text: ' and plain span.' },
        ],
      },
    ]);
  });

  it('skips empty contentEditable line-break divs cleanly and keeps <br> inside paragraphs', () => {
    const html = '<div>First line<br>Second line</div><div><br></div><div>Third line</div>';
    const blocks = parseHtmlToBlocks(html);

    expect(blocks).toEqual([
      { type: 'paragraph', spans: [{ text: 'First line\nSecond line' }] },
      { type: 'paragraph', spans: [{ text: 'Third line' }] },
    ]);
  });
});

describe('htmlToPlainText', () => {
  it('converts rich HTML from admin editor into clean plain text for TTS', () => {
    const html =
      '<h3>Pythagoras Theorem</h3><p>In a <b>right</b> triangle, <i>a&sup2; + b&sup2; = c&sup2;</i>.</p><ol><li>Square both legs</li><li>Add them</li></ol>';
    expect(htmlToPlainText(html)).toBe(
      'Pythagoras Theorem\nIn a right triangle, a² + b² = c².\n1. Square both legs\n2. Add them'
    );
  });
});
