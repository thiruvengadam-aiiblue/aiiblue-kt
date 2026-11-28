import '@testing-library/jest-dom/vitest';
import { describe, expect, it } from 'vitest';
import { render, screen, within } from '@testing-library/react';

import { Button } from '@/components/ui/button';

import { PageHeader } from './page-header';

describe('PageHeader', () => {
  it('renders the page title as a level-one heading', () => {
    const { container } = render(<PageHeader title="Projects" />);

    expect(container.querySelector('header')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      'Projects',
    );
  });

  it('renders an optional description', () => {
    render(
      <PageHeader
        title="Projects"
        description="Manage and explore company projects."
      />,
    );

    expect(
      screen.getByText('Manage and explore company projects.'),
    ).toBeInTheDocument();
  });

  it('omits the description when it is not provided', () => {
    render(<PageHeader title="Projects" />);
    expect(
      screen.queryByText('Manage and explore company projects.'),
    ).not.toBeInTheDocument();
  });

  it('renders custom actions inside the header', () => {
    const { container } = render(
      <PageHeader title="Projects" actions={<Button>Create project</Button>} />,
    );

    const action = screen.getByRole('button', { name: 'Create project' });
    expect(action).toBeInTheDocument();
    expect(container.querySelector('header')).toContainElement(action);
  });

  it('renders accessible breadcrumbs with the current page marked', () => {
    render(
      <PageHeader
        title="Projects"
        breadcrumbs={[
          { label: 'Workspace', href: '/dashboard' },
          { label: 'Projects', href: '/projects' },
        ]}
      />,
    );

    const navigation = screen.getByRole('navigation', { name: 'Breadcrumb' });
    expect(navigation).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Workspace' })).toHaveAttribute(
      'href',
      '/dashboard',
    );
    expect(within(navigation).getByText('Projects')).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(navigation.querySelector('ol')).toBeInTheDocument();
  });

  it('does not render breadcrumb navigation when none are provided', () => {
    render(<PageHeader title="Projects" />);
    expect(
      screen.queryByRole('navigation', { name: 'Breadcrumb' }),
    ).not.toBeInTheDocument();
  });

  it('uses responsive alignment and theme token colors', () => {
    render(
      <PageHeader
        title="Projects"
        description="Manage and explore company projects."
      />,
    );

    const header = screen.getByRole('banner');
    expect(header.className).toContain('sm:flex-row');
    expect(header.className).toContain('sm:items-end');
    expect(header.className).toContain('sm:justify-between');
    expect(screen.getByRole('heading', { level: 1 }).className).toContain(
      'text-foreground',
    );
    expect(
      screen.getByText('Manage and explore company projects.').className,
    ).toContain('text-muted-foreground');
  });

  it('merges custom classes and forwards HTML attributes', () => {
    render(
      <PageHeader
        title="Projects"
        id="projects-header"
        className="mb-4"
        data-testid="page-header"
      />,
    );

    const header = screen.getByTestId('page-header');
    expect(header).toHaveAttribute('id', 'projects-header');
    expect(header.className).toContain('mb-4');
  });
});
