import { describe, it, expect, vi } from 'vitest';
import type { SupabaseClient } from '@supabase/supabase-js';
import { listNotes, getNote, createNote, updateNote, setPublished, deleteNote } from '@/lib/notes';

// Builds a chainable, awaitable query mock that resolves to `result`.
function query(result: { data?: unknown; error?: { message: string } | null }) {
  const q: Record<string, unknown> = {};
  for (const m of ['select', 'order', 'eq', 'insert', 'update', 'delete', 'single', 'maybeSingle']) {
    q[m] = vi.fn(() => q);
  }
  q.then = (resolve: (v: unknown) => unknown) =>
    Promise.resolve({ data: null, error: null, ...result }).then(resolve);
  return q as Record<string, ReturnType<typeof vi.fn>> & { then: unknown };
}
function client(q: ReturnType<typeof query>) {
  return { from: vi.fn(() => q) } as unknown as SupabaseClient;
}
const note = { id: 'n1', title: 't', body: 'b', published: false, created_at: 'c', updated_at: 'u' };

describe('notes', () => {
  it('lists newest first', async () => {
    const q = query({ data: [note] });
    expect(await listNotes(client(q))).toEqual([note]);
    expect(q.order).toHaveBeenCalledWith('created_at', { ascending: false });
  });

  it('gets one note or null', async () => {
    expect(await getNote(client(query({ data: note })), 'n1')).toEqual(note);
    expect(await getNote(client(query({ data: null })), 'x')).toBeNull();
  });

  it("creates a note titled with today's date", async () => {
    const q = query({ data: note });
    await createNote(client(q));
    const arg = q.insert.mock.calls[0][0] as { title: string };
    expect(arg.title).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it('updates, publishes and deletes by id', async () => {
    const q = query({});
    const sb = client(q);
    await updateNote(sb, 'n1', { body: 'new' });
    expect(q.update).toHaveBeenCalledWith({ body: 'new' });
    await setPublished(sb, 'n1', true);
    expect(q.update).toHaveBeenCalledWith({ published: true });
    await deleteNote(sb, 'n1');
    expect(q.delete).toHaveBeenCalled();
    expect(q.eq).toHaveBeenCalledWith('id', 'n1');
  });

  it('throws on a Supabase error', async () => {
    await expect(listNotes(client(query({ error: { message: 'boom' } })))).rejects.toThrow('boom');
  });
});
