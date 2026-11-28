import '@testing-library/jest-dom/vitest';
import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';

import { PageContainer } from './page-container';

describe('PageContainer', () => {
  it('renders children in one content wrapper', () => {
    render(
      <PageContainer data-testid="page">
        <p>page content</p>
      </PageContainer>,
    );

    const page = screen.getByTestId('page');
    expect(page.tagName).toBe('DIV');
    expect(page).toHaveTextContent('page content');
    expect(page.children).toHaveLength(1);
  });

  it('uses responsive spacing and a default maximum width', () => {
    render(
      <PageContainer data-testid="page">
        <p>page content</p>
      </PageContainer>,
    );

    const page = screen.getByTestId('page');
    expect(page.className).toContain('px-4');
    expect(page.className).toContain('py-6');
    expect(page.className).toContain('sm:px-6');
    expect(page.className).toContain('sm:py-8');
    expect(page.className).toContain('lg:px-8');
    expect(page.className).toContain('max-w-6xl');
  });

  it('supports wide and full-width content', () => {
    const { rerender } = render(
      <PageContainer data-testid="page" width="wide">
        content
      </PageContainer>,
    );
    expect(screen.getByTestId('page').className).toContain('max-w-7xl');

    rerender(
      <PageContainer data-testid="page" width="full">
        content
      </PageContainer>,
    );
    const page = screen.getByTestId('page');
    expect(page.className).toContain('max-w-none');
    expect(page.className).not.toContain('max-w-6xl');
  });

  it('merges custom classes and forwards HTML attributes', () => {
    render(
      <PageContainer
        data-testid="page"
        id="content"
        aria-label="Page content"
        className="mt-2"
      >
        content
      </PageContainer>,
    );

    const page = screen.getByTestId('page');
    expect(page).toHaveAttribute('id', 'content');
    expect(page).toHaveAttribute('aria-label', 'Page content');
    expect(page.className).toContain('mt-2');
  });

  it('uses theme token colors instead of hardcoded colors', () => {
    render(
      <PageContainer data-testid="page">
        content
      </PageContainer>,
    );

    const page = screen.getByTestId('page');
    expect(page.className).toContain('text-foreground');
    expect(page.className).not.toMatch(/#[0-9a-f]{3,8}/i);
  });
});
