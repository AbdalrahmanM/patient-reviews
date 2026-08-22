// @vitest-environment jsdom
import { getCaseUiMessages } from '@medar/localization';
import type { CaseDetail, EvaluationPage } from '@medar/types';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { CaseDetailView } from './[caseReference]/case-detail';
import { CaseApiError, type CaseAdministrationApi } from './case-api';
import { CaseList } from './case-list';
import { EvaluationDetailView } from './evaluations/[responseReference]/evaluation-detail';

const reference = '11111111-1111-4111-8111-111111111111';
const responseReference = '22222222-2222-4222-8222-222222222222';
const item: CaseDetail = {
  sourceSurveyRemoved: false,
  reference,
  responseReference,
  category: 'SERVICE',
  priority: 'CRITICAL',
  status: 'NEW',
  scope: { departmentId: 'internal-department-id' },
  createdAt: new Date('2026-08-09T08:00:00Z'),
  updatedAt: new Date('2026-08-09T08:00:00Z'),
  openedAt: new Date('2026-08-09T08:00:00Z'),
  submittedLocale: 'tr',
  triggerAnswers: [
    { questionCode: 'care_rating', ratingValue: 1 },
    { questionCode: 'cleanliness_rating', ratingValue: 2 },
  ],
  version: 1,
};
const context: {
  api: Partial<CaseAdministrationApi>;
  locale: 'tr' | 'ar' | 'en';
  messages: ReturnType<typeof getCaseUiMessages>;
} = { api: {}, locale: 'en', messages: getCaseUiMessages('en') };
vi.mock('./case-shell', () => ({ useCaseContext: () => context }));
afterEach(() => {
  cleanup();
  context.api = {};
  context.locale = 'en';
  context.messages = getCaseUiMessages('en');
  vi.restoreAllMocks();
});

describe('case queue', () => {
  it('renders loading, authorized bounded results, priority/status, safe scope, and detail navigation', async () => {
    let resolve: (page: EvaluationPage) => void = () => undefined;
    context.api = {
      evaluations: vi.fn().mockReturnValue(
        new Promise<EvaluationPage>((done) => {
          resolve = done;
        }),
      ),
    };
    render(<CaseList />);
    expect(screen.getByText('Loading case information')).toBeInTheDocument();
    resolve({
      items: [
        {
          reference: responseReference,
          category: 'SERVICE',
          classification: 'LOW_SCORE',
          receivedAt: item.createdAt,
          scope: item.scope,
          surveyMachineCode: 'pilot',
          surveyTitle: 'Pilot survey',
          surveyVersion: 1,
          lowestRating: 1,
          followUpCase: { reference, priority: item.priority, status: item.status, version: 1 },
        },
      ],
    });
    const link = await screen.findByRole('link', { name: /Pilot survey/u });
    expect(link).toHaveAttribute('href', `/en/staff/cases/evaluations/${responseReference}`);
    expect(within(link).getByText('CRITICAL')).toBeInTheDocument();
    expect(within(link).getByText('NEW')).toBeInTheDocument();
    expect(within(link).queryByText('CRITICAL · CRITICAL')).not.toBeInTheDocument();
    expect(within(link).queryByText('NEW · NEW')).not.toBeInTheDocument();
    expect(within(link).getByRole('heading', { name: 'Pilot survey' })).toBeInTheDocument();
    expect(screen.queryByText('internal-department-id')).not.toBeInTheDocument();
  });
  it('renders immutable Room context and sends the administration-safe Room filter', async () => {
    const roomReference = '33333333-3333-4333-8333-333333333333';
    const evaluations = vi.fn().mockResolvedValue({
      items: [
        {
          reference: responseReference,
          category: 'SERVICE',
          classification: 'NORMAL',
          receivedAt: item.createdAt,
          scope: {},
          surveyMachineCode: 'room_experience_01',
          surveyTitle: 'Room experience',
          surveyVersion: 1,
          physicalContext: {
            building: { reference: reference, label: 'Building A', displayCode: 'A' },
            floor: {
              reference: '44444444-4444-4444-8444-444444444444',
              label: 'Floor 3',
              displayCode: '3',
            },
            room: { reference: roomReference, label: 'Room 303', displayCode: '303' },
          },
        },
      ],
    });
    context.api = { evaluations };
    render(<CaseList />);
    expect(await screen.findByText(/Room 303 · Building A · 3/u)).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Room'), { target: { value: roomReference } });
    await waitFor(() => {
      expect(evaluations).toHaveBeenLastCalledWith(
        expect.stringContaining(`roomReference=${roomReference}`),
      );
    });
  });
  it('renders empty, safe error, retry, and forbidden states', async () => {
    context.api = { evaluations: vi.fn().mockResolvedValue({ items: [] }) };
    const view = render(<CaseList />);
    expect(await screen.findByText('No cases match these filters.')).toBeInTheDocument();
    cleanup();
    context.api = { evaluations: vi.fn().mockRejectedValue(new CaseApiError('server')) };
    render(<CaseList />);
    expect(await screen.findByRole('alert')).toHaveTextContent('could not be loaded safely');
    view.unmount();
    cleanup();
    context.api = { evaluations: vi.fn().mockRejectedValue(new CaseApiError('denied')) };
    render(<CaseList />);
    expect(await screen.findByRole('alert')).toHaveTextContent('not authorized');
  });
  it.each(['tr', 'ar', 'en'] as const)('renders %s localization', async (locale) => {
    context.locale = locale;
    context.messages = getCaseUiMessages(locale);
    context.api = { evaluations: vi.fn().mockResolvedValue({ items: [] }) };
    render(<CaseList />);
    expect(
      await screen.findByRole('heading', {
        name: locale === 'tr' ? 'Değerlendirmeler' : locale === 'ar' ? 'التقييمات' : 'Evaluations',
      }),
    ).toBeInTheDocument();
  });
});

describe('evaluation detail', () => {
  it('shows Hospital, Building, Floor, and Room from the immutable response snapshot', async () => {
    context.api = {
      evaluation: vi.fn().mockResolvedValue({
        reference: responseReference,
        category: 'SERVICE',
        classification: 'NORMAL',
        receivedAt: item.createdAt,
        scope: {},
        surveyMachineCode: 'room_experience_01',
        surveyTitle: 'Room experience',
        surveyVersion: 1,
        submittedLocale: 'tr',
        answers: [],
        physicalContext: {
          hospital: { reference, label: 'Medar Hospital' },
          building: { reference: '33333333-3333-4333-8333-333333333333', label: 'Building A' },
          floor: {
            reference: '44444444-4444-4444-8444-444444444444',
            label: 'Floor 3',
            displayCode: '3',
          },
          room: {
            reference: '55555555-5555-4555-8555-555555555555',
            label: 'Room 303',
            displayCode: '303',
          },
        },
      }),
    };
    render(<EvaluationDetailView responseReference={responseReference} />);
    expect(await screen.findByRole('heading', { name: 'Physical context' })).toBeInTheDocument();
    expect(screen.getByText('303')).toBeInTheDocument();
    expect(screen.getByText('Medar Hospital')).toBeInTheDocument();
  });
});

describe('case detail and transitions', () => {
  it('renders one case with multiple triggers and excludes internal scope IDs', async () => {
    context.api = { case: vi.fn().mockResolvedValue(item) };
    render(<CaseDetailView caseReference={reference} />);
    expect(
      await screen.findByRole('heading', { name: 'Low-rating case details' }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: reference })).not.toBeInTheDocument();
    expect(screen.getByText(reference)).toBeInTheDocument();
    expect(screen.getAllByRole('listitem')).toHaveLength(2);
    expect(screen.getByText('care_rating')).toBeInTheDocument();
    expect(screen.getByText('1 / 5')).toHaveAttribute('dir', 'ltr');
    expect(screen.queryByText('internal-department-id')).not.toBeInTheDocument();
  });
  it('sends one authorized versioned transition and prevents duplicate submission', async () => {
    let finish: () => void = () => undefined;
    const transition = vi.fn().mockReturnValue(
      new Promise<void>((done) => {
        finish = done;
      }),
    );
    const load = vi.fn().mockResolvedValue(item);
    context.api = { case: load, transition };
    render(<CaseDetailView caseReference={reference} />);
    const button = await screen.findByRole('button', { name: 'Move case to' });
    fireEvent.click(button);
    fireEvent.click(button);
    expect(transition).toHaveBeenCalledTimes(1);
    expect(transition).toHaveBeenCalledWith(reference, 1, 'IN_REVIEW', '');
    expect(button).toBeDisabled();
    finish();
    await waitFor(() => {
      expect(load).toHaveBeenCalledTimes(2);
    });
  });
  it.each([
    ['stale', 'changed while you were working'],
    ['invalid', 'not valid for the current case state'],
  ] as const)('handles %s transition safely', async (kind, text) => {
    context.api = {
      case: vi.fn().mockResolvedValue(item),
      transition: vi.fn().mockRejectedValue(new CaseApiError(kind)),
    };
    render(<CaseDetailView caseReference={reference} />);
    fireEvent.click(await screen.findByRole('button', { name: 'Move case to' }));
    expect(await screen.findByRole('status')).toHaveTextContent(text);
  });
  it('uses the status-update permission message for a forbidden transition', async () => {
    const transition = vi.fn().mockRejectedValue(new CaseApiError('denied'));
    context.api = {
      case: vi.fn().mockResolvedValue(item),
      transition,
    };
    render(<CaseDetailView caseReference={reference} />);
    const button = await screen.findByRole('button', { name: 'Move case to' });
    fireEvent.click(button);
    expect(await screen.findByRole('status')).toHaveTextContent(
      'You do not have permission to change this case status.',
    );
    expect(screen.getByRole('status')).not.toHaveTextContent('view cases in this scope');
    expect(button).toBeDisabled();
    expect(screen.getByRole('combobox', { name: 'Move case to' })).toBeDisabled();
    fireEvent.click(button);
    expect(transition).toHaveBeenCalledTimes(1);
  });
  it('renders localized Arabic domain values without raw English enums', async () => {
    context.locale = 'ar';
    context.messages = getCaseUiMessages('ar');
    context.api = {
      case: vi.fn().mockResolvedValue({ ...item, status: 'IN_REVIEW' }),
    };
    render(<CaseDetailView caseReference={reference} />);
    expect(await screen.findByText('حرجة')).toBeInTheDocument();
    expect(screen.getByText('قيد المراجعة')).toBeInTheDocument();
    expect(screen.getAllByText(/الخدمة/u).length).toBeGreaterThan(0);
    expect(screen.queryByText(/CRITICAL|IN_REVIEW|SERVICE/u)).not.toBeInTheDocument();
    expect(screen.getByText('1 / 5')).toHaveAttribute('dir', 'ltr');
  });
  it('renders forbidden detail', async () => {
    context.api = { case: vi.fn().mockRejectedValue(new CaseApiError('denied')) };
    render(<CaseDetailView caseReference={reference} />);
    expect(await screen.findByRole('alert')).toHaveTextContent('not authorized');
  });
});

describe('case API CSRF', () => {
  it('sends the existing CSRF token for transitions', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve({ data: { csrfToken: 'token' } }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve({ data: { status: 'UPDATED' } }),
      });
    vi.stubGlobal('fetch', fetchMock);
    const { CaseAdministrationApi } = await import('./case-api');
    await new CaseAdministrationApi('https://api.example').transition(reference, 1, 'IN_REVIEW');
    const request = fetchMock.mock.calls[1]?.[1] as RequestInit;
    expect(new Headers(request.headers).get('x-csrf-token')).toBe('token');
    expect(request.credentials).toBe('include');
    vi.unstubAllGlobals();
  });
});
