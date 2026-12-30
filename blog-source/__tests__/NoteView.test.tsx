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
