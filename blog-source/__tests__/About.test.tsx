import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import AboutPage from '@/app/about/page';

describe('AboutPage', () => {
  it('renders the heading', () => {
    render(<AboutPage />);
    expect(screen.getByRole('heading', { name: /Luwei \(Luis\) Lin/i })).toBeInTheDocument();
  });

  it('renders the job title', () => {
    render(<AboutPage />);
    expect(screen.getByText(/Software Developer II · Avanti Software/i)).toBeInTheDocument();
  });

  it('renders a view resume button', () => {
    render(<AboutPage />);
    expect(screen.getByRole('button', { name: /View Resume/i })).toBeInTheDocument();
  });

  it('renders the Current Role card', () => {
    render(<AboutPage />);
    expect(screen.getByText(/Current Role/i)).toBeInTheDocument();
    expect(screen.getAllByText(/Avanti Software/i).length).toBeGreaterThan(0);
  });

  it('renders the AI-Augmented Workflow card', () => {
    render(<AboutPage />);
    expect(screen.getByText(/AI-Augmented Workflow/i)).toBeInTheDocument();
    expect(screen.getByText(/PR summaries/i)).toBeInTheDocument();
  });

  it('renders the Background card', () => {
    render(<AboutPage />);
    expect(screen.getByRole('heading', { name: /Background/i })).toBeInTheDocument();
    expect(screen.getAllByText(/University of Alberta/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/CCIE/i).length).toBeGreaterThan(0);
  });

  it('renders GitHub link', () => {
    render(<AboutPage />);
    const link = screen.getByRole('link', { name: /GitHub/i });
    expect(link).toHaveAttribute('href', 'https://github.com/Luwei-Lin');
  });

  it('renders LinkedIn link', () => {
    render(<AboutPage />);
    const link = screen.getByRole('link', { name: /LinkedIn/i });
    expect(link).toHaveAttribute('href', 'https://www.linkedin.com/in/luwei-lin');
  });

  it('renders email link', () => {
    render(<AboutPage />);
    const link = screen.getByRole('link', { name: /linluwei1996@gmail\.com/i });
    expect(link).toHaveAttribute('href', 'mailto:linluwei1996@gmail.com');
  });
});
