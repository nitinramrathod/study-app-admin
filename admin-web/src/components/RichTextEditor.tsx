'use client';

import { useEffect, useRef } from 'react';
import {
  Bold,
  Heading3,
  ImagePlus,
  Italic,
  Link2,
  List,
  ListOrdered,
  Pilcrow,
  RemoveFormatting,
  Underline,
} from 'lucide-react';

interface RichTextEditorProps {
  label: string;
  value: string;
  onChange: (nextHtml: string) => void;
  placeholder?: string;
  minHeightClass?: string;
}

export function RichTextEditor({
  label,
  value,
  onChange,
  placeholder = 'Write full detailed paragraphs here...',
  minHeightClass = 'min-h-[190px]',
}: RichTextEditorProps) {
  const editorRef = useRef<HTMLDivElement | null>(null);
  const lastExternalValue = useRef<string | null>(null);

  useEffect(() => {
    const nextValue = value ?? '';
    if (!editorRef.current) return;
    if (lastExternalValue.current !== nextValue) {
      if (editorRef.current.innerHTML !== nextValue) {
        editorRef.current.innerHTML = nextValue;
      }
      lastExternalValue.current = nextValue;
    }
  }, [value]);

  const exec = (command: string, commandValue?: string) => {
    editorRef.current?.focus();
    document.execCommand(command, false, commandValue);
    if (editorRef.current) {
      const html = editorRef.current.innerHTML;
      lastExternalValue.current = html;
      onChange(html);
    }
  };

  return (
    <div className="space-y-1.5">
      <label className="block text-xs font-bold text-slate-700 dark:text-slate-200">{label}</label>
      <div className="bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-2xl overflow-hidden focus-within:border-indigo-500 transition-colors">
        <div className="flex flex-wrap items-center gap-1 px-3 py-2 bg-slate-100/90 dark:bg-slate-900/90 border-b border-slate-200 dark:border-slate-800">
          <button
            type="button"
            onClick={() => exec('bold')}
            className="inline-flex items-center justify-center w-8 h-7 rounded-lg bg-white hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-white border border-slate-200 dark:border-transparent"
            title="Bold"
            aria-label="Bold"
          >
            <Bold className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => exec('italic')}
            className="inline-flex items-center justify-center w-8 h-7 rounded-lg bg-white hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-white border border-slate-200 dark:border-transparent"
            title="Italic"
            aria-label="Italic"
          >
            <Italic className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => exec('underline')}
            className="inline-flex items-center justify-center w-8 h-7 rounded-lg bg-white hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-white border border-slate-200 dark:border-transparent"
            title="Underline"
            aria-label="Underline"
          >
            <Underline className="w-3.5 h-3.5" />
          </button>
          <span className="w-px h-4 bg-slate-300 dark:bg-slate-700 mx-1" />
          <button
            type="button"
            onClick={() => exec('formatBlock', 'h3')}
            className="inline-flex items-center gap-1 px-2 h-7 rounded-lg bg-white hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-xs font-bold text-indigo-700 dark:text-indigo-300 border border-slate-200 dark:border-transparent"
            title="Heading 3"
          >
            <Heading3 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => exec('formatBlock', 'p')}
            className="inline-flex items-center gap-1 px-2 h-7 rounded-lg bg-white hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-xs font-bold text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-transparent"
            title="Paragraph"
          >
            <Pilcrow className="w-3.5 h-3.5" />
            <span>Para</span>
          </button>
          <span className="w-px h-4 bg-slate-300 dark:bg-slate-700 mx-1" />
          <button
            type="button"
            onClick={() => exec('insertUnorderedList')}
            className="inline-flex items-center gap-1 px-2 h-7 rounded-lg bg-white hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-xs font-bold text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-transparent"
            title="Bullet List"
          >
            <List className="w-3.5 h-3.5" />
            <span>Bullets</span>
          </button>
          <button
            type="button"
            onClick={() => exec('insertOrderedList')}
            className="inline-flex items-center gap-1 px-2 h-7 rounded-lg bg-white hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-xs font-bold text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-transparent"
            title="Numbered List"
          >
            <ListOrdered className="w-3.5 h-3.5" />
            <span>Numbered</span>
          </button>
          <span className="w-px h-4 bg-slate-300 dark:bg-slate-700 mx-1" />
          <button
            type="button"
            onClick={() => {
              const url = window.prompt('Enter Link URL (https://...)');
              if (url) exec('createLink', url);
            }}
            className="inline-flex items-center gap-1 px-2 h-7 rounded-lg bg-white hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-xs font-bold text-sky-700 dark:text-sky-300 border border-slate-200 dark:border-transparent"
            title="Insert Link"
          >
            <Link2 className="w-3.5 h-3.5" />
            <span>Link</span>
          </button>
          <button
            type="button"
            onClick={() => {
              const url = window.prompt('Enter Image URL (https://...)');
              if (url) exec('insertImage', url);
            }}
            className="inline-flex items-center gap-1 px-2 h-7 rounded-lg bg-white hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-xs font-bold text-emerald-700 dark:text-emerald-300 border border-slate-200 dark:border-transparent"
            title="Insert Image"
          >
            <ImagePlus className="w-3.5 h-3.5" />
            <span>Image</span>
          </button>
          <span className="w-px h-4 bg-slate-300 dark:bg-slate-700 mx-1" />
          <button
            type="button"
            onClick={() => exec('removeFormat')}
            className="inline-flex items-center gap-1 px-2 h-7 rounded-lg bg-white hover:bg-rose-50 dark:bg-slate-800 dark:hover:bg-rose-950 text-xs font-semibold text-slate-600 hover:text-rose-600 dark:text-slate-400 dark:hover:text-rose-300 border border-slate-200 dark:border-transparent"
            title="Clear formatting"
          >
            <RemoveFormatting className="w-3.5 h-3.5" />
            <span>Clear</span>
          </button>
        </div>

        <div
          ref={editorRef}
          contentEditable
          suppressContentEditableWarning
          data-placeholder={placeholder}
          onInput={(e) => {
            const html = e.currentTarget.innerHTML;
            lastExternalValue.current = html;
            onChange(html);
          }}
          className={`${minHeightClass} p-4 text-sm text-slate-900 dark:text-slate-100 leading-7 focus:outline-none empty:before:content-[attr(data-placeholder)] empty:before:text-slate-400 dark:empty:before:text-slate-500 empty:before:pointer-events-none [&_h3]:text-base [&_h3]:font-extrabold [&_h3]:text-indigo-700 dark:[&_h3]:text-indigo-300 [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 [&_a]:text-indigo-600 dark:[&_a]:text-indigo-400 [&_a]:underline [&_img]:max-w-full [&_img]:rounded-xl [&_img]:my-2`}
        />
      </div>
      <p className="text-[11px] text-slate-500 dark:text-slate-400">
        Supports bold, italic, headings, bullet lists, and multi-paragraph explanations.
      </p>
    </div>
  );
}
