'use client';

import { useEffect, useRef } from 'react';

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
  const lastExternalValue = useRef<string>(value);

  useEffect(() => {
    if (editorRef.current && value !== lastExternalValue.current && editorRef.current.innerHTML !== value) {
      editorRef.current.innerHTML = value || '';
      lastExternalValue.current = value;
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
      <label className="block text-xs font-bold text-slate-200">{label}</label>
      <div className="bg-slate-950 border border-slate-700 rounded-2xl overflow-hidden focus-within:border-sky-500 transition-colors">
        {/* Toolbar */}
        <div className="flex flex-wrap items-center gap-1 px-3 py-2 bg-slate-900/90 border-b border-slate-800">
          <button
            type="button"
            onClick={() => exec('bold')}
            className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-black text-white"
            title="Bold"
          >
            B
          </button>
          <button
            type="button"
            onClick={() => exec('italic')}
            className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs italic font-serif text-white"
            title="Italic"
          >
            I
          </button>
          <button
            type="button"
            onClick={() => exec('underline')}
            className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs underline text-white"
            title="Underline"
          >
            U
          </button>
          <span className="w-px h-4 bg-slate-700 mx-1" />
          <button
            type="button"
            onClick={() => exec('formatBlock', 'h3')}
            className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold text-sky-300"
            title="Heading"
          >
            H3
          </button>
          <button
            type="button"
            onClick={() => exec('formatBlock', 'p')}
            className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-300"
            title="Paragraph"
          >
            ¶ Para
          </button>
          <span className="w-px h-4 bg-slate-700 mx-1" />
          <button
            type="button"
            onClick={() => exec('insertUnorderedList')}
            className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200"
            title="Bullet List"
          >
            • List
          </button>
          <button
            type="button"
            onClick={() => exec('insertOrderedList')}
            className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200"
            title="Numbered List"
          >
            1. List
          </button>
          <span className="w-px h-4 bg-slate-700 mx-1" />
          <button
            type="button"
            onClick={() => {
              const url = window.prompt('Enter Link URL (https://...)');
              if (url) exec('createLink', url);
            }}
            className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold text-sky-300"
            title="Insert Link"
          >
            🔗 Link
          </button>
          <button
            type="button"
            onClick={() => {
              const url = window.prompt('Enter Image URL (https://...)');
              if (url) exec('insertImage', url);
            }}
            className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold text-emerald-300"
            title="Insert Image"
          >
            🖼️ Image
          </button>
          <span className="w-px h-4 bg-slate-700 mx-1" />
          <button
            type="button"
            onClick={() => exec('removeFormat')}
            className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-rose-950 text-xs font-semibold text-slate-400 hover:text-rose-300"
            title="Clear formatting"
          >
            Clear
          </button>
        </div>

        {/* Spacious Editable Area */}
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
          className={`${minHeightClass} p-4 text-sm text-slate-100 leading-7 focus:outline-none [&_h3]:text-base [&_h3]:font-extrabold [&_h3]:text-sky-300 [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 [&_a]:text-sky-400 [&_a]:underline [&_img]:max-w-full [&_img]:rounded-xl [&_img]:my-2`}
        />
      </div>
      <p className="text-[11px] text-slate-500">
        Supports bold, italic, headings, bullet lists, and multi-paragraph explanations.
      </p>
    </div>
  );
}
