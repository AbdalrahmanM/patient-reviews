'use client';

import type {
  Locale,
  SurveyDetailContract,
  SurveyQuestionContract,
  SurveyQuestionType,
  SurveyReadinessResult,
  SurveyTranslationContract,
  SurveyVersionContract,
} from '@medar/types';
import { Button, LoadingIndicator, Surface } from '@medar/ui';
import type { ReactElement, SyntheticEvent } from 'react';
import { useCallback, useEffect, useState } from 'react';

import { ConfirmDialog, StepUpButton } from '../../admin/admin-ui';
import { SurveyApiError } from '../../survey-api';
import { useSurveyContext } from '../../survey-shell';

const localeValues = ['tr', 'ar', 'en'] as const;
const blankTranslation = (locale: Locale): SurveyTranslationContract => ({
  locale,
  lowRatingValidationMessage: '',
  thankYouMessage: '',
  title: '',
});
const ratingLabels = localeValues.flatMap((locale) =>
  [1, 2, 3, 4, 5].map((value) => ({ label: String(value), locale, value })),
);

export const SurveyEditor = ({
  surveyReference,
}: {
  readonly surveyReference: string;
}): ReactElement => {
  const { api, locale, messages } = useSurveyContext();
  const [survey, setSurvey] = useState<SurveyDetailContract>();
  const [draft, setDraft] = useState<SurveyVersionContract>();
  const [readiness, setReadiness] = useState<SurveyReadinessResult>();
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [error, setError] = useState<unknown>();
  const [notice, setNotice] = useState('');
  const load = useCallback((): void => {
    setState('loading');
    void api
      .survey(surveyReference)
      .then(async (detail) => {
        setSurvey(detail);
        const draftRef = detail.draftVersionReference;
        if (draftRef !== undefined) {
          const version = await api.version(draftRef);
          setDraft(version);
          setReadiness(await api.readiness(draftRef));
        } else setDraft(undefined);
        setState('ready');
      })
      .catch((caught: unknown) => {
        setError(caught);
        setState('error');
      });
  }, [api, surveyReference]);
  useEffect(() => {
    queueMicrotask(load);
  }, [load]);
  const mutate = async (operation: () => Promise<unknown>): Promise<void> => {
    setError(undefined);
    setNotice('');
    try {
      await operation();
      setNotice(locale === 'en' ? 'Saved.' : locale === 'tr' ? 'Kaydedildi.' : 'تم الحفظ.');
      load();
    } catch (caught: unknown) {
      setError(caught);
    }
  };
  if (state === 'loading') return <LoadingIndicator label={messages.loading} />;
  if (state === 'error' || survey === undefined)
    return (
      <Surface>
        <h1>{messages.error}</h1>
        <Button className="mt-4" onClick={load}>
          Retry
        </Button>
      </Surface>
    );
  return (
    <div>
      <div className="page-heading">
        <div>
          <p className="experience-kicker">
            {messages.surveys} / {survey.category}
          </p>
          <h1>{survey.machineCode}</h1>
          <p>
            <span className="status-pill">{survey.status}</span> {messages.version}:{' '}
            {survey.version}
          </p>
        </div>
        <a
          className="secondary-link"
          href={`/${locale}/staff/surveys/${surveyReference}/versions/${survey.latestPublishedVersionReference ?? survey.draftVersionReference ?? ''}`}
        >
          {messages.history}
        </a>
      </div>
      {notice === '' ? null : (
        <div className="success-banner" role="status">
          {notice}
        </div>
      )}
      {error === undefined ? null : (
        <EditorError error={error} locale={locale} messages={messages} />
      )}
      {draft === undefined ? (
        <Surface>
          <h2>{messages.history}</h2>
          <p>
            {locale === 'en'
              ? 'There is no editable draft. Published versions remain immutable.'
              : locale === 'tr'
                ? 'Düzenlenebilir taslak yok. Yayımlanmış sürümler değiştirilemez.'
                : 'لا توجد مسودة قابلة للتحرير. الإصدارات المنشورة غير قابلة للتغيير.'}
          </p>
          {survey.latestPublishedVersionReference === undefined ? null : (
            <Button
              className="mt-4"
              onClick={() =>
                void mutate(() =>
                  api.createDraft(
                    survey.reference,
                    survey.latestPublishedVersionReference ?? '',
                    survey.version,
                  ),
                )
              }
            >
              {locale === 'en'
                ? 'Create draft from latest published version'
                : locale === 'tr'
                  ? 'Son yayımlanan sürümden taslak oluştur'
                  : 'إنشاء مسودة من أحدث إصدار منشور'}
            </Button>
          )}
        </Surface>
      ) : (
        <>
          <Surface className="workflow-nav">
            <ol>
              <li>
                <a href="#translations">1. {messages.translations}</a>
              </li>
              <li>
                <a href="#questions">2. {messages.questions}</a>
              </li>
              <li>
                <a href="#readiness">3. {messages.readiness}</a>
              </li>
              <li>
                <a href="#preview">4. {messages.preview}</a>
              </li>
            </ol>
          </Surface>
          <Surface className="mt-5" id="translations">
            <h2>{messages.translations}</h2>
            <p className="section-summary">
              TR / AR / EN patient-facing content. Missing required content blocks publication.
            </p>
            <div className="translation-grid">
              {localeValues.map((item) => (
                <TranslationForm
                  draft={draft}
                  key={`${item}-${String(draft.version)}`}
                  locale={item}
                  onSave={(translation) =>
                    mutate(() =>
                      api.updateTranslation(draft.reference, item, {
                        ...translation,
                        expectedVersion: draft.version,
                      }),
                    )
                  }
                />
              ))}
            </div>
          </Surface>
          <Surface className="mt-5" id="questions">
            <div className="section-heading">
              <div>
                <h2>{messages.questions}</h2>
                <p>
                  {locale === 'en'
                    ? 'Published versions cannot be edited. Use the accessible up/down controls for deterministic ordering.'
                    : messages.moveUp + ' / ' + messages.moveDown}
                </p>
              </div>
              <AddQuestion
                draft={draft}
                onAdd={(body) => mutate(() => api.addQuestion(draft.reference, body))}
              />
            </div>
            <ol className="question-list">
              {draft.questions.map((question, index) => (
                <QuestionEditor
                  draft={draft}
                  index={index}
                  key={`${question.reference}-${String(question.version)}`}
                  onDelete={() =>
                    mutate(() =>
                      api.deleteQuestion(draft.reference, question.reference, draft.version),
                    )
                  }
                  onMove={(direction) => {
                    const refs = draft.questions.map((item) => item.reference);
                    const target = index + direction;
                    if (target < 0 || target >= refs.length) return Promise.resolve();
                    const currentReference = refs[index];
                    const targetReference = refs[target];
                    if (currentReference === undefined || targetReference === undefined)
                      return Promise.resolve();
                    refs[index] = targetReference;
                    refs[target] = currentReference;
                    return mutate(() => api.reorder(draft.reference, refs, draft.version));
                  }}
                  onSave={(updated) =>
                    mutate(() => api.updateQuestion(draft.reference, draft.version, updated))
                  }
                  question={question}
                />
              ))}
            </ol>
            <ConditionalPolicyEditor
              draft={draft}
              onSave={(targetQuestionReference) =>
                mutate(() =>
                  api.updatePolicy(draft.reference, targetQuestionReference, draft.version),
                )
              }
            />
          </Surface>
          <Surface className="mt-5" id="readiness">
            <div className="section-heading">
              <div>
                <h2>{messages.readiness}</h2>
                <p className={readiness?.ready === true ? 'ready-text' : 'issue-text'}>
                  {readiness?.ready === true
                    ? messages.publicationReady
                    : `${String(readiness?.issues.length ?? 0)} issue(s)`}
                </p>
              </div>
              <Button
                className="admin-button-secondary"
                onClick={() => void api.readiness(draft.reference).then(setReadiness)}
              >
                {locale === 'en'
                  ? 'Validate again'
                  : locale === 'tr'
                    ? 'Yeniden doğrula'
                    : 'إعادة التحقق'}
              </Button>
            </div>
            {readiness?.issues.length === 0 ? null : (
              <ul className="issue-list">
                {readiness?.issues.map((issue, index) => (
                  <li key={`${issue.code}-${String(index)}`}>
                    {issue.code.replaceAll('_', ' ')}
                    {issue.locale === undefined ? '' : ` — ${issue.locale.toUpperCase()}`}
                    {issue.questionCode === undefined ? '' : ` — ${issue.questionCode}`}
                  </li>
                ))}
              </ul>
            )}
            {readiness?.ready === true ? (
              <ConfirmDialog
                description={messages.publishConfirm}
                messages={
                  {
                    cancel: locale === 'en' ? 'Cancel' : locale === 'tr' ? 'İptal' : 'إلغاء',
                    confirm: messages.publish,
                  } as never
                }
                onConfirm={() => mutate(() => api.publish(draft.reference, draft.version))}
                title={messages.publish}
                triggerLabel={messages.publish}
              />
            ) : null}
          </Surface>
          <Surface className="mt-5" id="preview">
            <h2>{messages.preview}</h2>
            <div className="preview-grid">
              {localeValues.map((item) => {
                const translation = draft.translations.find((entry) => entry.locale === item);
                return (
                  <article dir={item === 'ar' ? 'rtl' : 'ltr'} key={item} lang={item}>
                    <span className="draft-watermark">DRAFT</span>
                    <h3>
                      {translation?.title === undefined || translation.title === ''
                        ? item.toUpperCase()
                        : translation.title}
                    </h3>
                    <p>{translation?.introductoryText}</p>
                    <ol>
                      {draft.questions.map((question) => (
                        <li key={question.reference}>
                          {question.translations.find((entry) => entry.locale === item)?.text ??
                            '—'}
                        </li>
                      ))}
                    </ol>
                  </article>
                );
              })}
            </div>
          </Surface>
        </>
      )}
    </div>
  );
};

const EditorError = ({
  error,
  locale,
  messages,
}: {
  readonly error: unknown;
  readonly locale: Locale;
  readonly messages: ReturnType<typeof useSurveyContext>['messages'];
}): ReactElement => {
  const kind = error instanceof SurveyApiError ? error.kind : 'server';
  return (
    <div className="error-banner" role="alert">
      <p>
        {kind === 'stale'
          ? messages.conflict
          : kind === 'step-up'
            ? locale === 'en'
              ? 'Additional verification is required. No change was applied.'
              : messages.error
            : kind === 'csrf'
              ? locale === 'en'
                ? 'The security check expired. Retry the action.'
                : messages.error
              : messages.error}
      </p>
      {kind === 'step-up' ? (
        <StepUpButton
          messages={
            {
              stepUpAction: locale === 'en' ? 'Continue to verification' : 'Step-up',
              networkError: messages.error,
            } as never
          }
        />
      ) : null}
    </div>
  );
};

const TranslationForm = ({
  draft,
  locale,
  onSave,
}: {
  readonly draft: SurveyVersionContract;
  readonly locale: Locale;
  readonly onSave: (translation: Omit<SurveyTranslationContract, 'locale'>) => Promise<void>;
}): ReactElement => {
  const initial =
    draft.translations.find((item) => item.locale === locale) ?? blankTranslation(locale);
  const [value, setValue] = useState(initial);
  const field = (
    key:
      | 'title'
      | 'description'
      | 'introductoryText'
      | 'thankYouMessage'
      | 'lowRatingValidationMessage',
  ): ReactElement => (
    <label>
      {key.replace(/([A-Z])/g, ' $1')}
      <textarea
        dir={locale === 'ar' ? 'rtl' : 'ltr'}
        onChange={(event) => {
          setValue({ ...value, [key]: event.target.value });
        }}
        required={key !== 'description' && key !== 'introductoryText'}
        value={value[key] ?? ''}
      />
    </label>
  );
  return (
    <form
      className="translation-panel"
      dir={locale === 'ar' ? 'rtl' : 'ltr'}
      onSubmit={(event: SyntheticEvent<HTMLFormElement>) => {
        event.preventDefault();
        void onSave(value);
      }}
    >
      <h3>{locale.toUpperCase()}</h3>
      {field('title')}
      {field('description')}
      {field('introductoryText')}
      {field('thankYouMessage')}
      {field('lowRatingValidationMessage')}
      <Button type="submit">Save {locale.toUpperCase()}</Button>
    </form>
  );
};

const ConditionalPolicyEditor = ({
  draft,
  onSave,
}: {
  readonly draft: SurveyVersionContract;
  readonly onSave: (targetQuestionReference: string) => Promise<void>;
}): ReactElement | null => {
  const { locale } = useSurveyContext();
  const targets = draft.questions.filter((question) => question.type === 'FREE_TEXT');
  const [target, setTarget] = useState(
    draft.conditionalPolicy?.targetQuestionReference ?? targets[0]?.reference ?? '',
  );
  if (targets.length === 0) return null;
  return (
    <section className="conditional-policy" aria-labelledby="conditional-policy-heading">
      <h3 id="conditional-policy-heading">
        {locale === 'en'
          ? 'Conditional comment policy'
          : locale === 'tr'
            ? 'Koşullu yorum ilkesi'
            : 'سياسة التعليق الشرطي'}
      </h3>
      <p>
        {locale === 'en'
          ? 'Ratings of 3 or lower require the selected free-text question (20 characters and 4 words).'
          : locale === 'tr'
            ? '3 veya daha düşük puanlar seçilen serbest metin sorusunu zorunlu kılar (20 karakter ve 4 kelime).'
            : 'تتطلب التقييمات 3 أو أقل سؤال النص الحر المحدد (20 حرفًا و4 كلمات).'}
      </p>
      <label>
        {locale === 'en'
          ? 'Required comment question'
          : locale === 'tr'
            ? 'Zorunlu yorum sorusu'
            : 'سؤال التعليق المطلوب'}
        <select
          value={target}
          onChange={(event) => {
            setTarget(event.target.value);
          }}
        >
          {targets.map((question) => (
            <option key={question.reference} value={question.reference}>
              {question.code}
            </option>
          ))}
        </select>
      </label>
      <Button disabled={target === ''} onClick={() => void onSave(target)}>
        {locale === 'en' ? 'Save policy' : locale === 'tr' ? 'İlkeyi kaydet' : 'حفظ السياسة'}
      </Button>
    </section>
  );
};

const AddQuestion = ({
  draft,
  onAdd,
}: {
  readonly draft: SurveyVersionContract;
  readonly onAdd: (body: Parameters<SurveyAdministrationAdd>[0]) => Promise<void>;
}): ReactElement => {
  const { messages } = useSurveyContext();
  const [open, setOpen] = useState(false);
  const [type, setType] = useState<SurveyQuestionType>('RATING');
  const [code, setCode] = useState('');
  const submit = (): void => {
    const translations = localeValues.map((locale) => ({
      locale,
      text: `${code} (${locale.toUpperCase()})`,
    }));
    const body = {
      code,
      expectedVersion: draft.version,
      options:
        type === 'SINGLE_CHOICE'
          ? [
              {
                code: 'option_one',
                isOther: false,
                translations: localeValues.map((locale) => ({
                  label: `Option (${locale})`,
                  locale,
                })),
              },
              {
                code: 'other',
                isOther: true,
                translations: localeValues.map((locale) => ({
                  label: `Other (${locale})`,
                  locale,
                })),
              },
            ]
          : [],
      ...(type === 'RATING'
        ? { ratingConfiguration: { labels: ratingLabels, maximum: 5, minimum: 1 } }
        : {}),
      required: true,
      translations,
      type,
    };
    void onAdd(body).then(() => {
      setOpen(false);
      setCode('');
    });
  };
  return open ? (
    <div className="inline-editor">
      <label>
        Code
        <input
          pattern="[a-z][a-z0-9_]{2,79}"
          required
          value={code}
          onChange={(event) => {
            setCode(event.target.value);
          }}
        />
      </label>
      <label>
        Type
        <select
          value={type}
          onChange={(event) => {
            setType(event.target.value as SurveyQuestionType);
          }}
        >
          {(['RATING', 'FREE_TEXT', 'SINGLE_CHOICE'] as const).map((item) => (
            <option key={item}>{item}</option>
          ))}
        </select>
      </label>
      <Button disabled={code.length < 3} onClick={submit}>
        Add
      </Button>
      <Button
        className="admin-button-secondary"
        onClick={() => {
          setOpen(false);
        }}
      >
        Cancel
      </Button>
    </div>
  ) : (
    <Button
      onClick={() => {
        setOpen(true);
      }}
    >
      {messages.addQuestion}
    </Button>
  );
};
type SurveyAdministrationAdd = (body: {
  readonly code: string;
  readonly expectedVersion: number;
  readonly options: readonly unknown[];
  readonly ratingConfiguration?: unknown;
  readonly required: boolean;
  readonly translations: readonly unknown[];
  readonly type: SurveyQuestionType;
}) => Promise<void>;

const QuestionEditor = ({
  draft,
  index,
  onDelete,
  onMove,
  onSave,
  question,
}: {
  readonly draft: SurveyVersionContract;
  readonly index: number;
  readonly onDelete: () => Promise<void>;
  readonly onMove: (direction: -1 | 1) => Promise<void>;
  readonly onSave: (question: SurveyQuestionContract) => Promise<void>;
  readonly question: SurveyQuestionContract;
}): ReactElement => {
  const { messages } = useSurveyContext();
  const [value, setValue] = useState(question);
  const updateText = (locale: Locale, text: string): void => {
    setValue({
      ...value,
      translations: localeValues.map((item) => ({
        ...(value.translations.find((entry) => entry.locale === item)?.helpText === undefined
          ? {}
          : { helpText: value.translations.find((entry) => entry.locale === item)?.helpText }),
        locale: item,
        text:
          item === locale
            ? text
            : (value.translations.find((entry) => entry.locale === item)?.text ?? ''),
      })) as SurveyQuestionContract['translations'],
    });
  };
  const updateRatingLabel = (locale: Locale, rating: number, label: string): void => {
    if (value.ratingConfiguration === undefined) return;
    setValue({
      ...value,
      ratingConfiguration: {
        ...value.ratingConfiguration,
        labels: value.ratingConfiguration.labels.map((item) =>
          item.locale === locale && item.value === rating ? { ...item, label } : item,
        ),
      },
    });
  };
  const updateOptionLabel = (optionCode: string, locale: Locale, label: string): void => {
    setValue({
      ...value,
      options: value.options.map((option) =>
        option.code === optionCode
          ? {
              ...option,
              translations: option.translations.map((translation) =>
                translation.locale === locale ? { ...translation, label } : translation,
              ),
            }
          : option,
      ),
    });
  };
  return (
    <li>
      <article className="question-card">
        <div className="question-order">
          <strong>{index + 1}</strong>
          <Button
            aria-label={`${messages.moveUp}: ${question.code}`}
            className="icon-button"
            disabled={index === 0}
            onClick={() => void onMove(-1)}
          >
            ↑
          </Button>
          <Button
            aria-label={`${messages.moveDown}: ${question.code}`}
            className="icon-button"
            disabled={index === draft.questions.length - 1}
            onClick={() => void onMove(1)}
          >
            ↓
          </Button>
        </div>
        <div className="question-fields">
          <div className="question-heading">
            <h3>{question.code}</h3>
            <span className="status-pill">{question.type}</span>
          </div>
          {localeValues.map((locale) => (
            <label key={locale}>
              {locale.toUpperCase()}
              <input
                dir={locale === 'ar' ? 'rtl' : 'ltr'}
                onChange={(event) => {
                  updateText(locale, event.target.value);
                }}
                value={value.translations.find((entry) => entry.locale === locale)?.text ?? ''}
              />
            </label>
          ))}
          {value.ratingConfiguration === undefined ? null : (
            <fieldset className="nested-translation-fields">
              <legend>Rating labels</legend>
              {localeValues.flatMap(
                (locale) =>
                  value.ratingConfiguration?.labels
                    .filter((label) => label.locale === locale)
                    .map((label) => (
                      <label key={`${locale}-${String(label.value)}`}>
                        {locale.toUpperCase()} · {label.value}
                        <input
                          dir={locale === 'ar' ? 'rtl' : 'ltr'}
                          value={label.label}
                          onChange={(event) => {
                            updateRatingLabel(locale, label.value, event.target.value);
                          }}
                        />
                      </label>
                    )) ?? [],
              )}
            </fieldset>
          )}
          {value.options.length === 0 ? null : (
            <fieldset className="nested-translation-fields">
              <legend>Choice options</legend>
              {value.options.flatMap((option) =>
                localeValues.map((locale) => (
                  <label key={`${option.code}-${locale}`}>
                    {option.code} · {locale.toUpperCase()}
                    <input
                      dir={locale === 'ar' ? 'rtl' : 'ltr'}
                      value={
                        option.translations.find((translation) => translation.locale === locale)
                          ?.label ?? ''
                      }
                      onChange={(event) => {
                        updateOptionLabel(option.code, locale, event.target.value);
                      }}
                    />
                  </label>
                )),
              )}
            </fieldset>
          )}
          <div className="button-row">
            <Button onClick={() => void onSave(value)}>{messages.save}</Button>
            <Button
              className="admin-button-danger"
              onClick={() => {
                if (window.confirm('Delete this draft question?')) void onDelete();
              }}
            >
              Delete
            </Button>
          </div>
        </div>
      </article>
    </li>
  );
};
