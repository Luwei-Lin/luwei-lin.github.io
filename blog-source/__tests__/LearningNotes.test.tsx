import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import LearningNotes from '@/components/LearningNotes';

const mocks = vi.hoisted(() => ({
  getSupabase: vi.fn(),
  listNotes: vi.fn(),
  createNote: vi.fn(),
  useSession: vi.fn(),
}));
vi.mock('@/lib/supabase', () => ({ getSupabase: mocks.getSupabase }));
vi.mock('@/lib/useSession', () => ({ useSession: mocks.useSession }));
vi.mock('@/lib/notes', () => ({
  listNotes: mocks.listNotes,
  createNote: mocks.createNote,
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

  it('creates only one note when New note is clicked twice quickly', async () => {
    mocks.useSession.mockReturnValue({ session: { user: {} }, loading: false, signIn: vi.fn(), signOut: vi.fn() });
    mocks.listNotes.mockResolvedValue([]);
    mocks.createNote.mockResolvedValue({ id: 'new' });
    render(<LearningNotes />);
    const button = await screen.findByRole('button', { name: 'New note' });
    fireEvent.click(button);
    fireEvent.click(button);
    await waitFor(() => expect(mocks.createNote).toHaveBeenCalledTimes(1));
  });
});
