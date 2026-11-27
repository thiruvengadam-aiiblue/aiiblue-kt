import '@testing-library/jest-dom/vitest';
import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { Button } from './button';

describe('Button', () => {
  it('displays button text and uses button as the default type', () => {
    render(<Button>Click</Button>);

    const button = screen.getByRole('button', { name: 'Click' });

    expect(button).toHaveAttribute('type', 'button');
  });

  it('applies the correct styling for the selected variant and size', () => {
    render(
      <Button variant="destructive" size="lg">
        Delete
      </Button>,
    );

    const button = screen.getByRole('button', { name: 'Delete' });

    expect(button.className).toContain('bg-red-600');
    expect(button.className).toContain('h-12');
  });

  it('calls the click handler when the button is clicked', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();

    render(<Button onClick={onClick}>Press</Button>);

    await user.click(screen.getByRole('button', { name: 'Press' }));

    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('prevents interaction when the button is disabled', () => {
    render(<Button disabled>Nope</Button>);

    expect(screen.getByRole('button', { name: 'Nope' })).toBeDisabled();
  });

  it('disables the button and sets aria-busy while loading', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();

    render(
      <Button loading onClick={onClick}>
        Save
      </Button>,
    );

    const button = screen.getByRole('button', { name: 'Save' });

    expect(button).toBeDisabled();
    expect(button).toHaveAttribute('aria-busy', 'true');

    await user.click(button);

    expect(onClick).not.toHaveBeenCalled();
  });

  it('displays left and right icons correctly', () => {
    render(
      <Button leftIcon={ArrowLeft} rightIcon={ArrowRight}>
        Nav
      </Button>,
    );

    expect(document.querySelectorAll('svg')).toHaveLength(2);
  });

  it('forwards its ref and supports additional HTML button attributes', () => {
    const ref = { current: null as HTMLButtonElement | null };

    render(
      <Button ref={ref} aria-label="Ref button" data-testid="b">
        X
      </Button>,
    );

    expect(ref.current).toBeInstanceOf(HTMLButtonElement);
    expect(screen.getByTestId('b')).toHaveAttribute('aria-label', 'Ref button');
  });

  it('uses the custom button type when provided', () => {
    render(<Button type="submit">Go</Button>);

    expect(screen.getByRole('button', { name: 'Go' })).toHaveAttribute(
      'type',
      'submit',
    );
  });

  it('uses light theme text, background, and border tokens', () => {
    render(
      <div>
        <Button>Primary</Button>
        <Button variant="outline">
          Outline
        </Button>
      </div>,
    );

    const primary = screen.getByRole('button', { name: 'Primary' });
    const outline = screen.getByRole('button', { name: 'Outline' });

    expect(primary.className).toContain('bg-foreground');
    expect(primary.className).toContain('text-background');
    expect(outline.className).toContain('border-black/[.08]');
  });

  it('uses dark theme text, background, and border tokens', () => {
    render(
      <div className="dark">
        <Button>Primary</Button>
        <Button variant="outline">
          Outline
        </Button>
      </div>,
    );

    const primary = screen.getByRole('button', { name: 'Primary' });
    const outline = screen.getByRole('button', { name: 'Outline' });

    expect(primary.className).toContain('dark:bg-background');
    expect(primary.className).toContain('dark:text-foreground');
    expect(outline.className).toContain('dark:border-white/[.145]');
  });
});
