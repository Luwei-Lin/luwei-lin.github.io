# Learning Notes Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a private-by-default, publishable Markdown notebook to the `/learning` section.

**Architecture:** Static Next.js export (client-side only data). Browser talks to Supabase (Postgres + GitHub OAuth). Row-level security enforces that anon users read only `published = true` rows and only the owner's Supabase user id can read/write everything. UI: `LearningNotes` (list) and `NoteView` (view/edit one note, id via `?id=`), sharing `MarkdownView` and `NoteEditor`.

**Tech Stack:** Next.js 16 (webpack build), React 18, Tailwind + typography, Vitest + Testing Library, `@supabase/supabase-js`, `react-markdown` + `remark-gfm`.

## Global Constraints

- All work is in `blog-source/`. Build with `npx next build --webpack`; test with `npx vitest run`; type-check with `npx tsc --noEmit`.
- Env vars: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` (public by design). Local values live in `.env.local` (gitignored).
- When Supabase is unconfigured, `/learning` shows the existing placeholder and nothing throws.
- Markdown is rendered without raw HTML (react-markdown default), since published content is shown to the public.
- Owner = the one Supabase user id in the RLS policies. Do NOT use `user_metadata` for authorization (user-editable).
- Commit after each task. Commit messages end with:
  `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>` and `Claude-Session: https://claude.ai/code/session_012ypafNNHie57aAuVi8odmF`

---

### Task 1: Dependencies, Supabase client, SQL, env example

**Files:**
- Modify: `blog-source/package.json` (via npm)
- Create: `blog-source/lib/supabase.ts`
- Create: `blog-source/supabase/01-schema.sql`
- Create: `blog-source/supabase/02-owner-policies.sql`
- Modify: `blog-source/.env.example`

**Interfaces:**
- Produces: `getSupabase(): SupabaseClient | null`

- [ ] **Step 1: Install**

```bash
cd blog-source && npm install @supabase/supabase-js react-markdown@^9
```

- [ ] **Step 2: Create `lib/supabase.ts`**

```ts
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

let client: SupabaseClient | null | undefined;

/** Returns the shared Supabase client, or null when env vars are not set. */
export function getSupabase(): SupabaseClient | null {
  if (client !== undefined) return client;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  client = url && key ? createClient(url, key) : null;
  return client;
}
```

- [ ] **Step 3: Create `supabase/01-schema.sql`** (run first, in the Supabase SQL editor)

```sql
create table if not exists public.notes (
  id uuid primary key default gen_random_uuid(),
  title text not null default '',
  body text not null default '',
  published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.touch_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

drop trigger if exists notes_touch_updated_at on public.notes;
create trigger notes_touch_updated_at before update on public.notes
  for each row execute function public.touch_updated_at();

alter table public.notes enable row level security;

drop policy if exists "public reads published" on public.notes;
create policy "public reads published" on public.notes
  for select using (published = true);
```

- [ ] **Step 4: Create `supabase/02-owner-policies.sql`** (run AFTER the first GitHub login; replace `OWNER_UID` with your user's UUID from Supabase → Authentication → Users)

```sql
drop policy if exists "owner full access" on public.notes;
create policy "owner full access" on public.notes
  for all
  using (auth.uid() = 'OWNER_UID'::uuid)
  with check (auth.uid() = 'OWNER_UID'::uuid);
```

- [ ] **Step 5: Append to `.env.example`**

```
# Supabase (Learning notes) — copy to .env.local
NEXT_PUBLIC_SUPABASE_URL=https://YOUR-PROJECT.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
```

- [ ] **Step 6: Type-check and commit**

Run: `npx tsc --noEmit` → no errors.

```bash
git add blog-source/package.json blog-source/package-lock.json blog-source/lib/supabase.ts blog-source/supabase blog-source/.env.example
git commit -m "Add Supabase client, notes schema and RLS SQL"
```

---

### Task 2: Notes data layer (`lib/notes.ts`)

**Files:**
- Create: `blog-source/lib/notes.ts`
- Test: `blog-source/__tests__/notes.test.ts`

**Interfaces:**
- Consumes: `SupabaseClient` type
- Produces:
  - `interface Note { id: string; title: string; body: string; published: boolean; created_at: string; updated_at: string }`
  - `listNotes(sb): Promise<Note[]>` (newest first)
  - `getNote(sb, id): Promise<Note | null>`
  - `createNote(sb): Promise<Note>` (title = today's date `YYYY-MM-DD`)
  - `updateNote(sb, id, patch: { title?: string; body?: string }): Promise<void>`
  - `setPublished(sb, id, published: boolean): Promise<void>`
  - `deleteNote(sb, id): Promise<void>`
  - All throw `Error(message)` on a Supabase error.

- [ ] **Step 1: Write failing tests** `__tests__/notes.test.ts`

```ts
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

  it('creates a note titled with today\'s date', async () => {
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
```

- [ ] **Step 2: Run** `npx vitest run __tests__/notes.test.ts` → FAIL (module missing).

- [ ] **Step 3: Implement `lib/notes.ts`**

```ts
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
```

- [ ] **Step 4: Run** `npx vitest run __tests__/notes.test.ts` → PASS.
- [ ] **Step 5: Commit** `git add blog-source/lib/notes.ts blog-source/__tests__/notes.test.ts && git commit -m "Add notes data layer"`

---

### Task 3: MarkdownView

**Files:**
- Create: `blog-source/components/MarkdownView.tsx`
- Test: `blog-source/__tests__/MarkdownView.test.tsx`

**Interfaces:**
- Produces: `default MarkdownView({ source: string })`

- [ ] **Step 1: Failing test**

```tsx
import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import MarkdownView from '@/components/MarkdownView';

describe('MarkdownView', () => {
  it('renders headings and GFM tables', () => {
    render(<MarkdownView source={'# Hello\n\n| a | b |\n|---|---|\n| 1 | 2 |'} />);
    expect(screen.getByRole('heading', { name: 'Hello' })).toBeInTheDocument();
    expect(screen.getByRole('table')).toBeInTheDocument();
  });

  it('does not render raw HTML', () => {
    const { container } = render(<MarkdownView source={'<script>alert(1)</script>ok'} />);
    expect(container.querySelector('script')).toBeNull();
  });
});
```

- [ ] **Step 2: Run** → FAIL.
- [ ] **Step 3: Implement**

```tsx
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

export default function MarkdownView({ source }: { source: string }) {
  return (
    <div className="prose dark:prose-invert max-w-none">
      <ReactMarkdown remarkPlugins={[remarkGfm]}>{source}</ReactMarkdown>
    </div>
  );
}
```

- [ ] **Step 4: Run** → PASS. **Step 5: Commit** `git add blog-source/components/MarkdownView.tsx blog-source/__tests__/MarkdownView.test.tsx && git commit -m "Add MarkdownView"`

---

### Task 4: NoteEditor with autosave

**Files:**
- Create: `blog-source/components/NoteEditor.tsx`
- Test: `blog-source/__tests__/NoteEditor.test.tsx`

**Interfaces:**
- Consumes: `MarkdownView`
- Produces: `default NoteEditor(props: { initialTitle: string; initialBody: string; onSave: (v: { title: string; body: string }) => Promise<void>; delayMs?: number; retryMs?: number })`. Status text shown: `Saved`, `Saving…`, `Unsaved`.

- [ ] **Step 1: Failing tests**

```tsx
import { render, screen, fireEvent, act } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import NoteEditor from '@/components/NoteEditor';

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

function setup(onSave: (v: { title: string; body: string }) => Promise<void>) {
  render(<NoteEditor initialTitle="T" initialBody="" onSave={onSave} delayMs={1000} retryMs={3000} />);
  return screen.getByLabelText('Note body');
}

describe('NoteEditor', () => {
  it('autosaves after typing stops and shows Saved', async () => {
    const onSave = vi.fn().mockResolvedValue(undefined);
    const body = setup(onSave);
    fireEvent.change(body, { target: { value: 'hello' } });
    expect(screen.getByText('Unsaved')).toBeInTheDocument();
    await act(async () => { await vi.advanceTimersByTimeAsync(1000); });
    expect(onSave).toHaveBeenCalledWith({ title: 'T', body: 'hello' });
    expect(screen.getByText('Saved')).toBeInTheDocument();
  });

  it('keeps content, shows Unsaved on failure, then retries', async () => {
    const onSave = vi.fn().mockRejectedValueOnce(new Error('offline')).mockResolvedValue(undefined);
    const body = setup(onSave);
    fireEvent.change(body, { target: { value: 'x' } });
    await act(async () => { await vi.advanceTimersByTimeAsync(1000); });
    expect(screen.getByText('Unsaved')).toBeInTheDocument();
    expect(body).toHaveValue('x');
    await act(async () => { await vi.advanceTimersByTimeAsync(3000 + 1000); });
    expect(onSave).toHaveBeenCalledTimes(2);
    expect(screen.getByText('Saved')).toBeInTheDocument();
  });

  it('renders a live preview', () => {
    const body = setup(vi.fn().mockResolvedValue(undefined));
    fireEvent.change(body, { target: { value: '# Preview me' } });
    expect(screen.getByRole('heading', { name: 'Preview me' })).toBeInTheDocument();
  });
});
```

- [ ] **Step 2: Run** → FAIL.
- [ ] **Step 3: Implement**

```tsx
'use client';

import { useEffect, useRef, useState } from 'react';
import MarkdownView from './MarkdownView';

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
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="text-2xl font-bold bg-transparent border-b border-transparent focus:border-gray-400 outline-none flex-1"
        />
        <span className={`text-sm ${status === 'unsaved' ? 'text-red-600' : 'text-gray-500'}`}>
          {LABEL[status]}
        </span>
      </div>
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
```

- [ ] **Step 4: Run** → PASS. **Step 5: Commit** `git add blog-source/components/NoteEditor.tsx blog-source/__tests__/NoteEditor.test.tsx && git commit -m "Add NoteEditor with autosave"`

---

### Task 5: Session hook and Learning list

**Files:**
- Create: `blog-source/lib/useSession.ts`
- Create: `blog-source/components/LearningNotes.tsx`
- Modify: `blog-source/app/learning/page.tsx`
- Test: `blog-source/__tests__/LearningNotes.test.tsx`

**Interfaces:**
- Consumes: `getSupabase`, `listNotes`, `createNote`, `setPublished`, `Note`
- Produces:
  - `useSession(): { session: Session | null; loading: boolean; signIn(): Promise<void>; signOut(): Promise<void> }`
  - `default LearningNotes()` (client component)

- [ ] **Step 1: Create `lib/useSession.ts`**

```ts
'use client';

import { useEffect, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { getSupabase } from '@/lib/supabase';

export function useSession() {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const sb = getSupabase();
    if (!sb) {
      setLoading(false);
      return;
    }
    sb.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoading(false);
    });
    const { data } = sb.auth.onAuthStateChange((_event, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);

  const signIn = async () => {
    await getSupabase()?.auth.signInWithOAuth({
      provider: 'github',
      options: { redirectTo: window.location.href },
    });
  };
  const signOut = async () => {
    await getSupabase()?.auth.signOut();
  };

  return { session, loading, signIn, signOut };
}
```

- [ ] **Step 2: Failing test** `__tests__/LearningNotes.test.tsx`

```tsx
import { render, screen, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import LearningNotes from '@/components/LearningNotes';

const mocks = vi.hoisted(() => ({
  getSupabase: vi.fn(),
  listNotes: vi.fn(),
  useSession: vi.fn(),
}));
vi.mock('@/lib/supabase', () => ({ getSupabase: mocks.getSupabase }));
vi.mock('@/lib/useSession', () => ({ useSession: mocks.useSession }));
vi.mock('@/lib/notes', () => ({
  listNotes: mocks.listNotes,
  createNote: vi.fn(),
  setPublished: vi.fn(),
}));
vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock('next/link', () => ({
  default: ({ href, children }: { href: string; children: React.ReactNode }) => <a href={href}>{children}</a>,
}));

const pub = { id: 'a', title: 'Public note', body: '', published: true, created_at: '2026-12-01T00:00:00Z', updated_at: '' };
const draft = { id: 'b', title: 'Draft note', body: '', published: false, created_at: '2026-12-02T00:00:00Z', updated_at: '' };

beforeEach(() => {
  vi.clearAllMocks();
  mocks.getSupabase.mockReturnValue({});
  mocks.useSession.mockReturnValue({ session: null, loading: false, signIn: vi.fn(), signOut: vi.fn() });
});

describe('LearningNotes', () => {
  it('shows the placeholder when Supabase is not configured', () => {
    mocks.getSupabase.mockReturnValue(null);
    render(<LearningNotes />);
    expect(screen.getByText('Learning notes coming soon.')).toBeInTheDocument();
  });

  it('visitors see notes but no New note button', async () => {
    mocks.listNotes.mockResolvedValue([pub]);
    render(<LearningNotes />);
    expect(await screen.findByText('Public note')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'New note' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Sign in' })).toBeInTheDocument();
  });

  it('owner sees drafts, a Draft badge and New note', async () => {
    mocks.useSession.mockReturnValue({ session: { user: {} }, loading: false, signIn: vi.fn(), signOut: vi.fn() });
    mocks.listNotes.mockResolvedValue([draft, pub]);
    render(<LearningNotes />);
    await waitFor(() => expect(screen.getByText('Draft note')).toBeInTheDocument());
    expect(screen.getByText('Draft')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'New note' })).toBeInTheDocument();
  });

  it('shows an unavailable message when loading fails', async () => {
    mocks.listNotes.mockRejectedValue(new Error('x'));
    render(<LearningNotes />);
    expect(await screen.findByText('Notes are temporarily unavailable.')).toBeInTheDocument();
  });
});
```

- [ ] **Step 3: Run** → FAIL.
- [ ] **Step 4: Implement `components/LearningNotes.tsx`**

```tsx
'use client';

import { useCallback, useEffect, useState } from 'react';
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
    const note = await createNote(sb);
    router.push(`/learning/note/?id=${note.id}`);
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
```

- [ ] **Step 5: Replace the placeholder paragraph in `app/learning/page.tsx`** — import `LearningNotes from '@/components/LearningNotes'` and render `<LearningNotes />` instead of `<p ...>Learning notes coming soon.</p>`.
- [ ] **Step 6: Run** `npx vitest run && npx tsc --noEmit` → PASS.
- [ ] **Step 7: Commit** `git add blog-source/lib/useSession.ts blog-source/components/LearningNotes.tsx blog-source/app/learning/page.tsx blog-source/__tests__/LearningNotes.test.tsx && git commit -m "Add Learning notes list with sign-in"`

---

### Task 6: Single note page

**Files:**
- Create: `blog-source/components/NoteView.tsx`
- Create: `blog-source/app/learning/note/page.tsx`
- Test: `blog-source/__tests__/NoteView.test.tsx`

**Interfaces:**
- Consumes: `getSupabase`, `useSession`, `getNote`, `updateNote`, `setPublished`, `deleteNote`, `NoteEditor`, `MarkdownView`
- Produces: `default NoteView()` reading `?id=` via `useSearchParams`

- [ ] **Step 1: Failing test** `__tests__/NoteView.test.tsx`

```tsx
import { render, screen } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import NoteView from '@/components/NoteView';

const mocks = vi.hoisted(() => ({ getNote: vi.fn(), useSession: vi.fn() }));
vi.mock('@/lib/supabase', () => ({ getSupabase: () => ({}) }));
vi.mock('@/lib/useSession', () => ({ useSession: mocks.useSession }));
vi.mock('@/lib/notes', () => ({
  getNote: mocks.getNote,
  updateNote: vi.fn(),
  setPublished: vi.fn(),
  deleteNote: vi.fn(),
}));
vi.mock('next/navigation', () => ({
  useSearchParams: () => new URLSearchParams('id=n1'),
  useRouter: () => ({ push: vi.fn() }),
}));
vi.mock('next/link', () => ({
  default: ({ href, children }: { href: string; children: React.ReactNode }) => <a href={href}>{children}</a>,
}));

const base = { id: 'n1', title: 'My note', body: '# Body', created_at: '', updated_at: '' };

beforeEach(() => {
  vi.clearAllMocks();
  mocks.useSession.mockReturnValue({ session: null, loading: false, signIn: vi.fn(), signOut: vi.fn() });
});

describe('NoteView', () => {
  it('shows a published note read-only to visitors', async () => {
    mocks.getNote.mockResolvedValue({ ...base, published: true });
    render(<NoteView />);
    expect(await screen.findByRole('heading', { name: 'My note' })).toBeInTheDocument();
    expect(screen.queryByLabelText('Note body')).toBeNull();
  });

  it('shows not found when the note is not visible', async () => {
    mocks.getNote.mockResolvedValue(null);
    render(<NoteView />);
    expect(await screen.findByText('Note not found.')).toBeInTheDocument();
  });

  it('shows the editor to the owner', async () => {
    mocks.useSession.mockReturnValue({ session: { user: {} }, loading: false, signIn: vi.fn(), signOut: vi.fn() });
    mocks.getNote.mockResolvedValue({ ...base, published: false });
    render(<NoteView />);
    expect(await screen.findByLabelText('Note body')).toBeInTheDocument();
  });
});
```

- [ ] **Step 2: Run** → FAIL.
- [ ] **Step 3: Implement `components/NoteView.tsx`**

```tsx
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
```

- [ ] **Step 4: Create `app/learning/note/page.tsx`**

```tsx
import { Suspense } from 'react';
import NoteView from '@/components/NoteView';

export const metadata = { title: 'Note | Luwei (Luis) Lin' };

export default function NotePage() {
  return (
    <div className="container mx-auto px-4 py-16">
      <div className="max-w-6xl mx-auto">
        <Suspense fallback={<p className="text-gray-500">Loading…</p>}>
          <NoteView />
        </Suspense>
      </div>
    </div>
  );
}
```

- [ ] **Step 5: Run** `npx vitest run && npx tsc --noEmit` → PASS.
- [ ] **Step 6: Commit** `git add blog-source/components/NoteView.tsx blog-source/app/learning/note/page.tsx blog-source/__tests__/NoteView.test.tsx && git commit -m "Add single note page"`

---

### Task 7: Build verification and live check against Supabase

**Files:** `.env.local` (not committed), update spec step "Owner setup".

- [ ] **Step 1:** Update `docs/superpowers/specs/2026-12-29-learning-notes-design.md`: replace "owner's GitHub user id" with "owner's Supabase user id (UUID, copied from Authentication → Users after the first login; never `user_metadata`)". Commit.
- [ ] **Step 2:** `cd blog-source && npx next build --webpack` → success, route list includes `/learning/note`.
- [ ] **Step 3 (owner-assisted):** with `.env.local` filled and 01-schema.sql run: `npx next dev --webpack`, sign in with GitHub, run 02-owner-policies.sql, then verify:
  1. Create a note → autosaves, shows Saved.
  2. In a private window (signed out), `/learning/` does not list the draft; opening `/learning/note/?id=<draft id>` shows "Note not found."
  3. Publish it → the private window now lists and shows it.
  4. In the private window, the browser console call `supabase.from('notes').insert(...)` is rejected (RLS).
- [ ] **Step 4:** Report results honestly; do not claim RLS works until step 3 passes.
