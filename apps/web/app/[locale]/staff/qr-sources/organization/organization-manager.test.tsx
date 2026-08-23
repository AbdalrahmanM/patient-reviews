// @vitest-environment jsdom

import type { GovernedDistributionContextContract } from '@medar/types';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { AdministrationApi } from '../../admin/administration-api';
import { SurveyApiError } from '../../survey-api';

import { OrganizationManager } from './organization-manager';

const refs = {
  hospital: '10000000-0000-4000-8000-000000000001',
  building: '10000000-0000-4000-8000-000000000002',
  floor: '10000000-0000-4000-8000-000000000003',
  room: '10000000-0000-4000-8000-000000000004',
  service: '10000000-0000-4000-8000-000000000005',
  department: '10000000-0000-4000-8000-000000000006',
  qr: '10000000-0000-4000-8000-000000000007',
  survey: '10000000-0000-4000-8000-000000000009',
  version: '10000000-0000-4000-8000-000000000010',
} as const;
const row = (
  input: Partial<GovernedDistributionContextContract> &
    Pick<GovernedDistributionContextContract, 'reference' | 'type' | 'code' | 'label' | 'path'>,
): GovernedDistributionContextContract => ({
  active: true,
  nameAr: input.label,
  nameEn: input.label,
  nameTr: input.label,
  version: 1,
  ...input,
});
const data: readonly GovernedDistributionContextContract[] = [
  row({
    reference: refs.hospital,
    type: 'HOSPITAL',
    code: 'hospital_medar',
    label: 'Medar Hospital',
    path: 'Medar Hospital',
  }),
  row({
    reference: refs.building,
    type: 'BUILDING',
    code: 'building_a',
    displayCode: 'A',
    label: 'A Building',
    path: 'Medar Hospital / A Building',
    parentReference: refs.hospital,
  }),
  row({
    reference: refs.floor,
    type: 'FLOOR',
    code: 'floor_a_3',
    displayCode: '3',
    label: 'Floor 3',
    path: 'Medar Hospital / A Building / Floor 3',
    parentReference: refs.building,
  }),
  row({
    reference: refs.room,
    type: 'ROOM',
    code: 'room_a_3_303',
    displayCode: '303',
    label: 'Room 303',
    path: 'Medar Hospital / A Building / Floor 3 / Room 303',
    parentReference: refs.floor,
    qrSourceReference: refs.qr,
    qrStatus: 'SUSPENDED',
  }),
  row({
    reference: refs.service,
    type: 'SERVICE_POINT',
    code: 'service_303',
    label: 'Desk',
    path: 'Medar Hospital / A Building / Floor 3 / Room 303 / Desk',
    parentReference: refs.room,
    active: false,
  }),
  row({
    reference: refs.department,
    type: 'DEPARTMENT',
    code: 'internal_medicine',
    label: 'Internal Medicine',
    path: 'Internal Medicine',
  }),
];
const api = {
  assignRoomOwner: vi.fn(),
  bulkRoomQr: vi.fn(),
  bulkRoomSurveyBinding: vi.fn(),
  bulkRooms: vi.fn(),
  currentRoomOwner: vi.fn(),
  endRoomOwner: vi.fn(),
  organizationContexts: vi.fn(),
  saveOrganizationContext: vi.fn(),
  surveys: vi.fn(),
};
const context = {
  api,
  locale: 'en' as 'tr' | 'ar' | 'en',
  messages: { error: 'Safe error', loading: 'Loading' },
};
vi.mock('../../survey-shell', () => ({ useSurveyContext: () => context }));

const renderReady = async (): Promise<void> => {
  render(<OrganizationManager />);
  await screen.findByRole('treeitem', { name: /Medar Hospital/ });
};
const openToRoom = async (): Promise<void> => {
  await renderReady();
  fireEvent.click(screen.getByRole('button', { name: 'A — A Building' }));
  fireEvent.click(screen.getByRole('button', { name: '3 — Floor 3' }));
  fireEvent.click(screen.getByRole('treeitem', { name: /303 — Room 303/ }));
};

describe('R1B room and physical context administration', () => {
  afterEach(() => {
    cleanup();
    window.sessionStorage.clear();
    vi.restoreAllMocks();
  });
  beforeEach(() => {
    context.locale = 'en';
    api.organizationContexts.mockReset().mockResolvedValue(data);
    api.saveOrganizationContext.mockReset().mockResolvedValue({});
    api.currentRoomOwner.mockReset().mockResolvedValue({
      assignmentReference: '10000000-0000-4000-8000-000000000008',
      effectiveFrom: new Date(),
      owner: { label: 'Internal Medicine', reference: refs.department, type: 'DEPARTMENT' },
      version: 1,
    });
    api.assignRoomOwner.mockReset().mockResolvedValue({});
    api.endRoomOwner.mockReset().mockResolvedValue({});
    api.bulkRoomQr.mockReset().mockResolvedValue({ rows: [], survey: 'NONE' });
    api.bulkRoomSurveyBinding.mockReset().mockResolvedValue({
      rows: [
        {
          publicSourceReference: `qrs_${'a'.repeat(43)}`,
          qrSourceReference: refs.qr,
          roomLabel: '303',
          roomReference: refs.room,
          state: 'ALREADY_BOUND',
        },
      ],
      survey: 'AVAILABLE',
      surveyVersionReference: refs.version,
    });
    api.bulkRooms.mockReset().mockResolvedValue({ rows: [] });
    api.surveys.mockReset().mockResolvedValue({
      items: [
        {
          category: 'SERVICE',
          createdAt: new Date(),
          latestPublishedVersionReference: refs.version,
          machineCode: 'room_experience_01',
          purpose: 'ROOM_EXPERIENCE',
          reference: refs.survey,
          status: 'ACTIVE',
          updatedAt: new Date(),
          version: 1,
        },
        {
          category: 'SERVICE',
          createdAt: new Date(),
          latestPublishedVersionReference: '10000000-0000-4000-8000-000000000011',
          machineCode: 'room_experience_fake',
          purpose: 'GENERAL',
          reference: '10000000-0000-4000-8000-000000000012',
          status: 'ACTIVE',
          updatedAt: new Date(),
          version: 1,
        },
      ],
    });
  });

  it('shows the localized root empty state and opens a parentless Hospital form', async () => {
    api.organizationContexts.mockResolvedValue([]);
    render(<OrganizationManager />);
    expect(await screen.findByText('No hospital yet.')).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: 'Add hospital' }));
    expect(screen.getByLabelText('Type')).toHaveValue('Hospital');
    expect(screen.getByLabelText('Type')).toBeDisabled();
    expect(screen.queryByLabelText('Physical parent')).toBeNull();
  });

  it('creates the root Hospital through the existing API and enables Building creation', async () => {
    const hospital = data.find((item) => item.type === 'HOSPITAL');
    if (hospital === undefined) throw new Error('Hospital fixture is missing.');
    api.organizationContexts.mockResolvedValueOnce([]).mockResolvedValue([hospital]);
    render(<OrganizationManager />);
    fireEvent.click(await screen.findByRole('button', { name: 'Add hospital' }));
    fireEvent.change(screen.getByLabelText(/Machine code/), {
      target: { value: 'hospital_medar' },
    });
    fireEvent.change(screen.getByLabelText('Display code'), { target: { value: 'MED' } });
    fireEvent.change(screen.getByLabelText('Turkish name'), {
      target: { value: 'Medar Hastanesi' },
    });
    fireEvent.change(screen.getByLabelText('Arabic name'), {
      target: { value: 'مستشفى ميدار' },
    });
    fireEvent.change(screen.getByLabelText('English name'), {
      target: { value: 'Medar Hospital' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Create' }));
    await waitFor(() => {
      expect(api.saveOrganizationContext).toHaveBeenCalledWith(
        {
          active: true,
          code: 'hospital_medar',
          displayCode: 'MED',
          nameAr: 'مستشفى ميدار',
          nameEn: 'Medar Hospital',
          nameTr: 'Medar Hastanesi',
          type: 'HOSPITAL',
        },
        undefined,
      );
    });
    expect(await screen.findByRole('treeitem', { name: /Medar Hospital/ })).toBeVisible();
    expect(screen.getByText('No buildings yet.')).toBeVisible();
    expect(screen.getByRole('button', { name: 'Add Building' })).toBeVisible();
  });

  it('preserves the selected Hospital as the fixed Building parent and in the payload', async () => {
    const newBuilding = row({
      code: 'building_b',
      displayCode: 'B',
      label: 'B Building',
      parentReference: refs.hospital,
      path: 'Medar Hospital / B Building',
      reference: '10000000-0000-4000-8000-000000000009',
      type: 'BUILDING',
    });
    api.organizationContexts.mockResolvedValueOnce(data).mockResolvedValue([...data, newBuilding]);
    await renderReady();
    fireEvent.click(screen.getByRole('button', { name: 'Add Building' }));
    expect(screen.getByLabelText('Type')).toHaveValue('Building');
    expect(screen.getByLabelText('Physical parent')).toHaveValue('Medar Hospital');
    expect(screen.getByLabelText('Physical parent')).toBeDisabled();
    expect(screen.queryByRole('combobox', { name: 'Physical parent' })).toBeNull();
    fireEvent.change(screen.getByLabelText(/Machine code/), {
      target: { value: 'building_b' },
    });
    fireEvent.change(screen.getByLabelText('Turkish name'), { target: { value: 'B Binası' } });
    fireEvent.change(screen.getByLabelText('Arabic name'), { target: { value: 'المبنى ب' } });
    fireEvent.change(screen.getByLabelText('English name'), { target: { value: 'B Building' } });
    fireEvent.click(screen.getByRole('button', { name: 'Create' }));
    await waitFor(() => {
      expect(api.saveOrganizationContext).toHaveBeenCalledWith(
        expect.objectContaining({
          parentReference: refs.hospital,
          type: 'BUILDING',
        }),
        undefined,
      );
    });
    expect(await screen.findByRole('treeitem', { name: /B Building/ })).toBeVisible();
  });

  it('preserves the selected Building as the fixed Floor parent', async () => {
    await renderReady();
    fireEvent.click(screen.getByRole('treeitem', { name: /A — A Building/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Add Floor' }));
    expect(screen.getByLabelText('Type')).toHaveValue('Floor');
    expect(screen.getByLabelText('Physical parent')).toHaveValue('Medar Hospital / A Building');
    expect(screen.getByLabelText('Physical parent')).toBeDisabled();
  });

  it('preserves the selected Floor as the fixed Room parent', async () => {
    await renderReady();
    fireEvent.click(screen.getByRole('button', { name: 'A — A Building' }));
    fireEvent.click(screen.getByRole('treeitem', { name: /Floor 3/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Add Room' }));
    expect(screen.getByLabelText('Type')).toHaveValue('Room');
    expect(screen.getByLabelText('Physical parent')).toHaveValue(
      'Medar Hospital / A Building / Floor 3',
    );
  });

  it('preserves the selected Floor as the fixed Service Point parent', async () => {
    await renderReady();
    fireEvent.click(screen.getByRole('button', { name: 'A — A Building' }));
    fireEvent.click(screen.getByRole('treeitem', { name: /Floor 3/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Add Service point' }));
    expect(screen.getByLabelText('Type')).toHaveValue('Service point');
    expect(screen.getByLabelText('Physical parent')).toHaveValue(
      'Medar Hospital / A Building / Floor 3',
    );
  });

  it('preserves the selected Room as the fixed Service Point parent', async () => {
    await openToRoom();
    fireEvent.click(screen.getByRole('button', { name: 'Add Service point' }));
    expect(screen.getByLabelText('Type')).toHaveValue('Service point');
    expect(screen.getByLabelText('Physical parent')).toHaveValue(
      'Medar Hospital / A Building / Floor 3 / Room 303',
    );
  });

  it('does not expose the root mutation action when protected hierarchy access is denied', async () => {
    api.organizationContexts.mockRejectedValue(new Error('Forbidden'));
    render(<OrganizationManager />);
    expect(await screen.findByRole('alert')).toHaveTextContent('Safe error');
    expect(screen.queryByRole('button', { name: 'Add hospital' })).toBeNull();
  });

  it('localizes the root empty state and action in Turkish and Arabic', async () => {
    api.organizationContexts.mockResolvedValue([]);
    context.locale = 'tr';
    render(<OrganizationManager />);
    expect(await screen.findByText('Henüz hastane yok.')).toBeVisible();
    expect(screen.getByRole('button', { name: 'Hastane ekle' })).toBeVisible();
    cleanup();
    context.locale = 'ar';
    render(<OrganizationManager />);
    expect(await screen.findByText('لا يوجد مستشفى بعد.')).toBeVisible();
    expect(screen.getByRole('button', { name: 'إضافة مستشفى' })).toBeVisible();
  });

  it('renders Hospital, Building, Floor, Room and Service Point in a collapsed keyboard tree', async () => {
    await renderReady();
    expect(screen.getByRole('treeitem', { name: /Medar Hospital/ })).toBeVisible();
    expect(screen.getByRole('treeitem', { name: /A — A Building/ })).toBeVisible();
    expect(screen.queryByRole('treeitem', { name: /Floor 3/ })).toBeNull();
    fireEvent.keyDown(screen.getByRole('treeitem', { name: /Medar Hospital/ }), {
      key: 'ArrowDown',
    });
    await waitFor(() =>
      expect(screen.getByRole('treeitem', { name: /A — A Building/ })).toHaveFocus(),
    );
    fireEvent.click(screen.getByRole('button', { name: 'A — A Building' }));
    fireEvent.click(screen.getByRole('button', { name: '3 — Floor 3' }));
    fireEvent.click(screen.getByRole('button', { name: '303 — Room 303' }));
    expect(screen.getByRole('treeitem', { name: /Desk.*Inactive/ })).toBeVisible();
  });

  it('filters create-child actions using the physical matrix', async () => {
    await renderReady();
    expect(screen.getByRole('button', { name: 'Add Building' })).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Add Room' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'A — A Building' }));
    fireEvent.click(screen.getByRole('treeitem', { name: /Floor 3/ }));
    expect(screen.getByRole('button', { name: 'Add Room' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'Add Service point' })).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Add Building' })).toBeNull();
  });

  it('shows Room physical path, separate owner, QR status, and QR navigation', async () => {
    await openToRoom();
    await screen.findByText('Internal Medicine');
    expect(screen.getByText('Medar Hospital → A Building → Floor 3 → Room 303')).toBeVisible();
    expect(screen.getByText('Department')).toBeVisible();
    expect(screen.getByText('SUSPENDED QR')).toBeVisible();
    expect(screen.getByRole('link', { name: 'Open QR administration' })).toHaveAttribute(
      'href',
      `/en/staff/qr-sources/${refs.qr}`,
    );
  });

  it('shows absent owner and exposes explicit reactivation for inactive contexts', async () => {
    api.currentRoomOwner.mockResolvedValue(null);
    await openToRoom();
    await screen.findByText('No organizational owner');
    fireEvent.click(screen.getByRole('button', { name: '303 — Room 303' }));
    fireEvent.click(screen.getByRole('treeitem', { name: /Desk.*Inactive/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Reactivate' }));
    await waitFor(() => {
      expect(api.saveOrganizationContext).toHaveBeenCalledWith(
        expect.objectContaining({ active: true, expectedVersion: 1, type: 'SERVICE_POINT' }),
        refs.service,
      );
    });
  });

  it('keeps type and machine code immutable while names, display code and valid parent remain editable', async () => {
    await openToRoom();
    fireEvent.click(screen.getByRole('button', { name: 'Edit' }));
    expect(screen.getByLabelText('Type')).toBeDisabled();
    expect(screen.getByLabelText(/Machine code/)).toBeDisabled();
    expect(screen.getByLabelText('Display code')).toBeEnabled();
    expect(screen.getByLabelText('English name')).toBeEnabled();
    expect(
      within(screen.getByLabelText('Physical parent'))
        .getAllByRole('option')
        .map((option) => option.textContent),
    ).toContain('Medar Hospital / A Building / Floor 3');
  });

  it('uses searchable owner selection limited to Department, Clinic, and Unit', async () => {
    await openToRoom();
    await screen.findByText('Internal Medicine');
    fireEvent.click(screen.getByRole('button', { name: 'Change owner' }));
    fireEvent.change(screen.getByLabelText('Search owners'), { target: { value: 'internal' } });
    expect(screen.getByRole('button', { name: /Internal Medicine.*Department/ })).toBeVisible();
    expect(screen.queryByText('A Building')).toBeNull();
  });

  it('localizes TR and AR, with Arabic content ready for the RTL shell', async () => {
    context.locale = 'tr';
    render(<OrganizationManager />);
    expect(await screen.findByRole('heading', { name: 'Organizasyon ve Konumlar' })).toBeVisible();
    cleanup();
    context.locale = 'ar';
    render(<OrganizationManager />);
    expect(await screen.findByRole('heading', { name: 'التنظيم والمواقع' })).toBeVisible();
    expect(screen.getByText('الموقع الفعلي ≠ المالك التنظيمي')).toBeVisible();
  });

  it('renders actionable Step-up for bulk Room QR and preserves the workflow', async () => {
    const preview = {
      rows: [{ facilityIssue: 'AVAILABLE', qrState: 'ELIGIBLE', roomReference: refs.room }],
      survey: 'NONE',
    };
    api.bulkRoomQr
      .mockResolvedValueOnce(preview)
      .mockRejectedValueOnce(new SurveyApiError('step-up', 403));
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    const startStepUp = vi
      .spyOn(AdministrationApi.prototype, 'startStepUp')
      .mockReturnValue(new Promise<string>(() => undefined));
    document.documentElement.dataset['apiBaseUrl'] = 'https://api.example';
    await renderReady();
    fireEvent.click(screen.getByRole('button', { name: 'A — A Building' }));
    fireEvent.click(screen.getByRole('treeitem', { name: /Floor 3/ }));
    fireEvent.click(screen.getByRole('checkbox', { name: /303 — Room 303/ }));
    const previewButton = screen.getAllByRole('button', { name: 'Preview' }).at(-1);
    if (previewButton === undefined) throw new Error('QR preview action is missing.');
    fireEvent.click(previewButton);
    await screen.findByText(/"qrState": "ELIGIBLE"/u);
    fireEvent.click(screen.getByRole('button', { name: 'Provision Room QR' }));
    expect(
      await screen.findByText('Additional authentication is required for this action.'),
    ).toBeVisible();
    expect(screen.getByText(/"qrState": "ELIGIBLE"/u)).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: 'Verify with Microsoft' }));
    await waitFor(() => {
      expect(startStepUp).toHaveBeenCalledWith(
        'OTHER_APPROVED_SENSITIVE_ACTION',
        '/en/staff/qr-sources/organization',
      );
    });
    expect(window.sessionStorage.getItem('medar-bulk-room-qr-workflow')).toContain(refs.room);
  });

  it('reloads the authoritative Room QR projection after bulk provisioning', async () => {
    const roomWithoutQr = data.map((item) =>
      item.reference === refs.room
        ? { ...item, qrSourceReference: undefined, qrStatus: undefined }
        : item,
    );
    const roomWithActiveQr = data.map((item) =>
      item.reference === refs.room ? { ...item, qrStatus: 'ACTIVE' as const } : item,
    );
    api.organizationContexts
      .mockResolvedValueOnce(roomWithoutQr)
      .mockResolvedValue(roomWithActiveQr);
    api.bulkRoomQr
      .mockResolvedValueOnce({
        rows: [{ facilityIssue: 'AVAILABLE', qrState: 'ELIGIBLE', roomReference: refs.room }],
        survey: 'NONE',
      })
      .mockResolvedValueOnce({ status: 'APPLIED' });
    vi.spyOn(window, 'confirm').mockReturnValue(true);

    await renderReady();
    fireEvent.click(screen.getByRole('button', { name: 'A — A Building' }));
    fireEvent.click(screen.getByRole('treeitem', { name: /Floor 3/ }));
    fireEvent.click(screen.getByRole('checkbox', { name: /303 — Room 303/ }));
    const previewButton = screen.getAllByRole('button', { name: 'Preview' }).at(-1);
    if (previewButton === undefined) throw new Error('QR preview action is missing.');
    fireEvent.click(previewButton);
    await screen.findByText(/"qrState": "ELIGIBLE"/u);
    fireEvent.click(screen.getByRole('button', { name: 'Provision Room QR' }));

    await waitFor(() => {
      expect(api.organizationContexts).toHaveBeenCalledTimes(2);
      expect(screen.getAllByText(/303 — Room 303 — ACTIVE/u).length).toBeGreaterThan(0);
    });
  });

  it('previews one published Survey across existing operational Room QRs', async () => {
    await renderReady();
    fireEvent.click(screen.getByRole('button', { name: 'A — A Building' }));
    fireEvent.click(screen.getByRole('treeitem', { name: /Floor 3/ }));
    expect(screen.queryByRole('option', { name: 'room_experience_fake' })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('checkbox', { name: 'Bind published survey to rooms' }));
    fireEvent.change(screen.getByLabelText('Published Survey'), {
      target: { value: refs.version },
    });
    fireEvent.click(
      screen.getByRole('button', {
        name: 'Preview — Bind published survey to rooms',
      }),
    );
    await waitFor(() => {
      expect(api.bulkRoomSurveyBinding).toHaveBeenCalledWith(
        {
          confirmReplacements: false,
          roomReferences: [refs.room],
          surveyVersionReference: refs.version,
        },
        true,
      );
    });
    expect(await screen.findByText(/Already bound/u)).toBeVisible();
    expect(screen.getByRole('link', { name: 'Open QR administration' })).toHaveAttribute(
      'href',
      `/en/staff/qr-sources/${refs.qr}`,
    );
  });

  it.each([
    ['tr', 'Bu işlem için ek kimlik doğrulaması gerekiyor.', 'Microsoft ile doğrula'],
    ['ar', 'تتطلب هذه العملية تحققًا إضافيًا من الهوية.', 'التحقق عبر Microsoft'],
  ] as const)('localizes bulk Room QR Step-up in %s', async (locale, message, action) => {
    context.locale = locale;
    api.bulkRoomQr
      .mockResolvedValueOnce({ rows: [], survey: 'NONE' })
      .mockRejectedValueOnce(new SurveyApiError('step-up', 403));
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    await renderReady();
    fireEvent.click(screen.getByRole('button', { name: 'A — A Building' }));
    fireEvent.click(screen.getByRole('treeitem', { name: /Floor 3/ }));
    fireEvent.click(screen.getByRole('checkbox', { name: /303 — Room 303/ }));
    const previewButton = screen
      .getAllByRole('button', { name: locale === 'tr' ? 'Önizleme' : 'معاينة' })
      .at(-1);
    if (previewButton === undefined) throw new Error('QR preview action is missing.');
    fireEvent.click(previewButton);
    await waitFor(() => {
      expect(api.bulkRoomQr).toHaveBeenCalledTimes(1);
    });
    fireEvent.click(
      screen.getByRole('button', { name: locale === 'tr' ? 'Oda QR oluştur' : 'إنشاء QR للغرف' }),
    );
    expect(await screen.findByText(message)).toBeVisible();
    expect(screen.getByRole('button', { name: action })).toBeVisible();
  });

  it('restores the bulk Room QR preview and selection after Step-up return', async () => {
    window.sessionStorage.setItem('medar-step-up-complete', 'true');
    window.sessionStorage.setItem(
      'medar-bulk-room-qr-workflow',
      JSON.stringify({
        floorReference: refs.floor,
        preview: {
          rows: [{ facilityIssue: 'AVAILABLE', qrState: 'ELIGIBLE', roomReference: refs.room }],
          survey: 'NONE',
        },
        roomReferences: [refs.room],
        surveyVersionReference: '',
      }),
    );
    render(<OrganizationManager />);
    expect(await screen.findByText(/"qrState": "ELIGIBLE"/u)).toBeVisible();
    expect(screen.getByRole('checkbox', { name: /303 — Room 303/ })).toBeChecked();
    expect(
      screen.getByText(
        'Verification succeeded. Review the preview and confirm provisioning again.',
      ),
    ).toBeVisible();
  });

  it('maps typed domain conflicts to safe localized messages', async () => {
    api.saveOrganizationContext.mockRejectedValue(new SurveyApiError('context-parent-inactive'));
    await renderReady();
    fireEvent.click(screen.getByRole('button', { name: 'Edit' }));
    const form = screen.getByRole('button', { name: 'Save changes' }).closest('form');
    if (form === null) throw new Error('Edit form was not rendered.');
    fireEvent.submit(form);
    expect(await screen.findByRole('alert')).toHaveTextContent('The parent must be active.');
    expect(screen.getByRole('alert')).not.toHaveTextContent('REQUEST_FAILED');
  });
});
