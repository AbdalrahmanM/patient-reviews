import {
  forwardRef,
  type ButtonHTMLAttributes,
  type HTMLAttributes,
  type ReactElement,
  type ReactNode,
} from 'react';

const joinClassNames = (...classNames: readonly (string | undefined)[]): string =>
  classNames.filter((className): className is string => className !== undefined).join(' ');

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  readonly children: ReactNode;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { children, className, type = 'button', ...props },
  ref,
): ReactElement {
  return (
    <button
      className={joinClassNames(
        'inline-flex min-h-11 items-center justify-center rounded-[var(--radius-control)]',
        'bg-[var(--color-action-primary)] px-5 py-2.5 font-semibold text-[var(--color-text-on-action)]',
        'transition-colors hover:bg-[var(--color-action-primary-hover)]',
        'focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[var(--color-focus-ring)]',
        'disabled:cursor-not-allowed disabled:opacity-60 motion-reduce:transition-none',
        className,
      )}
      type={type}
      ref={ref}
      {...props}
    >
      {children}
    </button>
  );
});

export interface VisuallyHiddenProps extends HTMLAttributes<HTMLSpanElement> {
  readonly children: ReactNode;
}

export const VisuallyHidden = ({
  children,
  className,
  ...props
}: VisuallyHiddenProps): ReactElement => (
  <span className={joinClassNames('sr-only', className)} {...props}>
    {children}
  </span>
);

export interface LoadingIndicatorProps {
  readonly label: string;
}

export const LoadingIndicator = ({ label }: LoadingIndicatorProps): ReactElement => (
  <div aria-live="polite" className="inline-flex items-center gap-3" role="status">
    <span
      aria-hidden="true"
      className="size-5 animate-spin rounded-full border-2 border-[var(--color-border-strong)] border-t-transparent motion-reduce:animate-none"
    />
    <span>{label}</span>
  </div>
);

export interface SurfaceProps extends HTMLAttributes<HTMLElement> {
  readonly children: ReactNode;
}

export const Surface = ({ children, className, ...props }: SurfaceProps): ReactElement => (
  <section
    className={joinClassNames(
      'rounded-[var(--radius-surface)] border border-[var(--color-border-default)]',
      'bg-[var(--color-surface-elevated)] p-6 shadow-sm sm:p-8',
      className,
    )}
    {...props}
  >
    {children}
  </section>
);
