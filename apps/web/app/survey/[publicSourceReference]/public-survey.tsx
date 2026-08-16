'use client';
import type {
  Locale,
  PublicSubmissionAvailability,
  PublicSurveyManifest,
  ResponseAcknowledgement,
  ResponseAnswerValue,
} from '@medar/types';
import Image from 'next/image';
import type { ReactElement } from 'react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

const copy: Readonly<
  Record<
    Locale,
    Record<
      | 'checking'
      | 'cooldown'
      | 'error'
      | 'notice'
      | 'retry'
      | 'submit'
      | 'submitting'
      | 'success'
      | 'unavailable',
      string
    >
  >
> = {
  en: {
    checking: 'Checking whether this survey is ready…',
    cooldown:
      'Thank you. You recently submitted an evaluation from this QR source. You can submit another evaluation in approximately {minutes} minutes.',
    error:
      'Your response was not accepted. Check your answers or scan the current QR code and try again.',
    notice: 'Your answers are submitted anonymously. Do not include contact details in comments.',
    retry: 'Try again',
    submit: 'Submit answers',
    submitting: 'Submitting…',
    success: 'Thank you. Your response was received.',
    unavailable: 'The survey could not be loaded safely. Scan the current QR code and try again.',
  },
  tr: {
    checking: 'Anketin hazır olup olmadığı kontrol ediliyor…',
    cooldown:
      'Teşekkür ederiz. Bu QR kaynağı için kısa süre önce bir değerlendirme gönderdiniz. Yaklaşık {minutes} dakika sonra yeniden değerlendirme gönderebilirsiniz.',
    error:
      'Yanıtınız kabul edilmedi. Yanıtları kontrol edin veya güncel QR kodunu tarayıp yeniden deneyin.',
    notice: 'Yanıtlarınız anonim olarak gönderilir. Yorumlara iletişim bilgisi eklemeyin.',
    retry: 'Yeniden dene',
    submit: 'Yanıtları gönder',
    submitting: 'Gönderiliyor…',
    success: 'Teşekkürler. Yanıtınız alındı.',
    unavailable: 'Anket güvenli şekilde yüklenemedi. Güncel QR kodunu tarayıp yeniden deneyin.',
  },
  ar: {
    checking: 'جارٍ التحقق من جاهزية الاستبيان…',
    cooldown:
      'شكرًا لك. لقد أرسلت تقييمًا مؤخرًا من هذا الرمز. يمكنك إرسال تقييم جديد بعد حوالي {minutes} دقيقة.',
    error: 'لم يتم قبول إجابتك. تحقق من الإجابات أو امسح رمز QR الحالي ثم أعد المحاولة.',
    notice: 'تُرسل إجاباتك دون الكشف عن هويتك. لا تضف بيانات اتصال في التعليقات.',
    retry: 'إعادة المحاولة',
    submit: 'إرسال الإجابات',
    submitting: 'جارٍ الإرسال…',
    success: 'شكرًا لك. تم استلام إجابتك.',
    unavailable: 'تعذر تحميل الاستبيان بأمان. امسح رمز QR الحالي ثم أعد المحاولة.',
  },
};

const parseAvailability = (value: unknown): PublicSubmissionAvailability | undefined => {
  if (typeof value !== 'object' || value === null || !('status' in value)) return undefined;
  if (value.status === 'AVAILABLE') return { status: 'AVAILABLE' };
  if (
    value.status === 'COOLDOWN' &&
    'cooldownExpiresAt' in value &&
    typeof value.cooldownExpiresAt === 'string' &&
    'retryAfterSeconds' in value &&
    typeof value.retryAfterSeconds === 'number'
  ) {
    return {
      cooldownExpiresAt: new Date(value.cooldownExpiresAt),
      retryAfterSeconds: value.retryAfterSeconds,
      status: 'COOLDOWN',
    };
  }
  return undefined;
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
  const [submission, setSubmission] = useState<
    'checking' | 'cooldown' | 'editing' | 'submitting' | 'error' | 'success' | 'unavailable'
  >(preview ? 'editing' : 'checking');
  const [cooldownExpiresAt, setCooldownExpiresAt] = useState<Date | undefined>();
  const [clock, setClock] = useState(() => Date.now());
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

  const loadAvailability = useCallback(async (): Promise<void> => {
    try {
      const response = await fetch(
        `${apiBaseUrl}/api/v1/public/survey-sources/${encodeURIComponent(manifest.publicSourceReference)}?locale=${manifest.locale}`,
        { credentials: 'include', headers: { accept: 'application/json' } },
      );
      if (!response.ok) {
        setSubmission('unavailable');
        return;
      }
      const payload = (await response.json()) as {
        readonly data?: { readonly submissionAvailability?: unknown };
      };
      const availability = parseAvailability(payload.data?.submissionAvailability);
      if (availability === undefined) {
        setSubmission('unavailable');
      } else if (availability.status === 'COOLDOWN') {
        setCooldownExpiresAt(availability.cooldownExpiresAt);
        setClock(Date.now());
        setSubmission('cooldown');
      } else {
        setCooldownExpiresAt(undefined);
        setSubmission('editing');
      }
    } catch {
      setSubmission('unavailable');
    }
  }, [apiBaseUrl, manifest.locale, manifest.publicSourceReference]);

  useEffect(() => {
    if (preview) return;
    const timer = window.setTimeout(() => {
      void loadAvailability();
    }, 0);
    return () => {
      window.clearTimeout(timer);
    };
  }, [loadAvailability, preview]);

  useEffect(() => {
    if (submission !== 'cooldown' || cooldownExpiresAt === undefined) return;
    const timer = window.setInterval(() => {
      const current = Date.now();
      setClock(current);
      if (current >= cooldownExpiresAt.getTime()) {
        setSubmission('checking');
        void loadAvailability();
      }
    }, 1000);
    return () => {
      window.clearInterval(timer);
    };
  }, [cooldownExpiresAt, loadAvailability, submission]);

  if (
    submission === 'checking' ||
    submission === 'cooldown' ||
    submission === 'success' ||
    submission === 'unavailable'
  ) {
    const minutes =
      cooldownExpiresAt === undefined
        ? 1
        : Math.max(1, Math.ceil((cooldownExpiresAt.getTime() - clock) / 60_000));
    const message =
      submission === 'checking'
        ? copy[manifest.locale].checking
        : submission === 'cooldown'
          ? copy[manifest.locale].cooldown.replace('{minutes}', String(minutes))
          : submission === 'success'
            ? copy[manifest.locale].success
            : copy[manifest.locale].unavailable;
    return (
      <main className="unavailable-page" dir={manifest.direction} lang={manifest.locale}>
        <header className="unavailable-brand">
          <Image
            alt="Özel Medar Hastanesi"
            className="public-survey-logo"
            height={61}
            priority
            src="/brand/medar-logo.png"
            width={220}
          />
        </header>
        <section className="unavailable-card" aria-live="polite">
          <span aria-hidden="true" className="unavailable-icon">
            ✓
          </span>
          <h1>{manifest.title}</h1>
          <p>{message}</p>
        </section>
      </main>
    );
  }

  return (
    <main className="public-shell" dir={manifest.direction} lang={manifest.locale}>
      <header className="public-header">
        <div className="public-header-content">
          <div className="public-brand">
            <Image
              alt="Özel Medar Hastanesi"
              className="public-survey-logo"
              height={61}
              priority
              src="/brand/medar-logo.png"
              width={220}
            />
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
        </div>
      </header>
      <div className="public-hero">
        <section className="public-intro" aria-labelledby="survey-title">
          <div className="public-trust-notice">
            <svg aria-hidden="true" viewBox="0 0 24 24">
              <path d="M12 3 5.5 5.8v4.5c0 4.6 2.8 8.8 6.5 10.3 3.7-1.5 6.5-5.7 6.5-10.3V5.8L12 3Zm0 3.1 3.5 1.5v2.7c0 3-1.6 5.9-3.5 7.2-1.9-1.3-3.5-4.2-3.5-7.2V7.6L12 6.1Zm-1 3v2h-2v2h2v2h2v-2h2v-2h-2v-2h-2Z" />
            </svg>
            <p>{copy[manifest.locale].notice}</p>
          </div>
          <div className="public-intro-copy">
            <h1 id="survey-title">{manifest.title}</h1>
            {manifest.description === undefined ? null : <p>{manifest.description}</p>}
            {manifest.introductoryText === undefined ? null : <p>{manifest.introductoryText}</p>}
          </div>
        </section>
      </div>
      <form
        className="public-form"
        onSubmit={(event) => {
          event.preventDefault();
          void (async (): Promise<void> => {
            if (preview) return;
            if (!complete || submission === 'submitting') return;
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
                  credentials: 'include',
                  headers: {
                    'content-type': 'application/json',
                    'idempotency-key': idempotencyKey.current,
                  },
                  method: 'POST',
                },
              );
              if (response.status === 429) {
                const retryAfter = Number(response.headers.get('retry-after'));
                if (Number.isFinite(retryAfter) && retryAfter > 0) {
                  setCooldownExpiresAt(new Date(Date.now() + retryAfter * 1000));
                  setClock(Date.now());
                  setSubmission('cooldown');
                } else {
                  setSubmission('checking');
                  void loadAvailability();
                }
                return;
              }
              if (!response.ok) {
                setSubmission('error');
                return;
              }
              const payload = (await response.json()) as {
                readonly data?: ResponseAcknowledgement;
              };
              if (payload.data?.cooldownExpiresAt !== undefined) {
                setCooldownExpiresAt(new Date(payload.data.cooldownExpiresAt));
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
        {manifest.questions.map((question, questionIndex) => {
          if (question.code === policy?.targetQuestionCode && !showConditional) return null;
          return (
            <fieldset
              className={`public-question${question.code === policy?.targetQuestionCode ? ' public-question-conditional' : ''}`}
              key={question.code}
            >
              <legend>
                <span className="question-number" aria-hidden="true">
                  {String(questionIndex + 1).padStart(2, '0')}
                </span>
                <span className="question-title">
                  {question.text}
                  {question.required ||
                  (showConditional && question.code === policy?.targetQuestionCode) ? (
                    <span className="required-marker" aria-label="required">
                      {' '}
                      *
                    </span>
                  ) : null}
                </span>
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
                        <span className="rating-label">{rating.label}</span>
                        <span aria-hidden="true" className="rating-selected-mark">
                          ✓
                        </span>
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
                      <span aria-hidden="true" className="choice-control" />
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
        <div aria-live="polite" className={`demo-submit demo-submit-${submission}`}>
          {preview ? (
            <p>
              {manifest.locale === 'en'
                ? 'Preview — responses are not submitted.'
                : manifest.locale === 'tr'
                  ? 'Önizleme — yanıtlar gönderilmez.'
                  : 'معاينة — لن يتم إرسال الردود.'}
            </p>
          ) : null}
          <button disabled={preview || !complete || submission === 'submitting'} type="submit">
            {submission === 'submitting'
              ? copy[manifest.locale].submitting
              : submission === 'error'
                ? copy[manifest.locale].retry
                : copy[manifest.locale].submit}
          </button>
          {submission === 'error' ? (
            <p className="submission-message submission-message-error" role="alert">
              {copy[manifest.locale].error}
            </p>
          ) : null}
        </div>
      </form>
      <footer>
        <p>{manifest.thankYouMessage}</p>
      </footer>
    </main>
  );
};
