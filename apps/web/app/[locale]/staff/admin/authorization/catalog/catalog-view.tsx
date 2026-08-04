'use client';

import type { AdministrationMessages } from '@medar/localization';
import { LoadingIndicator, Surface } from '@medar/ui';
import type { ReactElement } from 'react';
import { useCallback, useEffect, useMemo, useState } from 'react';

import { ErrorPanel } from '../../admin-ui';
import { AdministrationApi, type Catalog } from '../../administration-api';

export const CatalogView = ({
  apiBaseUrl,
  messages,
}: {
  readonly apiBaseUrl: string;
  readonly messages: AdministrationMessages;
}): ReactElement => {
  const api = useMemo(() => new AdministrationApi(apiBaseUrl), [apiBaseUrl]);
  const [catalog, setCatalog] = useState<Catalog>();
  const [error, setError] = useState<unknown>();
  const load = useCallback(async (): Promise<void> => {
    setError(undefined);
    try {
      setCatalog(await api.catalog());
    } catch (caught: unknown) {
      setError(caught);
    }
  }, [api]);
  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    return () => {
      window.clearTimeout(timer);
    };
  }, [load]);
  if (catalog === undefined && error === undefined)
    return <LoadingIndicator label={messages.loading} />;
  if (catalog === undefined)
    return <ErrorPanel error={error} messages={messages} onRefresh={() => void load()} />;
  return (
    <Surface aria-labelledby="catalog-heading">
      <h1 className="text-3xl font-bold" id="catalog-heading">
        {messages.catalog}
      </h1>
      <p className="admin-status mt-4">{messages.catalogReadOnly}</p>
      <section className="mt-6" aria-labelledby="roles-heading">
        <h2 className="text-xl font-bold" id="roles-heading">
          {messages.roles}
        </h2>
        <div className="admin-catalog-grid mt-3">
          {catalog.roles.map((role) => (
            <article className="admin-card" key={role.code}>
              <h3 className="font-bold">
                <code>{role.code}</code>
              </h3>
              <p className="mt-2 text-sm">{role.description}</p>
              <ul className="mt-3 flex flex-wrap gap-2">
                {role.permissionCodes.map((code) => (
                  <li className="admin-code" key={code}>
                    {code}
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      </section>
      <section className="mt-7" aria-labelledby="permissions-heading">
        <h2 className="text-xl font-bold" id="permissions-heading">
          {messages.permissions}
        </h2>
        <div className="admin-catalog-grid mt-3">
          {catalog.permissions.map((permission) => (
            <article className="admin-card" key={permission.code}>
              <h3 className="font-bold">
                <code>{permission.code}</code>
              </h3>
              <p className="mt-1 text-sm">{permission.dataClass}</p>
              <p className="mt-2 text-sm">{permission.description}</p>
            </article>
          ))}
        </div>
      </section>
      <section className="mt-7" aria-labelledby="scope-heading">
        <h2 className="text-xl font-bold" id="scope-heading">
          {messages.scopeType}
        </h2>
        <ul className="mt-3 flex flex-wrap gap-2">
          {catalog.supportedScopeTypes.map((code) => (
            <li className="admin-code" key={code}>
              {code}
            </li>
          ))}
        </ul>
      </section>
      <section className="mt-7" aria-labelledby="reason-heading">
        <h2 className="text-xl font-bold" id="reason-heading">
          {messages.reason}
        </h2>
        <ul className="mt-3 flex flex-wrap gap-2">
          {catalog.administrationReasonCodes.map((code) => (
            <li className="admin-code" key={code}>
              {code}
            </li>
          ))}
        </ul>
      </section>
      <p className="mt-7">
        <strong>{messages.stepUpRequired}</strong>
      </p>
    </Surface>
  );
};
