'use client';
import type { Locale, PublicSurveyManifest, ResponseAnswerValue } from '@medar/types';
import type { ReactElement } from 'react';
import { useMemo, useRef, useState } from 'react';

const copy: Readonly<
  Record<Locale, Record<'error' | 'notice' | 'retry' | 'submit' | 'submitting' | 'success', string>>
> = {
  en: {
    error:
      'Your response was not accepted. Check your answers or scan the current QR code and try again.',
    notice: 'Your answers are submitted anonymously. Do not include contact details in comments.',
    retry: 'Try again',
    submit: 'Submit answers',
    submitting: 'Submitting…',
    success: 'Thank you. Your response was received.',
  },
  tr: {
    error:
      'Yanıtınız kabul edilmedi. Yanıtları kontrol edin veya güncel QR kodunu tarayıp yeniden deneyin.',
    notice: 'Yanıtlarınız anonim olarak gönderilir. Yorumlara iletişim bilgisi eklemeyin.',
    retry: 'Yeniden dene',
    submit: 'Yanıtları gönder',
    submitting: 'Gönderiliyor…',
    success: 'Teşekkürler. Yanıtınız alındı.',
  },
  ar: {
    error: 'لم يتم قبول إجابتك. تحقق من الإجابات أو امسح رمز QR الحالي ثم أعد المحاولة.',
    notice: 'تُرسل إجاباتك دون الكشف عن هويتك. لا تضف بيانات اتصال في التعليقات.',
    retry: 'إعادة المحاولة',
    submit: 'إرسال الإجابات',
    submitting: 'جارٍ الإرسال…',
    success: 'شكرًا لك. تم استلام إجابتك.',
  },
};

export const PublicSurvey = ({
  apiBaseUrl = 'http://localhost:3001',
  manifest,
  preview = false,
}: {
  readonly apiBaseUrl?: string;
  readonly manifest: PublicSurveyManifest;
  readonly preview?: boolean;
}): ReactElement => {
  const [ratings, setRatings] = useState<Readonly<Record<string, number>>>({});
  const [choices, setChoices] = useState<Readonly<Record<string, string>>>({});
  const [comments, setComments] = useState<Readonly<Record<string, string>>>({});
  const [submission, setSubmission] = useState<'editing' | 'submitting' | 'error' | 'success'>(
    'editing',
  );
  const idempotencyKey = useRef<string | undefined>(undefined);
  const policy = manifest.conditionalCommentPolicy;
  const showConditional = useMemo(
    () => policy !== undefined && Object.values(ratings).some((value) => value <= policy.threshold),
    [policy, ratings],
  );
  const complete = useMemo(
    () =>
      manifest.questions.every((question) => {
        if (question.code === policy?.targetQuestionCode && !showConditional) return true;
        if (!question.required && question.code !== policy?.targetQuestionCode) return true;
        if (question.type === 'RATING') return ratings[question.code] !== undefined;
        if (question.type === 'SINGLE_CHOICE') return choices[question.code] !== undefined;
        const value = (comments[question.code] ?? '').trim().replace(/\s+/gu, ' ');
        if (!showConditional || question.code !== policy?.targetQuestionCode)
          return value.length > 0;
        return (
          value.length >= policy.minimumCharacters &&
          (value.match(/[\p{L}\p{N}]+/gu)?.length ?? 0) >= policy.minimumWords
        );
      }),
    [choices, comments, manifest.questions, policy, ratings, showConditional],
  );

  return (
    <main className="public-shell" dir={manifest.direction} lang={manifest.locale}>
      <header className="public-header">
        <div className="public-brand">
          <span aria-hidden="true">M</span>
          <strong>Medar</strong>
        </div>
        <nav aria-label="Language">
          {(['tr', 'ar', 'en'] as const).map((locale) => (
            <a
              aria-current={manifest.locale === locale ? 'page' : undefined}
              href={`?locale=${locale}`}
              hrefLang={locale}
              key={locale}
            >
              {locale.toUpperCase()}
            </a>
          ))}
        </nav>
      </header>
      <section className="public-intro" aria-labelledby="survey-title">
        <p className="experience-kicker">{copy[manifest.locale].notice}</p>
        <h1 id="survey-title">{manifest.title}</h1>
        {manifest.description === undefined ? null : <p>{manifest.description}</p>}
        {manifest.introductoryText === undefined ? null : <p>{manifest.introductoryText}</p>}
      </section>
      <form
        className="public-form"
        onSubmit={(event) => {
          event.preventDefault();
          void (async (): Promise<void> => {
            if (preview) return;
            if (!complete || submission === 'submitting' || submission === 'success') return;
            setSubmission('submitting');
            idempotencyKey.current ??= crypto.randomUUID();
            const answers: ResponseAnswerValue[] = [];
            for (const question of manifest.questions) {
              if (question.code === policy?.targetQuestionCode && !showConditional) continue;
              const ratingValue = ratings[question.code];
              const optionCode = choices[question.code];
              const textValue = comments[question.code]?.trim();
              if (question.type === 'RATING' && ratingValue !== undefined)
                answers.push({ questionCode: question.code, ratingValue, type: 'RATING' });
              if (question.type === 'SINGLE_CHOICE' && optionCode !== undefined)
                answers.push({ optionCode, questionCode: question.code, type: 'SINGLE_CHOICE' });
              if (question.type === 'FREE_TEXT' && textValue !== undefined && textValue.length > 0)
                answers.push({ questionCode: question.code, textValue, type: 'FREE_TEXT' });
            }
            try {
              const response = await fetch(
                `${apiBaseUrl}/api/v1/public/survey-sources/${encodeURIComponent(manifest.publicSourceReference)}/responses`,
                {
                  body: JSON.stringify({
                    answers,
                    locale: manifest.locale,
                    surveyVersionReference: manifest.surveyVersionReference,
                  }),
                  credentials: 'omit',
                  headers: {
                    'content-type': 'application/json',
                    'idempotency-key': idempotencyKey.current,
                  },
                  method: 'POST',
                },
              );
              if (!response.ok) {
                setSubmission('error');
                return;
              }
              setRatings({});
              setChoices({});
              setComments({});
              setSubmission('success');
            } catch {
              setSubmission('error');
            }
          })();
        }}
      >
        {manifest.questions.map((question) => {
          if (question.code === policy?.targetQuestionCode && !showConditional) return null;
          return (
            <fieldset className="public-question" key={question.code}>
              <legend>
                <span>{question.text}</span>
                {question.required ||
                (showConditional && question.code === policy?.targetQuestionCode) ? (
                  <span aria-label="required"> *</span>
                ) : null}
              </legend>
              {question.helpText === undefined ? null : (
                <p className="question-help">{question.helpText}</p>
              )}
              {question.type === 'RATING' ? (
                <div className="rating-grid">
                  {[...question.ratingLabels]
                    .sort((left, right) => left.value - right.value)
                    .map((rating) => (
                      <label key={rating.value}>
                        <input
                          checked={ratings[question.code] === rating.value}
                          name={question.code}
                          onChange={() => {
                            setRatings({ ...ratings, [question.code]: rating.value });
                          }}
                          type="radio"
                          value={rating.value}
                        />
                        <span className="rating-number">{rating.value}</span>
                        <span>{rating.label}</span>
                      </label>
                    ))}
                </div>
              ) : null}
              {question.type === 'SINGLE_CHOICE' ? (
                <div className="choice-list">
                  {question.options.map((option) => (
                    <label key={option.code}>
                      <input
                        checked={choices[question.code] === option.code}
                        name={question.code}
                        onChange={() => {
                          setChoices({ ...choices, [question.code]: option.code });
                        }}
                        type="radio"
                        value={option.code}
                      />
                      <span>{option.label}</span>
                    </label>
                  ))}
                </div>
              ) : null}
              {question.type === 'FREE_TEXT' ? (
                <textarea
                  aria-describedby={
                    policy?.targetQuestionCode === question.code
                      ? `${question.code}-policy`
                      : undefined
                  }
                  maxLength={
                    policy?.targetQuestionCode === question.code ? policy.maximumCharacters : 1000
                  }
                  onChange={(event) => {
                    setComments({ ...comments, [question.code]: event.target.value });
                  }}
                  value={comments[question.code] ?? ''}
                />
              ) : null}
              {policy?.targetQuestionCode === question.code ? (
                <p className="question-help" id={`${question.code}-policy`}>
                  {manifest.lowRatingValidationMessage}
                </p>
              ) : null}
            </fieldset>
          );
        })}
        <div aria-live="polite" className="demo-submit">
          {preview ? (
            <p>
              {manifest.locale === 'en'
                ? 'Preview — responses are not submitted.'
                : manifest.locale === 'tr'
                  ? 'Önizleme — yanıtlar gönderilmez.'
                  : 'معاينة — لن يتم إرسال الردود.'}
            </p>
          ) : null}
          <button
            disabled={
              preview || !complete || submission === 'submitting' || submission === 'success'
            }
            type="submit"
          >
            {submission === 'submitting'
              ? copy[manifest.locale].submitting
              : submission === 'error'
                ? copy[manifest.locale].retry
                : copy[manifest.locale].submit}
          </button>
          {submission === 'error' ? <p role="alert">{copy[manifest.locale].error}</p> : null}
          {submission === 'success' ? <p>{copy[manifest.locale].success}</p> : null}
        </div>
      </form>
      <footer>
        <p>{manifest.thankYouMessage}</p>
      </footer>
    </main>
  );
};
