// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { SurveyApiError } from '../../survey-api';

import { OrganizationManager } from './organization-manager';

const context: {
  api: {
    organizationContexts: ReturnType<typeof vi.fn>;
    saveOrganizationContext: ReturnType<typeof vi.fn>;
  };
  locale: 'tr' | 'ar' | 'en';
  messages: { code: string; create: string; error: string; loading: string; type: string };
} = {
  api: { organizationContexts: vi.fn(), saveOrganizationContext: vi.fn() },
  locale: 'en',
  messages: { code: 'Code', create: 'Save', error: 'Error', loading: 'Loading', type: 'Type' },
};

vi.mock('../../survey-shell', () => ({ useSurveyContext: () => context }));

describe('R1A.1 organization administration compatibility', () => {
  afterEach(cleanup);

  beforeEach(() => {
    context.locale = 'en';
    context.api.organizationContexts.mockReset().mockResolvedValue([]);
    context.api.saveOrganizationContext.mockReset().mockResolvedValue({});
  });

  it.each([
    ['en', 'Building'],
    ['tr', 'Bina'],
    ['ar', 'مبنى'],
  ] as const)('shows the localized Building type in %s', async (locale, label) => {
    context.locale = locale;
    render(<OrganizationManager />);
    await waitFor(() => {
      expect(context.api.organizationContexts).toHaveBeenCalledWith(locale);
    });
    expect(screen.getByRole('option', { name: label })).toHaveValue('BUILDING');
  });

  it('submits Building through the existing administration contract', async () => {
    render(<OrganizationManager />);
    await waitFor(() => {
      expect(context.api.organizationContexts).toHaveBeenCalled();
    });
    fireEvent.change(screen.getByLabelText('Code'), { target: { value: 'building_a' } });
    fireEvent.change(screen.getByLabelText('Type'), { target: { value: 'BUILDING' } });
    for (const label of ['TR', 'AR', 'EN']) {
      fireEvent.change(screen.getByLabelText(label), { target: { value: `${label} name` } });
    }
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => {
      expect(context.api.saveOrganizationContext).toHaveBeenCalledWith(
        expect.objectContaining({ code: 'building_a', type: 'BUILDING' }),
        undefined,
      );
    });
  });

  it('shows a localized safe hierarchy message without exposing internal details', async () => {
    context.api.saveOrganizationContext.mockRejectedValue(new SurveyApiError('context-cycle', 422));
    render(<OrganizationManager />);
    await waitFor(() => {
      expect(context.api.organizationContexts).toHaveBeenCalled();
    });
    fireEvent.change(screen.getByLabelText('Code'), { target: { value: 'building_a' } });
    for (const label of ['TR', 'AR', 'EN']) {
      fireEvent.change(screen.getByLabelText(label), { target: { value: `${label} name` } });
    }
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('invalid hierarchy cycle');
    expect(screen.getByRole('alert')).not.toHaveTextContent(/database|prisma|sql|stack/iu);
  });
});
