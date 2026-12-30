'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { getSupabase } from '@/lib/supabase';
import { useSession } from '@/lib/useSession';
import { deleteNote, getNote, setPublished, updateNote, type Note } from '@/lib/notes';
import NoteEditor from './NoteEditor';
import MarkdownView from './MarkdownView';

export default function NoteView() {
  const id = useSearchParams().get('id');
  const router = useRouter();
  const { session, loading } = useSession();
  const sb = getSupabase();
  const [note, setNote] = useState<Note | null>(null);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (!sb || !id || loading) return;
    getNote(sb, id)
      .then(setNote)
      .catch(() => setNote(null))
      .finally(() => setDone(true));
  }, [sb, id, loading, session]);

  if (!sb || !id) return <p>Note not found.</p>;
  if (!done) return <p className="text-gray-500">Loading…</p>;
  if (!note) return <p>Note not found.</p>;

  const back = (
    <Link href="/learning/" className="text-blue-600 hover:text-blue-700">
      ← Learning
    </Link>
  );

  if (!session) {
    return (
      <div>
        {back}
        <h1 className="text-4xl font-bold my-6">{note.title}</h1>
        <MarkdownView source={note.body} />
      </div>
    );
  }

  const onTogglePublish = async () => {
    await setPublished(sb, note.id, !note.published);
    setNote({ ...note, published: !note.published });
  };
  const onDelete = async () => {
    if (!window.confirm('Delete this note?')) return;
    await deleteNote(sb, note.id);
    router.push('/learning/');
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        {back}
        <div className="flex gap-4 text-sm">
          <button onClick={onTogglePublish} className="text-blue-600 hover:text-blue-700">
            {note.published ? 'Unpublish' : 'Publish'}
          </button>
          <button onClick={onDelete} className="text-red-600 hover:text-red-700">
            Delete
          </button>
        </div>
      </div>
      <NoteEditor
        initialTitle={note.title}
        initialBody={note.body}
        onSave={(v) => updateNote(sb, note.id, v)}
      />
    </div>
  );
}
