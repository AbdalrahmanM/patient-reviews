// @vitest-environment jsdom

import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { Button, LoadingIndicator, Surface, VisuallyHidden } from './index';

describe('accessible UI primitives', () => {
  it('renders a keyboard-focusable button with a safe default type', () => {
    render(<Button>Continue</Button>);

    const button = screen.getByRole('button', { name: 'Continue' });
    expect(button).toHaveAttribute('type', 'button');
    expect(button.className).toContain('focus-visible:ring-4');
  });

  it('exposes loading state to assistive technology', () => {
    render(<LoadingIndicator label="Loading foundation" />);

    expect(screen.getByRole('status')).toHaveTextContent('Loading foundation');
  });

  it('provides reusable semantic surface and hidden text primitives', () => {
    render(
      <Surface aria-label="Foundation summary">
        Visible <VisuallyHidden>additional context</VisuallyHidden>
      </Surface>,
    );

    expect(screen.getByRole('region', { name: 'Foundation summary' })).toBeInTheDocument();
    expect(screen.getByText('additional context')).toHaveClass('sr-only');
  });
});
