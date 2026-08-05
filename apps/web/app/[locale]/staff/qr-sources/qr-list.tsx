'use client';
import type { QrSourceStatus, QrSourceSummaryContract } from '@medar/types';
import { Button, LoadingIndicator, Surface } from '@medar/ui';
import type { ReactElement, SyntheticEvent } from 'react';
import { useCallback, useEffect, useState } from 'react';

import { useSurveyContext } from '../survey-shell';
export const QrList = (): ReactElement => {
  const { api, locale, messages } = useSurveyContext();
  const [items, setItems] = useState<readonly QrSourceSummaryContract[]>([]);
  const [status, setStatus] = useState<QrSourceStatus | ''>('');
  const [machineCode, setMachineCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const load = useCallback((): void => {
    setLoading(true);
    void api.qrSources(`?limit=25${status === '' ? '' : `&status=${status}`}`).then((page) => {
      setItems(page.items);
      setLoading(false);
    });
  }, [api, status]);
  useEffect(() => {
    queueMicrotask(load);
  }, [load]);
  const create = async (event: SyntheticEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    setBusy(true);
    try {
      await api.createQr(machineCode);
      setMachineCode('');
      load();
    } finally {
      setBusy(false);
    }
  };
  return (
    <>
      <div className="page-heading">
        <div>
          <p className="experience-kicker">Medar / QR</p>
          <h1>{messages.qrSources}</h1>
          <p>
            {locale === 'en'
              ? 'Manage governed public distribution links and immutable binding history.'
              : messages.lifecycle}
          </p>
        </div>
      </div>
      <Surface className="filter-surface">
        <form className="filter-grid" onSubmit={(event) => void create(event)}>
          <label>
            {messages.machineCode}
            <input
              pattern="[a-z][a-z0-9_]{2,79}"
              required
              value={machineCode}
              onChange={(event) => {
                setMachineCode(event.target.value);
              }}
            />
          </label>
          <Button disabled={busy} type="submit">
            {messages.createQr}
          </Button>
          <label>
            {messages.status}
            <select
              value={status}
              onChange={(event) => {
                setStatus(event.target.value as QrSourceStatus | '');
              }}
            >
              <option value="">—</option>
              {(['INACTIVE', 'ACTIVE', 'SUSPENDED', 'RETIRED'] as const).map((item) => (
                <option key={item}>{item}</option>
              ))}
            </select>
          </label>
        </form>
      </Surface>
      {loading ? (
        <div className="mt-5">
          <LoadingIndicator label={messages.loading} />
        </div>
      ) : items.length === 0 ? (
        <Surface className="mt-5">
          <p>{messages.emptyQr}</p>
        </Surface>
      ) : (
        <ul className="entity-grid mt-5">
          {items.map((item) => (
            <li key={item.reference}>
              <a className="entity-card" href={`/${locale}/staff/qr-sources/${item.reference}`}>
                <span className={`status-pill status-${item.status.toLowerCase()}`}>
                  {item.status}
                </span>
                <h2>{item.machineCode}</h2>
                <p className="public-reference" dir="ltr">
                  {item.publicReference.slice(0, 18)}…
                </p>
                <p>
                  {messages.version}: {item.version}
                </p>
              </a>
            </li>
          ))}
        </ul>
      )}
    </>
  );
};
