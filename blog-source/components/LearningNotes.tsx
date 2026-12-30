'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { getSupabase } from '@/lib/supabase';
import { useSession } from '@/lib/useSession';
import { createNote, listNotes, setPublished, type Note } from '@/lib/notes';

export default function LearningNotes() {
  const router = useRouter();
  const { session, loading, signIn, signOut } = useSession();
  const [notes, setNotes] = useState<Note[]>([]);
  const [failed, setFailed] = useState(false);
  const creating = useRef(false);
  const sb = getSupabase();

  const load = useCallback(async () => {
    if (!sb) return;
    try {
      setNotes(await listNotes(sb));
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }, [sb]);

  // Reload when the session changes: RLS returns different rows for the owner.
  useEffect(() => {
    if (!loading) load();
  }, [loading, session, load]);

  if (!sb) return <p className="text-gray-500 dark:text-gray-400">Learning notes coming soon.</p>;

  const onNew = async () => {
    // Ignore repeat clicks while a note is already being created.
    if (creating.current) return;
    creating.current = true;
    try {
      const note = await createNote(sb);
      router.push(`/learning/note/?id=${note.id}`);
    } catch {
      creating.current = false;
      setFailed(true);
    }
  };
  const onToggle = async (n: Note) => {
    await setPublished(sb, n.id, !n.published);
    await load();
  };

  return (
    <div>
      {session && (
        <button
          onClick={onNew}
          className="mb-8 bg-blue-600 hover:bg-blue-700 text-white font-semibold px-4 py-2 rounded-lg transition"
        >
          New note
        </button>
      )}

      {failed && <p className="text-red-600">Notes are temporarily unavailable.</p>}
      {!failed && notes.length === 0 && !loading && (
        <p className="text-gray-500 dark:text-gray-400">No notes yet.</p>
      )}

      <ul className="space-y-4">
        {notes.map((n) => (
          <li key={n.id} className="flex items-center justify-between border-b pb-4 gap-4">
            <div>
              <Link href={`/learning/note/?id=${n.id}`} className="text-xl font-semibold hover:text-blue-600 transition">
                {n.title || 'Untitled'}
              </Link>
              <div className="text-sm text-gray-500 dark:text-gray-400">
                {new Date(n.created_at).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}
                {session && !n.published && (
                  <span className="ml-2 text-xs bg-gray-100 dark:bg-gray-800 px-2 py-1 rounded">Draft</span>
                )}
              </div>
            </div>
            {session && (
              <button onClick={() => onToggle(n)} className="text-sm text-blue-600 hover:text-blue-700">
                {n.published ? 'Unpublish' : 'Publish'}
              </button>
            )}
          </li>
        ))}
      </ul>

      <div className="mt-12 text-sm text-gray-400">
        {session ? (
          <button onClick={signOut}>Sign out</button>
        ) : (
          <button onClick={signIn}>Sign in</button>
        )}
      </div>
    </div>
  );
}
