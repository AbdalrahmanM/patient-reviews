// @vitest-environment jsdom

import { getCaseUiMessages } from '@medar/localization';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { CaseShell } from './case-shell';

afterEach(cleanup);

describe('case shell accessibility', () => {
  it('keeps Arabic content RTL and exposes localized active Case navigation', () => {
    render(
      <CaseShell apiBaseUrl="https://api.example" locale="ar" messages={getCaseUiMessages('ar')}>
        <p>content</p>
      </CaseShell>,
    );
    expect(screen.getByText('content').closest('[dir]')).toHaveAttribute('dir', 'rtl');
    expect(screen.getByRole('navigation', { name: 'الحالات' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'التقييمات' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('link', { name: 'الاستبيانات' })).not.toHaveAttribute('aria-current');
    expect(screen.getByRole('img', { name: 'Medar Hastanesi' })).toHaveAttribute(
      'src',
      expect.stringContaining('medar-logo.png'),
    );
    expect(screen.getByRole('button', { name: 'القائمة' })).toHaveAttribute(
      'aria-expanded',
      'false',
    );
  });
  it.each([
    ['tr', 'Değerlendirmeler'],
    ['en', 'Evaluations'],
  ] as const)('marks only Cases active for %s routes', (locale, label) => {
    render(
      <CaseShell
        apiBaseUrl="https://api.example"
        locale={locale}
        messages={getCaseUiMessages(locale)}
      >
        <p>content</p>
      </CaseShell>,
    );
    expect(screen.getByRole('link', { name: label })).toHaveAttribute('aria-current', 'page');
    expect(
      screen.getByRole('link', { name: locale === 'tr' ? 'Anketler' : 'Surveys' }),
    ).not.toHaveAttribute('aria-current');
  });
});
