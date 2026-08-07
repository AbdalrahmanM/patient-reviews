'use client';
import type { Locale, PublicSurveyManifest } from '@medar/types';
import type { ReactElement } from 'react';
import { useMemo, useState } from 'react';

const demoCopy: Readonly<
  Record<Locale, { readonly notice: string; readonly unavailable: string }>
> = {
  en: {
    notice: 'Interactive preview: answers are not saved or sent.',
    unavailable: 'Response submission is not available in this demonstration.',
  },
  tr: {
    notice: 'Etkileşimli önizleme: yanıtlar kaydedilmez veya gönderilmez.',
    unavailable: 'Bu gösterimde yanıt gönderimi kullanılamaz.',
  },
  ar: {
    notice: 'معاينة تفاعلية: لا يتم حفظ الإجابات أو إرسالها.',
    unavailable: 'إرسال الإجابات غير متاح في هذا العرض.',
  },
};

export const PublicSurvey = ({
  manifest,
}: {
  readonly manifest: PublicSurveyManifest;
}): ReactElement => {
  const [ratings, setRatings] = useState<Readonly<Record<string, number>>>({});
  const [choices, setChoices] = useState<Readonly<Record<string, string>>>({});
  const [comments, setComments] = useState<Readonly<Record<string, string>>>({});
  const policy = manifest.conditionalCommentPolicy;
  const showConditional = useMemo(
    () => policy !== undefined && Object.values(ratings).some((value) => value <= policy.threshold),
    [policy, ratings],
  );
  return (
    <main className="public-shell" dir={manifest.direction} lang={manifest.locale}>
      <header className="public-header">
        <div className="public-brand">
          <span aria-hidden="true">M</span>
          <strong>Medar</strong>
        </div>
        <nav aria-label={manifest.locale === 'en' ? 'Language' : 'Language / اللغة'}>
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
        <p className="experience-kicker">{demoCopy[manifest.locale].notice}</p>
        <h1 id="survey-title">{manifest.title}</h1>
        {manifest.description === undefined ? null : <p>{manifest.description}</p>}
        {manifest.introductoryText === undefined ? null : <p>{manifest.introductoryText}</p>}
      </section>
      <form
        className="public-form"
        onSubmit={(event) => {
          event.preventDefault();
        }}
      >
        {manifest.questions.map((question) => {
          if (question.code === policy?.targetQuestionCode && !showConditional) return null;
          return (
            <fieldset className="public-question" key={question.code}>
              <legend>
                <span>{question.text}</span>
                {question.required ? <span aria-label="required"> *</span> : null}
              </legend>
              {question.helpText === undefined ? null : (
                <p className="question-help">{question.helpText}</p>
              )}
              {question.type === 'RATING' ? (
                <div className="rating-grid">
                  {question.ratingLabels.map((rating) => (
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
          <button disabled type="button">
            {manifest.locale === 'en'
              ? 'Submit answers'
              : manifest.locale === 'tr'
                ? 'Yanıtları gönder'
                : 'إرسال الإجابات'}
          </button>
          <p>{demoCopy[manifest.locale].unavailable}</p>
        </div>
      </form>
      <footer>
        <p>{manifest.thankYouMessage}</p>
      </footer>
    </main>
  );
};
