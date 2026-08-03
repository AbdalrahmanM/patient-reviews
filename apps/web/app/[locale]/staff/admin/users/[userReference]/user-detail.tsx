'use client';

import type { AdministrationMessages } from '@medar/localization';
import type { Locale } from '@medar/types';
import { LoadingIndicator, Surface } from '@medar/ui';
import type { ReactElement } from 'react';
import { useCallback, useEffect, useMemo, useState } from 'react';

import {
  ConfirmDialog,
  ErrorPanel,
  formatDate,
  Section,
  StepUpCompleteNotice,
} from '../../admin-ui';
import {
  AdministrationApi,
  AdministrationApiError,
  shortReference,
  type Assignment,
  type Catalog,
  type Deny,
  type EffectiveAccess,
  type Eligibility,
  type Identity,
  type Page,
  type Scope,
  type Session,
  type UserDetail as User,
} from '../../administration-api';

interface DetailData {
  readonly assignments: Page<Assignment>;
  readonly catalog: Catalog;
  readonly denies: Page<Deny>;
  readonly effective: EffectiveAccess;
  readonly eligibility: Page<Eligibility>;
  readonly identities: Page<Identity>;
  readonly sessions: Page<Session> | undefined;
  readonly sessionsError: unknown;
  readonly user: User;
}
const eligibleRoles = ['CHIEF_MEDICAL_OFFICER', 'GENERAL_MANAGER', 'SUPER_ADMIN'] as const;

export const UserDetail = ({
  apiBaseUrl,
  locale,
  messages,
  userReference,
}: {
  readonly apiBaseUrl: string;
  readonly locale: Locale;
  readonly messages: AdministrationMessages;
  readonly userReference: string;
}): ReactElement => {
  const api = useMemo(() => new AdministrationApi(apiBaseUrl), [apiBaseUrl]);
  const [data, setData] = useState<DetailData>();
  const [error, setError] = useState<unknown>();
  const [loading, setLoading] = useState(true);
  const [reason, setReason] = useState('ACCESS_APPROVED');
  const [status, setStatus] = useState<string>();
  const load = useCallback(async (): Promise<void> => {
    setLoading(true);
    setError(undefined);
    try {
      const [user, catalog, identities, assignments, denies, eligibility, effective] =
        await Promise.all([
          api.user(userReference),
          api.catalog(),
          api.identities(userReference),
          api.assignments(userReference),
          api.denies(userReference),
          api.eligibility(userReference),
          api.effectiveAccess(userReference),
        ]);
      let sessions: Page<Session> | undefined;
      let sessionsError: unknown;
      try {
        sessions = await api.sessions(userReference);
      } catch (caught: unknown) {
        sessionsError = caught;
      }
      setData({
        assignments,
        catalog,
        denies,
        effective,
        eligibility,
        identities,
        sessions,
        sessionsError,
        user,
      });
    } catch (caught: unknown) {
      setError(caught);
    } finally {
      setLoading(false);
    }
  }, [api, userReference]);
  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    return () => {
      window.clearTimeout(timer);
    };
  }, [load]);
  const mutate = async (
    path: string,
    body: Readonly<Record<string, unknown>>,
    method: 'POST' | 'PATCH' = 'POST',
  ): Promise<void> => {
    if (method === 'POST') await api.mutate(path, body);
    else await api.patch(path, body);
    setStatus(messages.success);
    await load();
  };
  if (loading && data === undefined) return <LoadingIndicator label={messages.loading} />;
  if (error !== undefined || data === undefined)
    return <ErrorPanel error={error} messages={messages} onRefresh={() => void load()} />;
  const governedEligible = data.user.effectiveRoleCodes.some((role) =>
    eligibleRoles.some((allowed) => allowed === role),
  );
  return (
    <>
      <StepUpCompleteNotice messages={messages} />
      {status === undefined ? null : (
        <div className="admin-status" role="status">
          {status}
        </div>
      )}
      <div className="mb-4">
        <a className="admin-link" href={`/${locale}/staff/admin/users`}>
          ← {messages.users}
        </a>
      </div>
      <Surface aria-labelledby="user-heading">
        <p className="text-sm font-semibold text-[var(--color-text-secondary)]">
          {messages.genericUser} {shortReference(data.user.reference)}
        </p>
        <h1 className="mt-1 text-3xl font-bold" id="user-heading">
          {messages.userDetail}
        </h1>
        <dl className="admin-summary">
          <div>
            <dt>{messages.status}</dt>
            <dd>{data.user.status === 'ACTIVE' ? messages.active : messages.disabled}</dd>
          </div>
          <div>
            <dt>{messages.identities}</dt>
            <dd>{data.user.activeIdentityCount}</dd>
          </div>
          <div>
            <dt>{messages.effectiveRoles}</dt>
            <dd>{data.user.effectiveRoleCodes.join(', ') || '—'}</dd>
          </div>
        </dl>
        <div className="mt-5 flex flex-wrap gap-3">
          <ConfirmDialog
            description={
              data.user.status === 'ACTIVE' ? messages.userDisableEffect : messages.userEnableEffect
            }
            messages={messages}
            onConfirm={() =>
              mutate(
                `/api/v1/admin/users/${data.user.reference}/${data.user.status === 'ACTIVE' ? 'disable' : 'enable'}`,
                { expectedVersion: data.user.version, reasonCode: reason },
              )
            }
            title={data.user.status === 'ACTIVE' ? messages.disabled : messages.active}
            triggerLabel={
              data.user.status === 'ACTIVE'
                ? messages.userStatus + ': ' + messages.disabled
                : messages.enableUser
            }
          >
            <ReasonSelect
              catalog={data.catalog}
              messages={messages}
              onChange={setReason}
              value={reason}
            />
          </ConfirmDialog>
        </div>
      </Surface>
      <Section heading={messages.externalIdentities}>
        {data.identities.items.length === 0 ? (
          <p>{messages.empty}</p>
        ) : (
          <ul className="admin-stack">
            {data.identities.items.map((identity) => (
              <li className="admin-card" key={identity.reference}>
                <p>
                  <strong>{identity.provider}</strong> ·{' '}
                  {identity.status === 'ACTIVE' ? messages.active : messages.disabled}
                </p>
                <p className="admin-meta">
                  {messages.createdAt}: {formatDate(identity.createdAt, locale)} ·{' '}
                  {messages.lastSeenAt}: {formatDate(identity.lastObservedAt, locale)}
                </p>
                <ConfirmDialog
                  description={messages.confirmAction}
                  messages={messages}
                  onConfirm={() =>
                    mutate(
                      `/api/v1/admin/identities/${identity.reference}/${identity.status === 'ACTIVE' ? 'deactivate' : 'reactivate'}`,
                      { expectedVersion: identity.version, reasonCode: reason },
                    )
                  }
                  title={messages.externalIdentities}
                  triggerLabel={
                    identity.status === 'ACTIVE'
                      ? messages.identityDeactivate
                      : messages.identityReactivate
                  }
                >
                  <ReasonSelect
                    catalog={data.catalog}
                    messages={messages}
                    onChange={setReason}
                    value={reason}
                  />
                </ConfirmDialog>
              </li>
            ))}
          </ul>
        )}
      </Section>
      <Section heading={messages.assignments}>
        <AssignmentCreate
          catalog={data.catalog}
          messages={messages}
          onCreate={(body) =>
            mutate(`/api/v1/admin/users/${data.user.reference}/assignments`, {
              ...body,
              expectedUserVersion: data.user.version,
            })
          }
        />
        {data.assignments.items.length === 0 ? (
          <p className="mt-4">{messages.empty}</p>
        ) : (
          <ul className="admin-stack mt-5">
            {data.assignments.items.map((assignment) => (
              <li className="admin-card" key={assignment.reference}>
                <p>
                  <strong>{assignment.roleCode}</strong> · {assignment.status}
                </p>
                <p className="admin-meta">
                  {messages.effectiveFrom}: {formatDate(assignment.effectiveFrom, locale)} ·{' '}
                  {messages.expiresAt}: {formatDate(assignment.expiresAt, locale)}
                </p>
                <ScopeList scopes={assignment.scopes} />
                <AssignmentActions
                  assignment={assignment}
                  catalog={data.catalog}
                  messages={messages}
                  onMutate={mutate}
                />
              </li>
            ))}
          </ul>
        )}
      </Section>
      <Section heading={messages.denies} summary={messages.denyExplanation}>
        <DenyCreate
          catalog={data.catalog}
          messages={messages}
          onCreate={(body) =>
            mutate(`/api/v1/admin/users/${data.user.reference}/denies`, {
              ...body,
              expectedUserVersion: data.user.version,
            })
          }
        />
        {data.denies.items.length === 0 ? (
          <p className="mt-4">{messages.empty}</p>
        ) : (
          <ul className="admin-stack mt-5">
            {data.denies.items.map((deny) => (
              <li className="admin-card" key={deny.reference}>
                <p>
                  <strong>{deny.permissionCode}</strong> ·{' '}
                  {deny.revokedAt === undefined ? messages.active : 'REVOKED'}
                </p>
                <ScopeList scopes={[deny.scope]} />
                {deny.revokedAt === undefined ? (
                  <ConfirmDialog
                    description={messages.denyExplanation}
                    messages={messages}
                    onConfirm={() =>
                      mutate(`/api/v1/admin/denies/${deny.reference}/revoke`, {
                        expectedVersion: deny.version,
                        reasonCode: reason,
                      })
                    }
                    title={messages.denyRevoke}
                    triggerLabel={messages.denyRevoke}
                  >
                    <ReasonSelect
                      catalog={data.catalog}
                      messages={messages}
                      onChange={setReason}
                      value={reason}
                    />
                  </ConfirmDialog>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </Section>
      <Section heading={messages.doctorEligibility} summary={messages.doctorEligibilityExplanation}>
        {governedEligible ? (
          <EligibilityCreate
            catalog={data.catalog}
            messages={messages}
            onCreate={(body) =>
              mutate(`/api/v1/admin/users/${data.user.reference}/doctor-data-eligibility`, {
                ...body,
                expectedUserVersion: data.user.version,
              })
            }
          />
        ) : (
          <p>{messages.accessDenied}</p>
        )}
        {data.eligibility.items.length === 0 ? (
          <p className="mt-4">{messages.empty}</p>
        ) : (
          <ul className="admin-stack mt-5">
            {data.eligibility.items.map((item) => (
              <li className="admin-card" key={item.reference}>
                <p>
                  <strong>{item.status}</strong> · {formatDate(item.effectiveFrom, locale)} —{' '}
                  {formatDate(item.expiresAt, locale)}
                </p>
                {item.status === 'ACTIVE' ? (
                  <ConfirmDialog
                    description={messages.doctorEligibilityExplanation}
                    messages={messages}
                    onConfirm={() =>
                      mutate(`/api/v1/admin/doctor-data-eligibility/${item.reference}/revoke`, {
                        expectedVersion: item.version,
                        reasonCode: reason,
                      })
                    }
                    title={messages.doctorEligibilityRevoke}
                    triggerLabel={messages.doctorEligibilityRevoke}
                  >
                    <ReasonSelect
                      catalog={data.catalog}
                      messages={messages}
                      onChange={setReason}
                      value={reason}
                    />
                  </ConfirmDialog>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </Section>
      <Section heading={messages.effectiveAccess} summary={messages.effectiveAccessExplanation}>
        <h3 className="font-bold">{messages.effectiveRoles}</h3>
        <CodeList values={data.effective.effectiveRoleCodes} />
        <h3 className="mt-4 font-bold">{messages.effectivePermissions}</h3>
        <CodeList values={data.effective.effectivePermissionCodes} />
        <h3 className="mt-4 font-bold">{messages.deniedPermissions}</h3>
        <CodeList values={data.effective.applicableDenies.map((deny) => deny.permissionCode)} />
        <p className="mt-4">
          <strong>{messages.doctorEligibility}:</strong> {String(data.effective.doctorDataEligible)}
        </p>
      </Section>
      <Section heading={messages.sessions}>
        {data.sessionsError === undefined ? null : (
          <ErrorPanel
            error={data.sessionsError}
            messages={messages}
            onRefresh={() => void load()}
          />
        )}
        {data.sessions === undefined ? null : (
          <>
            <div className="flex flex-wrap gap-3">
              <SessionBulkActions
                catalog={data.catalog}
                messages={messages}
                mutate={mutate}
                user={data.user}
              />
            </div>
            <ul className="admin-stack mt-5">
              {data.sessions.items.map((session) => (
                <li className="admin-card" key={session.reference}>
                  <p>
                    <strong>{session.status}</strong> · {session.authenticationStrength}
                  </p>
                  <p className="admin-meta">
                    {messages.lastSeenAt}: {formatDate(session.lastSeenAt, locale)}
                  </p>
                  {session.status === 'ACTIVE' ? (
                    <ConfirmDialog
                      description={messages.confirmAction}
                      messages={messages}
                      onConfirm={() =>
                        mutate(`/api/v1/admin/sessions/${session.reference}/revoke`, {
                          reasonCode: reason,
                        })
                      }
                      title={messages.sessions}
                      triggerLabel={messages.assignmentRevoke}
                    >
                      <ReasonSelect
                        catalog={data.catalog}
                        messages={messages}
                        onChange={setReason}
                        value={reason}
                      />
                    </ConfirmDialog>
                  ) : null}
                </li>
              ))}
            </ul>
          </>
        )}
      </Section>
    </>
  );
};

const ReasonSelect = ({
  catalog,
  messages,
  onChange,
  value,
}: {
  readonly catalog: Catalog;
  readonly messages: AdministrationMessages;
  readonly onChange: (value: string) => void;
  readonly value: string;
}): ReactElement => (
  <label className="admin-field mt-4">
    <span>{messages.reason}</span>
    <select
      onChange={(event) => {
        onChange(event.target.value);
      }}
      value={value}
    >
      {catalog.administrationReasonCodes.map((code) => (
        <option key={code} value={code}>
          {code}
        </option>
      ))}
    </select>
  </label>
);
const ScopeList = ({ scopes }: { readonly scopes: readonly Scope[] }): ReactElement => (
  <ul className="my-3 flex flex-wrap gap-2">
    {scopes.map((scope, index) => (
      <li className="admin-code" key={`${scope.type}-${scope.referenceId ?? String(index)}`}>
        {scope.type}
        {scope.referenceId === undefined ? '' : ` · ${shortReference(scope.referenceId)}`}
      </li>
    ))}
  </ul>
);
const CodeList = ({ values }: { readonly values: readonly string[] }): ReactElement =>
  values.length === 0 ? (
    <p>—</p>
  ) : (
    <ul className="mt-2 flex flex-wrap gap-2">
      {values.map((value) => (
        <li className="admin-code" key={value}>
          {value}
        </li>
      ))}
    </ul>
  );

const useSecurityForm = (
  catalog: Catalog,
): {
  readonly anchorReference: string;
  readonly anchorType: string;
  readonly effectiveFrom: string;
  readonly expiresAt: string;
  readonly permission: string;
  readonly reason: string;
  readonly role: string;
  readonly scopeReference: string;
  readonly scopeType: string;
  readonly setAnchorReference: (value: string) => void;
  readonly setAnchorType: (value: string) => void;
  readonly setEffectiveFrom: (value: string) => void;
  readonly setExpiresAt: (value: string) => void;
  readonly setPermission: (value: string) => void;
  readonly setReason: (value: string) => void;
  readonly setRole: (value: string) => void;
  readonly setScopeReference: (value: string) => void;
  readonly setScopeType: (value: string) => void;
} => {
  const [role, setRole] = useState(catalog.roles[0]?.code ?? '');
  const [permission, setPermission] = useState(catalog.permissions[0]?.code ?? '');
  const [reason, setReason] = useState(catalog.administrationReasonCodes[0] ?? 'ACCESS_APPROVED');
  const [scopeType, setScopeType] = useState(catalog.supportedScopeTypes[0] ?? 'GLOBAL');
  const [scopeReference, setScopeReference] = useState('');
  const [anchorType, setAnchorType] = useState('ORGANIZATION');
  const [anchorReference, setAnchorReference] = useState('');
  const [effectiveFrom, setEffectiveFrom] = useState(new Date().toISOString().slice(0, 16));
  const [expiresAt, setExpiresAt] = useState('');
  return {
    anchorReference,
    anchorType,
    effectiveFrom,
    expiresAt,
    permission,
    reason,
    role,
    scopeReference,
    scopeType,
    setAnchorReference,
    setAnchorType,
    setEffectiveFrom,
    setExpiresAt,
    setPermission,
    setReason,
    setRole,
    setScopeReference,
    setScopeType,
  };
};
const iso = (value: string): string => new Date(value).toISOString();
const buildScopes = (form: ReturnType<typeof useSecurityForm>): readonly Scope[] => {
  if (form.scopeType === 'GLOBAL') return [{ type: 'GLOBAL' }];
  const primary = { type: form.scopeType, referenceId: form.scopeReference };
  return form.scopeType === 'FLOOR' || form.scopeType === 'LOCATION'
    ? [{ type: form.anchorType, referenceId: form.anchorReference }, primary]
    : [primary];
};
const Fields = ({
  catalog,
  form,
  messages,
  permission,
  role,
}: {
  readonly catalog: Catalog;
  readonly form: ReturnType<typeof useSecurityForm>;
  readonly messages: AdministrationMessages;
  readonly permission?: boolean;
  readonly role?: boolean;
}): ReactElement => (
  <div className="admin-form-grid mt-4">
    {role ? (
      <label className="admin-field">
        <span>{messages.role}</span>
        <select
          onChange={(event) => {
            form.setRole(event.target.value);
          }}
          value={form.role}
        >
          {catalog.roles.map((item) => (
            <option key={item.code} value={item.code}>
              {item.code}
            </option>
          ))}
        </select>
      </label>
    ) : null}
    {permission ? (
      <label className="admin-field">
        <span>{messages.permission}</span>
        <select
          onChange={(event) => {
            form.setPermission(event.target.value);
          }}
          value={form.permission}
        >
          {catalog.permissions.map((item) => (
            <option key={item.code} value={item.code}>
              {item.code}
            </option>
          ))}
        </select>
      </label>
    ) : null}
    <label className="admin-field">
      <span>{messages.scopeType}</span>
      <select
        onChange={(event) => {
          form.setScopeType(event.target.value);
        }}
        value={form.scopeType}
      >
        {catalog.supportedScopeTypes.map((item) => (
          <option key={item} value={item}>
            {item}
          </option>
        ))}
      </select>
    </label>
    {form.scopeType === 'GLOBAL' ? null : (
      <label className="admin-field">
        <span>{messages.scopeReference}</span>
        <input
          onChange={(event) => {
            form.setScopeReference(event.target.value);
          }}
          required
          value={form.scopeReference}
        />
      </label>
    )}
    {form.scopeType === 'FLOOR' || form.scopeType === 'LOCATION' ? (
      <>
        <label className="admin-field">
          <span>{messages.scopeType}</span>
          <select
            onChange={(event) => {
              form.setAnchorType(event.target.value);
            }}
            value={form.anchorType}
          >
            <option value="ORGANIZATION">ORGANIZATION</option>
            <option value="DEPARTMENT">DEPARTMENT</option>
            <option value="UNIT">UNIT</option>
          </select>
        </label>
        <label className="admin-field">
          <span>{messages.scopeReference}</span>
          <input
            onChange={(event) => {
              form.setAnchorReference(event.target.value);
            }}
            required
            value={form.anchorReference}
          />
        </label>
      </>
    ) : null}
    <label className="admin-field">
      <span>{messages.effectiveFrom}</span>
      <input
        onChange={(event) => {
          form.setEffectiveFrom(event.target.value);
        }}
        required
        type="datetime-local"
        value={form.effectiveFrom}
      />
    </label>
    <label className="admin-field">
      <span>{messages.expiresAt}</span>
      <input
        onChange={(event) => {
          form.setExpiresAt(event.target.value);
        }}
        type="datetime-local"
        value={form.expiresAt}
      />
    </label>
    <ReasonSelect
      catalog={catalog}
      messages={messages}
      onChange={form.setReason}
      value={form.reason}
    />
  </div>
);
const validate = (form: ReturnType<typeof useSecurityForm>): void => {
  if (
    form.effectiveFrom.length === 0 ||
    (form.scopeType !== 'GLOBAL' && form.scopeReference.length === 0) ||
    ((form.scopeType === 'FLOOR' || form.scopeType === 'LOCATION') &&
      form.anchorReference.length === 0)
  )
    throw new AdministrationApiError('invalid');
  if (form.expiresAt.length > 0 && new Date(form.expiresAt) <= new Date(form.effectiveFrom))
    throw new AdministrationApiError('invalid');
};

const AssignmentCreate = ({
  catalog,
  messages,
  onCreate,
}: {
  readonly catalog: Catalog;
  readonly messages: AdministrationMessages;
  readonly onCreate: (body: Readonly<Record<string, unknown>>) => Promise<void>;
}): ReactElement => {
  const form = useSecurityForm(catalog);
  return (
    <ConfirmDialog
      description={messages.confirmAction}
      messages={messages}
      onConfirm={() => {
        validate(form);
        return onCreate({
          directPermissionCodes: [],
          effectiveFrom: iso(form.effectiveFrom),
          ...(form.expiresAt === '' ? {} : { expiresAt: iso(form.expiresAt) }),
          reasonCode: form.reason,
          roleCode: form.role,
          scopes: buildScopes(form),
        });
      }}
      title={messages.assignmentCreate}
      triggerLabel={messages.assignmentCreate}
    >
      <Fields catalog={catalog} form={form} messages={messages} role />
    </ConfirmDialog>
  );
};
const DenyCreate = ({
  catalog,
  messages,
  onCreate,
}: {
  readonly catalog: Catalog;
  readonly messages: AdministrationMessages;
  readonly onCreate: (body: Readonly<Record<string, unknown>>) => Promise<void>;
}): ReactElement => {
  const form = useSecurityForm(catalog);
  return (
    <ConfirmDialog
      description={messages.denyExplanation}
      messages={messages}
      onConfirm={() => {
        validate(form);
        const scopes = buildScopes(form);
        if (scopes.length !== 1) throw new AdministrationApiError('invalid');
        return onCreate({
          effectiveFrom: iso(form.effectiveFrom),
          ...(form.expiresAt === '' ? {} : { expiresAt: iso(form.expiresAt) }),
          permissionCode: form.permission,
          reasonCode: form.reason,
          scope: scopes[0],
        });
      }}
      title={messages.denyCreate}
      triggerLabel={messages.denyCreate}
    >
      <Fields catalog={catalog} form={form} messages={messages} permission />
    </ConfirmDialog>
  );
};
const EligibilityCreate = ({
  catalog,
  messages,
  onCreate,
}: {
  readonly catalog: Catalog;
  readonly messages: AdministrationMessages;
  readonly onCreate: (body: Readonly<Record<string, unknown>>) => Promise<void>;
}): ReactElement => {
  const form = useSecurityForm(catalog);
  return (
    <ConfirmDialog
      description={messages.doctorEligibilityExplanation}
      messages={messages}
      onConfirm={() => {
        if (form.expiresAt.length > 0 && new Date(form.expiresAt) <= new Date(form.effectiveFrom))
          throw new AdministrationApiError('invalid');
        return onCreate({
          effectiveFrom: iso(form.effectiveFrom),
          ...(form.expiresAt === '' ? {} : { expiresAt: iso(form.expiresAt) }),
          reasonCode: form.reason,
        });
      }}
      title={messages.doctorEligibilityGrant}
      triggerLabel={messages.doctorEligibilityGrant}
    >
      <div className="admin-form-grid mt-4">
        <label className="admin-field">
          <span>{messages.effectiveFrom}</span>
          <input
            onChange={(event) => {
              form.setEffectiveFrom(event.target.value);
            }}
            required
            type="datetime-local"
            value={form.effectiveFrom}
          />
        </label>
        <label className="admin-field">
          <span>{messages.expiresAt}</span>
          <input
            onChange={(event) => {
              form.setExpiresAt(event.target.value);
            }}
            type="datetime-local"
            value={form.expiresAt}
          />
        </label>
        <ReasonSelect
          catalog={catalog}
          messages={messages}
          onChange={form.setReason}
          value={form.reason}
        />
      </div>
    </ConfirmDialog>
  );
};

const AssignmentActions = ({
  assignment,
  catalog,
  messages,
  onMutate,
}: {
  readonly assignment: Assignment;
  readonly catalog: Catalog;
  readonly messages: AdministrationMessages;
  readonly onMutate: (
    path: string,
    body: Readonly<Record<string, unknown>>,
    method?: 'POST' | 'PATCH',
  ) => Promise<void>;
}): ReactElement | null => {
  const form = useSecurityForm(catalog);
  if (assignment.status === 'REVOKED') return null;
  return (
    <div className="flex flex-wrap gap-3">
      <ConfirmDialog
        description={messages.confirmAction}
        messages={messages}
        onConfirm={() =>
          onMutate(`/api/v1/admin/assignments/${assignment.reference}/revoke`, {
            expectedVersion: assignment.version,
            reasonCode: form.reason,
          })
        }
        title={messages.assignmentRevoke}
        triggerLabel={messages.assignmentRevoke}
      >
        <ReasonSelect
          catalog={catalog}
          messages={messages}
          onChange={form.setReason}
          value={form.reason}
        />
      </ConfirmDialog>
      <ConfirmDialog
        description={messages.confirmAction}
        messages={messages}
        onConfirm={() => {
          validate(form);
          return onMutate(
            `/api/v1/admin/assignments/${assignment.reference}/scopes`,
            {
              expectedVersion: assignment.version,
              reasonCode: form.reason,
              scopes: buildScopes(form),
            },
            'PATCH',
          );
        }}
        title={messages.assignmentScopes}
        triggerLabel={messages.assignmentScopes}
      >
        <Fields catalog={catalog} form={form} messages={messages} />
      </ConfirmDialog>
      <ConfirmDialog
        description={messages.confirmAction}
        messages={messages}
        onConfirm={() => {
          if (form.expiresAt.length > 0 && new Date(form.expiresAt) <= new Date(form.effectiveFrom))
            throw new AdministrationApiError('invalid');
          return onMutate(
            `/api/v1/admin/assignments/${assignment.reference}/effective-period`,
            {
              effectiveFrom: iso(form.effectiveFrom),
              expectedVersion: assignment.version,
              ...(form.expiresAt === '' ? {} : { expiresAt: iso(form.expiresAt) }),
              reasonCode: form.reason,
            },
            'PATCH',
          );
        }}
        title={messages.assignmentPeriod}
        triggerLabel={messages.assignmentPeriod}
      >
        <div className="admin-form-grid mt-4">
          <label className="admin-field">
            <span>{messages.effectiveFrom}</span>
            <input
              onChange={(event) => {
                form.setEffectiveFrom(event.target.value);
              }}
              type="datetime-local"
              value={form.effectiveFrom}
            />
          </label>
          <label className="admin-field">
            <span>{messages.expiresAt}</span>
            <input
              onChange={(event) => {
                form.setExpiresAt(event.target.value);
              }}
              type="datetime-local"
              value={form.expiresAt}
            />
          </label>
          <ReasonSelect
            catalog={catalog}
            messages={messages}
            onChange={form.setReason}
            value={form.reason}
          />
        </div>
      </ConfirmDialog>
    </div>
  );
};
const SessionBulkActions = ({
  catalog,
  messages,
  mutate,
  user,
}: {
  readonly catalog: Catalog;
  readonly messages: AdministrationMessages;
  readonly mutate: (path: string, body: Readonly<Record<string, unknown>>) => Promise<void>;
  readonly user: User;
}): ReactElement => {
  const [reason, setReason] = useState(catalog.administrationReasonCodes[0] ?? 'SESSION_SECURITY');
  return (
    <>
      <ConfirmDialog
        description={messages.confirmAction}
        messages={messages}
        onConfirm={() =>
          mutate(`/api/v1/admin/users/${user.reference}/sessions/revoke-all`, {
            reasonCode: reason,
          })
        }
        title={messages.revokeAll}
        triggerLabel={messages.revokeAll}
      >
        <ReasonSelect catalog={catalog} messages={messages} onChange={setReason} value={reason} />
      </ConfirmDialog>
      <ConfirmDialog
        description={messages.confirmAction}
        messages={messages}
        onConfirm={() =>
          mutate(`/api/v1/admin/users/${user.reference}/force-reauthentication`, {
            reasonCode: reason,
          })
        }
        title={messages.forceReauthentication}
        triggerLabel={messages.forceReauthentication}
      >
        <ReasonSelect catalog={catalog} messages={messages} onChange={setReason} value={reason} />
      </ConfirmDialog>
    </>
  );
};
