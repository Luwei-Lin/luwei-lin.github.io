import type { SupabaseClient } from '@supabase/supabase-js';

export interface Note {
  id: string;
  title: string;
  body: string;
  published: boolean;
  created_at: string;
  updated_at: string;
}

function check(error: { message: string } | null) {
  if (error) throw new Error(error.message);
}

export async function listNotes(sb: SupabaseClient): Promise<Note[]> {
  const { data, error } = await sb
    .from('notes')
    .select('*')
    .order('created_at', { ascending: false });
  check(error);
  return (data ?? []) as Note[];
}

export async function getNote(sb: SupabaseClient, id: string): Promise<Note | null> {
  const { data, error } = await sb.from('notes').select('*').eq('id', id).maybeSingle();
  check(error);
  return (data as Note | null) ?? null;
}

export async function createNote(sb: SupabaseClient): Promise<Note> {
  const title = new Date().toISOString().slice(0, 10);
  const { data, error } = await sb.from('notes').insert({ title }).select().single();
  check(error);
  return data as Note;
}

export async function updateNote(
  sb: SupabaseClient,
  id: string,
  patch: { title?: string; body?: string },
): Promise<void> {
  const { error } = await sb.from('notes').update(patch).eq('id', id);
  check(error);
}

export async function setPublished(sb: SupabaseClient, id: string, published: boolean): Promise<void> {
  const { error } = await sb.from('notes').update({ published }).eq('id', id);
  check(error);
}

export async function deleteNote(sb: SupabaseClient, id: string): Promise<void> {
  const { error } = await sb.from('notes').delete().eq('id', id);
  check(error);
}
