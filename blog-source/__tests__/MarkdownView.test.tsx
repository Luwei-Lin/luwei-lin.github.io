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
