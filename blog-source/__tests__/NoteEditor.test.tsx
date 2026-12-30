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
    await act(async () => { await vi.advanceTimersByTimeAsync(3000); }); // retry fires
    await act(async () => { await vi.advanceTimersByTimeAsync(1000); }); // debounce, then save
    expect(onSave).toHaveBeenCalledTimes(2);
    expect(screen.getByText('Saved')).toBeInTheDocument();
  });

  it('renders a live preview', () => {
    const body = setup(vi.fn().mockResolvedValue(undefined));
    fireEvent.change(body, { target: { value: '# Preview me' } });
    expect(screen.getByRole('heading', { name: 'Preview me' })).toBeInTheDocument();
  });

  it('has a title box that is saved with the note', async () => {
    const onSave = vi.fn().mockResolvedValue(undefined);
    setup(onSave);
    const title = screen.getByPlaceholderText('Title');
    fireEvent.change(title, { target: { value: 'My new title' } });
    await act(async () => { await vi.advanceTimersByTimeAsync(1000); });
    expect(onSave).toHaveBeenCalledWith({ title: 'My new title', body: '' });
  });

  it('toggles the Markdown cheat sheet', () => {
    setup(vi.fn().mockResolvedValue(undefined));
    expect(screen.queryByLabelText('Markdown cheat sheet')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Markdown help' }));
    expect(screen.getByLabelText('Markdown cheat sheet')).toBeInTheDocument();
    expect(screen.getByText('Strikethrough')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Markdown help' }));
    expect(screen.queryByLabelText('Markdown cheat sheet')).toBeNull();
  });
});
