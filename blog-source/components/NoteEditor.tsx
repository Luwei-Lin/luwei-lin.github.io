'use client';

import { useEffect, useRef, useState } from 'react';
import MarkdownView from './MarkdownView';
import MarkdownCheatSheet from './MarkdownCheatSheet';

type Status = 'saved' | 'saving' | 'unsaved';
const LABEL: Record<Status, string> = { saved: 'Saved', saving: 'Saving…', unsaved: 'Unsaved' };

interface Props {
  initialTitle: string;
  initialBody: string;
  onSave: (v: { title: string; body: string }) => Promise<void>;
  delayMs?: number;
  retryMs?: number;
}

export default function NoteEditor({ initialTitle, initialBody, onSave, delayMs = 1500, retryMs = 5000 }: Props) {
  const [title, setTitle] = useState(initialTitle);
  const [body, setBody] = useState(initialBody);
  const [status, setStatus] = useState<Status>('saved');
  const [retryTick, setRetryTick] = useState(0);
  const [showHelp, setShowHelp] = useState(false);
  const lastSaved = useRef({ title: initialTitle, body: initialBody });
  const onSaveRef = useRef(onSave);
  onSaveRef.current = onSave;

  useEffect(() => {
    if (title === lastSaved.current.title && body === lastSaved.current.body) return;
    setStatus('unsaved');
    let cancelled = false;
    let retry: ReturnType<typeof setTimeout> | undefined;
    const timer = setTimeout(async () => {
      setStatus('saving');
      try {
        await onSaveRef.current({ title, body });
        lastSaved.current = { title, body };
        if (!cancelled) setStatus('saved');
      } catch {
        if (!cancelled) {
          setStatus('unsaved');
          retry = setTimeout(() => setRetryTick((n) => n + 1), retryMs);
        }
      }
    }, delayMs);
    return () => {
      cancelled = true;
      clearTimeout(timer);
      clearTimeout(retry);
    };
  }, [title, body, retryTick, delayMs, retryMs]);

  useEffect(() => {
    if (status === 'saved') return;
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [status]);

  return (
    <div>
      <div className="flex items-center justify-between mb-4 gap-4">
        <input
          aria-label="Note title"
          placeholder="Title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="text-xl font-bold bg-transparent border rounded-lg px-3 py-2 focus:border-blue-600 outline-none flex-1"
        />
        <button
          type="button"
          onClick={() => setShowHelp((v) => !v)}
          aria-expanded={showHelp}
          className="text-sm text-blue-600 hover:text-blue-700 whitespace-nowrap"
        >
          Markdown help
        </button>
        <span className={`text-sm ${status === 'unsaved' ? 'text-red-600' : 'text-gray-500'}`}>
          {LABEL[status]}
        </span>
      </div>
      {showHelp && <MarkdownCheatSheet />}
      <div className="grid md:grid-cols-2 gap-6">
        <textarea
          aria-label="Note body"
          value={body}
          onChange={(e) => setBody(e.target.value)}
          className="w-full min-h-[60vh] p-3 border rounded-lg font-mono text-sm bg-transparent"
        />
        <div className="p-3 border rounded-lg min-h-[60vh] overflow-auto">
          <MarkdownView source={body} />
        </div>
      </div>
    </div>
  );
}
