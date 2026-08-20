'use client';
import type { SurveyCategory } from '@medar/types';
import { Button, Surface } from '@medar/ui';
import type { ReactElement, SyntheticEvent } from 'react';
import { useState } from 'react';

import { SurveyApiError } from '../../survey-api';
import { useSurveyContext } from '../../survey-shell';
const categories = ['DOCTORS', 'NURSING', 'DEPARTMENT', 'SERVICE'] as const;
export default function Page(): ReactElement {
  const { api, locale, messages } = useSurveyContext();
  const [machineCode, setMachineCode] = useState('');
  const [category, setCategory] = useState<SurveyCategory>('SERVICE');
  const [error, setError] = useState<'duplicate' | 'generic' | undefined>();
  const [busy, setBusy] = useState(false);
  const submit = async (event: SyntheticEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    setBusy(true);
    setError(undefined);
    try {
      const created = await api.createSurvey(machineCode, category);
      window.location.assign(`/${locale}/staff/surveys/${created.reference}`);
    } catch (caught: unknown) {
      setError(
        caught instanceof SurveyApiError && caught.kind === 'duplicate' ? 'duplicate' : 'generic',
      );
      setBusy(false);
    }
  };
  return (
    <>
      <div className="page-heading">
        <div>
          <p className="experience-kicker">{messages.surveys}</p>
          <h1>{messages.createSurvey}</h1>
        </div>
      </div>
      <Surface>
        <form className="editor-form" onSubmit={(event) => void submit(event)}>
          <label>
            {messages.machineCode}
            <input
              autoComplete="off"
              pattern="[a-z][a-z0-9_]{2,79}"
              required
              value={machineCode}
              onChange={(event) => {
                setMachineCode(event.target.value);
              }}
            />
          </label>
          <label>
            {messages.category}
            <select
              value={category}
              onChange={(event) => {
                setCategory(event.target.value as SurveyCategory);
              }}
            >
              {categories.map((item) => (
                <option key={item}>{item}</option>
              ))}
            </select>
          </label>
          <Button disabled={busy} type="submit">
            {messages.create}
          </Button>
          {error === undefined ? null : (
            <p role="alert">
              {error === 'duplicate' ? messages.machineCodeConflict : messages.error}
            </p>
          )}
        </form>
      </Surface>
    </>
  );
}
