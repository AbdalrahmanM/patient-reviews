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
  const roomExperience =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('roomExperience') === '1';
  const returnTo =
    typeof window === 'undefined'
      ? undefined
      : new URLSearchParams(window.location.search).get('returnTo');
  const submit = async (event: SyntheticEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    setBusy(true);
    setError(undefined);
    try {
      const created = await api.createSurvey(
        machineCode,
        category,
        roomExperience ? 'ROOM_EXPERIENCE' : 'GENERAL',
      );
      const editor = new URL(
        `/${locale}/staff/surveys/${created.reference}`,
        window.location.origin,
      );
      if (roomExperience) editor.searchParams.set('roomExperience', '1');
      if (returnTo?.startsWith(`/${locale}/staff/qr-sources/organization`) === true)
        editor.searchParams.set('returnTo', returnTo);
      window.location.assign(`${editor.pathname}${editor.search}`);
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
          {roomExperience ? (
            <p>
              {locale === 'tr'
                ? 'Oda değerlendirme anketini oluşturduktan sonra mevcut editörde TR / AR / EN sorularını hazırlayın, doğrulayın ve yayımlayın.'
                : locale === 'ar'
                  ? 'بعد إنشاء استبيان تقييم الغرف، أضف أسئلة TR / AR / EN في المحرر الحالي ثم تحقق منها وانشرها.'
                  : 'After creation, use the existing editor to author, validate, and publish TR / AR / EN Room questions.'}
            </p>
          ) : null}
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
              placeholder={roomExperience ? 'room_survey_code' : undefined}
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
