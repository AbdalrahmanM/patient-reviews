'use client';

import type {
  GovernedDistributionContextContract,
  Locale,
  PublicSurveyManifest,
  QrSourceSummaryContract,
  SurveyDetailContract,
  SurveyQuestionContract,
  SurveyQuestionType,
  SurveyReadinessResult,
  SurveyTranslationContract,
  SurveyVersionContract,
} from '@medar/types';
import { Button, LoadingIndicator, Surface } from '@medar/ui';
import Image from 'next/image';
import type { ReactElement, SyntheticEvent } from 'react';
import { useCallback, useEffect, useState } from 'react';

import { PublicSurvey } from '../../../../survey/[publicSourceReference]/public-survey';
import { ConfirmDialog, isStepUpError, ProtectedMutationStepUpPanel } from '../../admin/admin-ui';
import { type CanonicalQrSourceDetail, SurveyApiError } from '../../survey-api';
import { useSurveyContext } from '../../survey-shell';

const localeValues = ['tr', 'ar', 'en'] as const;
type TranslationEditorState = Pick<
  SurveyTranslationContract,
  'title' | 'description' | 'introductoryText' | 'thankYouMessage' | 'lowRatingValidationMessage'
>;
const blankTranslation = (): TranslationEditorState => ({
  lowRatingValidationMessage: '',
  thankYouMessage: '',
  title: '',
});
const translationEditorState = (
  translation: SurveyTranslationContract | undefined,
): TranslationEditorState =>
  translation === undefined
    ? blankTranslation()
    : {
        ...(translation.description === undefined ? {} : { description: translation.description }),
        ...(translation.introductoryText === undefined
          ? {}
          : { introductoryText: translation.introductoryText }),
        lowRatingValidationMessage: translation.lowRatingValidationMessage,
        thankYouMessage: translation.thankYouMessage,
        title: translation.title,
      };
const ratingLabels = localeValues.flatMap((locale) =>
  [1, 2, 3, 4, 5].map((value) => ({ label: String(value), locale, value })),
);
interface ChoiceOptionDraft {
  readonly key: string;
  readonly code: string;
  readonly isOther: boolean;
  readonly translations: Readonly<Record<Locale, string>>;
}
const blankChoiceOption = (code: string, isOther = false): ChoiceOptionDraft => ({
  code,
  isOther,
  key: crypto.randomUUID(),
  translations: { ar: '', en: '', tr: '' },
});

const draftManifest = (
  draft: SurveyVersionContract,
  locale: Locale,
  category: SurveyDetailContract['category'],
): PublicSurveyManifest => {
  const translation = draft.translations.find((item) => item.locale === locale);
  const target = draft.questions.find(
    (question) => question.reference === draft.conditionalPolicy?.targetQuestionReference,
  );
  return {
    category,
    ...(draft.conditionalPolicy === undefined || target === undefined
      ? {}
      : {
          conditionalCommentPolicy: {
            maximumCharacters: 1000,
            minimumCharacters: 20,
            minimumWords: 4,
            targetQuestionCode: target.code,
            threshold: 3,
          },
        }),
    ...(translation?.description === undefined ? {} : { description: translation.description }),
    direction: locale === 'ar' ? 'rtl' : 'ltr',
    ...(translation?.introductoryText === undefined
      ? {}
      : { introductoryText: translation.introductoryText }),
    locale,
    lowRatingValidationMessage: translation?.lowRatingValidationMessage ?? '',
    publicSourceReference: 'preview',
    publishedAt: draft.createdAt,
    questions: draft.questions.map((question) => {
      const localized = question.translations.find((item) => item.locale === locale);
      return {
        code: question.code,
        ...(localized?.helpText === undefined ? {} : { helpText: localized.helpText }),
        options: question.options.map((option) => ({
          code: option.code,
          isOther: option.isOther,
          label: option.translations.find((item) => item.locale === locale)?.label ?? '',
        })),
        ratingLabels:
          question.ratingConfiguration?.labels
            .filter((item) => item.locale === locale)
            .sort((left, right) => left.value - right.value)
            .map(({ label, value }) => ({ label, value })) ?? [],
        required: question.required,
        text: localized?.text ?? '',
        type: question.type,
      };
    }),
    surveyVersionReference: draft.reference,
    thankYouMessage: translation?.thankYouMessage ?? '',
    title: translation?.title ?? locale.toUpperCase(),
  };
};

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
  const [previewLocale, setPreviewLocale] = useState<Locale>(locale);
  const load = useCallback(async (): Promise<void> => {
    setState('loading');
    try {
      const detail = await api.survey(surveyReference);
      setSurvey(detail);
      const draftRef = detail.draftVersionReference;
      if (draftRef !== undefined && detail.status === 'ACTIVE') {
        const version = await api.version(draftRef);
        setDraft(version);
        setReadiness(await api.readiness(draftRef));
      } else {
        setDraft(undefined);
        setReadiness(undefined);
      }
      setState('ready');
    } catch (caught: unknown) {
      setError(caught);
      setState('error');
    }
  }, [api, surveyReference]);
  useEffect(() => {
    queueMicrotask(() => void load());
  }, [load]);
  const mutate = async (operation: () => Promise<unknown>): Promise<void> => {
    setError(undefined);
    setNotice('');
    try {
      await operation();
      setNotice(locale === 'en' ? 'Saved.' : locale === 'tr' ? 'Kaydedildi.' : 'تم الحفظ.');
      await load();
    } catch (caught: unknown) {
      setError(caught);
    }
  };
  if (state === 'loading') return <LoadingIndicator label={messages.loading} />;
  if (state === 'error' || survey === undefined)
    return (
      <Surface>
        <h1>{messages.error}</h1>
        <Button className="mt-4" onClick={() => void load()}>
          Retry
        </Button>
      </Surface>
    );
  const historyReference = survey.latestPublishedVersionReference ?? survey.draftVersionReference;
  const roomExperience = survey.purpose === 'ROOM_EXPERIENCE';
  const returnTo =
    typeof window === 'undefined'
      ? undefined
      : new URLSearchParams(window.location.search).get('returnTo');
  const distributionHref =
    returnTo?.startsWith(`/${locale}/staff/qr-sources/organization`) === true
      ? returnTo
      : `/${locale}/staff/qr-sources/organization${survey.latestPublishedVersionReference === undefined ? '' : `?surveyVersionReference=${encodeURIComponent(survey.latestPublishedVersionReference)}`}`;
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
        <div className="button-row">
          {roomExperience && survey.latestPublishedVersionReference !== undefined ? (
            <a className="primary-link" href={distributionHref}>
              {locale === 'tr'
                ? 'Oda dağıtımını yönet'
                : locale === 'ar'
                  ? 'إدارة توزيع الغرف'
                  : 'Manage room distribution'}
            </a>
          ) : null}
          {historyReference === undefined ? null : (
            <a
              className="secondary-link"
              href={`/${locale}/staff/surveys/${surveyReference}/versions/${historyReference}`}
            >
              {messages.history}
            </a>
          )}
          {survey.status === 'ACTIVE' ? (
            <Button
              className="admin-button-danger"
              onClick={() => {
                const confirmed = window.confirm(
                  locale === 'en'
                    ? 'Archive this survey? Published versions, responses, QR bindings, and audit history will be preserved. Active patient QR access will stop.'
                    : locale === 'tr'
                      ? 'Bu anket arşivlensin mi? Yayımlanmış sürümler, yanıtlar, QR bağları ve denetim geçmişi korunur. Etkin hasta QR erişimi durur.'
                      : 'هل تريد أرشفة هذا الاستبيان؟ ستُحفظ الإصدارات المنشورة والاستجابات وروابط QR وسجل التدقيق، وسيتوقف وصول المرضى عبر QR.',
                );
                if (confirmed)
                  void mutate(() => api.archiveSurvey(survey.reference, survey.version));
              }}
            >
              {locale === 'en'
                ? 'Archive survey'
                : locale === 'tr'
                  ? 'Anketi arşivle'
                  : 'أرشفة الاستبيان'}
            </Button>
          ) : null}
        </div>
      </div>
      {roomExperience ? (
        <Surface className="workflow-nav">
          <h2>
            {locale === 'tr'
              ? 'Oda değerlendirme anketini hazırlayın'
              : locale === 'ar'
                ? 'إعداد استبيان تقييم الغرف'
                : 'Prepare the Room experience survey'}
          </h2>
          <p>
            {locale === 'tr'
              ? 'Soruları burada ekleyin ve sıralayın; TR / AR / EN metinlerini, soru türünü, zorunluluğu, puan etiketlerini ve düşük puan kuralını mevcut editörle yönetin. Hazırlığı doğrulayıp yayımladıktan sonra aynı sürümü seçili odalara dağıtın.'
              : locale === 'ar'
                ? 'أضف الأسئلة ورتبها هنا، وأدر نصوص TR / AR / EN ونوع السؤال والإلزام وتسميات التقييم وقاعدة التقييم المنخفض بالمحرر الحالي. تحقق من الجاهزية وانشر، ثم وزّع الإصدار نفسه على الغرف المحددة.'
                : 'Add and reorder questions here; manage TR / AR / EN text, question type, required state, rating labels, and low-rating rules in the existing editor. Validate and publish, then distribute the same version to selected Rooms.'}
          </p>
        </Surface>
      ) : null}
      <Surface>
        <h2>
          {locale === 'tr'
            ? 'Gelişmiş yönetim'
            : locale === 'ar'
              ? 'الإدارة المتقدمة'
              : 'Advanced administration'}
        </h2>
        <p>
          {locale === 'tr'
            ? `Geçerli iş akışı amacı: ${survey.purpose}`
            : locale === 'ar'
              ? `غرض سير العمل الحالي: ${survey.purpose}`
              : `Current workflow purpose: ${survey.purpose}`}
        </p>
        <Button
          onClick={() => {
            const reason = window.prompt(
              locale === 'tr'
                ? 'Denetim kaydı için onaylı düzeltme nedenini girin.'
                : locale === 'ar'
                  ? 'أدخل سبب التصحيح المعتمد لسجل التدقيق.'
                  : 'Enter the approved correction reason for the audit record.',
            );
            if (reason !== null && reason.trim() !== '') {
              void mutate(() =>
                api.correctSurveyPurpose(
                  survey.reference,
                  survey.version,
                  roomExperience ? 'GENERAL' : 'ROOM_EXPERIENCE',
                  reason.trim(),
                ),
              );
            }
          }}
        >
          {roomExperience
            ? locale === 'tr'
              ? 'Genel olarak sınıflandır'
              : locale === 'ar'
                ? 'تصنيف كعام'
                : 'Classify as General'
            : locale === 'tr'
              ? 'Oda deneyimi olarak sınıflandır'
              : locale === 'ar'
                ? 'تصنيف كتجربة غرفة'
                : 'Classify as Room experience'}
        </Button>
      </Surface>
      {notice === '' ? null : (
        <div className="success-banner" role="status">
          {notice}
        </div>
      )}
      {error === undefined ? null : (
        <EditorError error={error} locale={locale} messages={messages} />
      )}
      {draft === undefined ? (
        <>
          <Surface>
            <h2>{messages.history}</h2>
            <p>
              {locale === 'en'
                ? 'There is no editable draft. Published versions remain immutable.'
                : locale === 'tr'
                  ? 'Düzenlenebilir taslak yok. Yayımlanmış sürümler değiştirilemez.'
                  : 'لا توجد مسودة قابلة للتحرير. الإصدارات المنشورة غير قابلة للتغيير.'}
            </p>
            {survey.latestPublishedVersionReference === undefined ||
            survey.status !== 'ACTIVE' ? null : (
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
          {survey.latestPublishedVersionReference === undefined ||
          survey.status !== 'ACTIVE' ? null : (
            <PublishedDistribution
              machineCode={survey.machineCode}
              versionReference={survey.latestPublishedVersionReference}
            />
          )}
        </>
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
            <p className="section-summary">TR / AR / EN · {messages.questionTranslations}</p>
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
              onSave={(targetQuestionReference, structuredReasonQuestionReference) =>
                mutate(() =>
                  api.updatePolicy(
                    draft.reference,
                    targetQuestionReference,
                    structuredReasonQuestionReference,
                    draft.version,
                  ),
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
                    : messages.validationIssueCount.replace(
                        '{count}',
                        String(readiness?.issues.length ?? 0),
                      )}
                </p>
              </div>
              <Button className="admin-button-secondary" onClick={() => void load()}>
                {messages.validateAgain}
              </Button>
            </div>
            {readiness?.issues.length === 0 ? null : (
              <ul className="issue-list">
                {readiness?.issues.map((issue, index) => (
                  <li key={`${issue.code}-${String(index)}`}>
                    {messages.readinessIssues[issue.code] ?? issue.code.replaceAll('_', ' ')}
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
                    cancel: messages.cancel,
                    confirm: messages.publish,
                  } as never
                }
                onConfirm={() => mutate(() => api.publish(draft.reference, draft.version))}
                stepUp={{
                  errorLabel: messages.error,
                  locale,
                  returnPath: `/${locale}/staff/surveys/${surveyReference}`,
                }}
                title={messages.publish}
                triggerLabel={messages.publish}
              />
            ) : null}
          </Surface>
          <Surface className="mt-5" id="preview">
            <h2>{messages.preview}</h2>
            <div
              aria-label={messages.language}
              className="button-row preview-locale-picker"
              role="group"
            >
              {localeValues.map((item) => (
                <Button
                  className={previewLocale === item ? '' : 'admin-button-secondary'}
                  key={item}
                  onClick={() => {
                    setPreviewLocale(item);
                  }}
                >
                  {item.toUpperCase()}
                </Button>
              ))}
            </div>
            <div className="embedded-preview">
              <PublicSurvey
                apiBaseUrl=""
                manifest={draftManifest(draft, previewLocale, survey.category)}
                preview
              />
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
  if (isStepUpError(error))
    return <ProtectedMutationStepUpPanel errorLabel={messages.error} locale={locale} />;
  return (
    <div className="error-banner" role="alert">
      <p>
        {kind === 'stale'
          ? messages.conflict
          : kind === 'csrf'
            ? locale === 'en'
              ? 'The security check expired. Retry the action.'
              : messages.error
            : messages.error}
      </p>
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
  readonly onSave: (translation: TranslationEditorState) => Promise<void>;
}): ReactElement => {
  const { messages } = useSurveyContext();
  const initial = translationEditorState(draft.translations.find((item) => item.locale === locale));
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
      {
        {
          title: messages.title,
          description: messages.description,
          introductoryText: messages.introductoryText,
          thankYouMessage: messages.thankYouMessage,
          lowRatingValidationMessage: messages.lowRatingValidationMessage,
        }[key]
      }
      <textarea
        dir={locale === 'ar' ? 'rtl' : 'ltr'}
        onChange={(event) => {
          setValue((current) => ({ ...current, [key]: event.target.value }));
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
        void onSave({
          ...(value.description === undefined ? {} : { description: value.description }),
          ...(value.introductoryText === undefined
            ? {}
            : { introductoryText: value.introductoryText }),
          lowRatingValidationMessage: value.lowRatingValidationMessage,
          thankYouMessage: value.thankYouMessage,
          title: value.title,
        });
      }}
    >
      <h3>{locale.toUpperCase()}</h3>
      {field('title')}
      {field('description')}
      {field('introductoryText')}
      {field('thankYouMessage')}
      {field('lowRatingValidationMessage')}
      <Button type="submit">
        {messages.saveLocale} {locale.toUpperCase()}
      </Button>
    </form>
  );
};

const ConditionalPolicyEditor = ({
  draft,
  onSave,
}: {
  readonly draft: SurveyVersionContract;
  readonly onSave: (
    targetQuestionReference: string,
    structuredReasonQuestionReference: string,
  ) => Promise<void>;
}): ReactElement | null => {
  const { locale } = useSurveyContext();
  const targets = draft.questions.filter((question) => question.type === 'FREE_TEXT');
  const structuredReasons = draft.questions.filter((question) => question.type === 'SINGLE_CHOICE');
  const [target, setTarget] = useState(
    draft.conditionalPolicy?.targetQuestionReference ?? targets[0]?.reference ?? '',
  );
  const [structuredReason, setStructuredReason] = useState(
    draft.conditionalPolicy?.structuredReasonQuestionReference ??
      structuredReasons[0]?.reference ??
      '',
  );
  if (targets.length === 0 && structuredReasons.length === 0) return null;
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
      <label>
        {locale === 'en'
          ? 'Structured low-rating reason question'
          : locale === 'tr'
            ? 'Yapılandırılmış düşük puan nedeni sorusu'
            : 'سؤال سبب التقييم المنخفض المنظم'}
        <select
          value={structuredReason}
          onChange={(event) => {
            setStructuredReason(event.target.value);
          }}
        >
          <option value="">—</option>
          {structuredReasons.map((question) => (
            <option key={question.reference} value={question.reference}>
              {question.code}
            </option>
          ))}
        </select>
      </label>
      <Button
        disabled={target === '' || structuredReason === ''}
        onClick={() => void onSave(target, structuredReason)}
      >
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
  const [required, setRequired] = useState(true);
  const [texts, setTexts] = useState<Readonly<Record<Locale, string>>>({ ar: '', en: '', tr: '' });
  const [options, setOptions] = useState<readonly ChoiceOptionDraft[]>([
    blankChoiceOption('option_one'),
    blankChoiceOption('other', true),
  ]);
  const submit = (): void => {
    const translations = localeValues.map((locale) => ({
      locale,
      text: texts[locale],
    }));
    const body = {
      code,
      expectedVersion: draft.version,
      options:
        type === 'SINGLE_CHOICE'
          ? options.map((option) => ({
              code: option.code,
              isOther: option.isOther,
              translations: localeValues.map((locale) => ({
                label: option.translations[locale],
                locale,
              })),
            }))
          : [],
      ...(type === 'RATING'
        ? { ratingConfiguration: { labels: ratingLabels, maximum: 5, minimum: 1 } }
        : {}),
      required,
      translations,
      type,
    };
    void onAdd(body).then(() => {
      setOpen(false);
      setCode('');
      setTexts({ ar: '', en: '', tr: '' });
    });
  };
  return open ? (
    <form
      className="question-fields inline-question-form"
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      <fieldset className="question-form-section">
        <legend>{messages.basicInformation}</legend>
        <label>
          {messages.code}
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
          {messages.type}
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
        <label className="checkbox-field">
          <input
            checked={required}
            onChange={(event) => {
              setRequired(event.target.checked);
            }}
            type="checkbox"
          />
          {messages.required}
        </label>
      </fieldset>
      <fieldset className="question-form-section question-translation-section">
        <legend>{messages.questionTranslations}</legend>
        {localeValues.map((locale) => (
          <label key={locale}>
            {locale.toUpperCase()}
            <input
              dir={locale === 'ar' ? 'rtl' : 'ltr'}
              required
              value={texts[locale]}
              onChange={(event) => {
                setTexts({ ...texts, [locale]: event.target.value });
              }}
            />
          </label>
        ))}
      </fieldset>
      {type === 'SINGLE_CHOICE' ? (
        <fieldset className="question-form-section choice-option-editor">
          <legend>{messages.choiceOptions}</legend>
          <div className="choice-option-list">
            {options.map((option, index) => (
              <article className="choice-option-card" key={option.key}>
                <div className="choice-option-card-heading">
                  <strong>
                    {messages.choiceOptions} {index + 1}
                  </strong>
                  <Button
                    className="admin-button-danger"
                    disabled={options.length <= 2}
                    onClick={() => {
                      setOptions(options.filter((item) => item.key !== option.key));
                    }}
                    type="button"
                  >
                    {messages.remove}
                  </Button>
                </div>
                <label>
                  {messages.optionCode}
                  <input
                    pattern="[a-z][a-z0-9_]{2,79}"
                    required
                    value={option.code}
                    onChange={(event) => {
                      setOptions(
                        options.map((item) =>
                          item.key === option.key ? { ...item, code: event.target.value } : item,
                        ),
                      );
                    }}
                  />
                </label>
                {localeValues.map((locale) => (
                  <label key={`${option.key}-${locale}`}>
                    {locale.toUpperCase()}
                    <input
                      dir={locale === 'ar' ? 'rtl' : 'ltr'}
                      required
                      value={option.translations[locale]}
                      onChange={(event) => {
                        setOptions(
                          options.map((item) =>
                            item.key === option.key
                              ? {
                                  ...item,
                                  translations: {
                                    ...item.translations,
                                    [locale]: event.target.value,
                                  },
                                }
                              : item,
                          ),
                        );
                      }}
                    />
                  </label>
                ))}
              </article>
            ))}
          </div>
          <Button
            className="admin-button-secondary"
            onClick={() => {
              setOptions([...options, blankChoiceOption(`option_${String(options.length + 1)}`)]);
            }}
            type="button"
          >
            {messages.addOption}
          </Button>
        </fieldset>
      ) : null}
      <div className="question-form-actions">
        <Button disabled={code.length < 3} type="submit">
          {messages.add}
        </Button>
        <Button
          className="admin-button-secondary"
          onClick={() => {
            setOpen(false);
          }}
        >
          {messages.cancel}
        </Button>
      </div>
    </form>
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

const PublishedDistribution = ({
  machineCode,
  versionReference,
}: {
  readonly machineCode: string;
  readonly versionReference: string;
}): ReactElement => {
  const { api, locale, messages } = useSurveyContext();
  const [source, setSource] = useState<CanonicalQrSourceDetail>();
  const [distributions, setDistributions] = useState<readonly QrSourceSummaryContract[]>([]);
  const [artifactUrl, setArtifactUrl] = useState<string>();
  const [contexts, setContexts] = useState<readonly GovernedDistributionContextContract[]>([]);
  const [contextsState, setContextsState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [contextReference, setContextReference] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>();
  const sourceCode = `${machineCode.slice(0, 73)}_pilot`;

  const findSource = useCallback(async (): Promise<void> => {
    const page = await api.qrSources('?limit=50');
    setDistributions(
      page.items.filter(
        (item) =>
          item.status !== 'RETIRED' &&
          item.currentBinding?.surveyVersionReference === versionReference,
      ),
    );
    const match = page.items.find((item) => item.machineCode === sourceCode);
    if (match !== undefined) setSource(await api.qrSource(match.reference));
  }, [api, sourceCode, versionReference]);

  useEffect(() => {
    queueMicrotask(() => {
      void findSource().catch(setError);
      void api
        .governedContexts(locale)
        .then((items) => {
          setContexts(items);
          setContextsState('ready');
        })
        .catch(() => {
          setContextsState('error');
        });
    });
  }, [api, findSource, locale]);
  useEffect(() => {
    let active = true;
    let objectUrl: string | undefined;
    if (source === undefined) return;
    void api
      .artifact(source.reference, 'svg')
      .then((blob) => {
        if (!active) return;
        objectUrl = URL.createObjectURL(blob);
        setArtifactUrl(objectUrl);
      })
      .catch(setError);
    return () => {
      active = false;
      if (objectUrl !== undefined) URL.revokeObjectURL(objectUrl);
    };
  }, [api, source]);

  const configure = async (): Promise<void> => {
    setBusy(true);
    setError(undefined);
    try {
      let detail = source;
      if (detail === undefined) {
        const page = await api.qrSources('?limit=50');
        const existing = page.items.find(
          (item) =>
            item.status !== 'RETIRED' &&
            item.currentBinding?.surveyVersionReference === versionReference &&
            Object.values(item.currentBinding.context).includes(contextReference),
        );
        if (existing !== undefined) detail = await api.qrSource(existing.reference);
        else {
          const created = await api.createQr(sourceCode);
          detail = await api.qrSource(created.reference);
        }
      }
      if (detail.currentBinding?.surveyVersionReference !== versionReference) {
        const selectedContext = contexts.find((item) => item.reference === contextReference);
        if (selectedContext === undefined) throw new Error('Distribution context unavailable');
        await api.bind(
          detail.reference,
          versionReference,
          { contextReference },
          detail.currentBinding === undefined ? 'INITIAL_ASSIGNMENT' : 'SURVEY_VERSION_CHANGE',
          detail.version,
        );
        detail = await api.qrSource(detail.reference);
      }
      if (detail.status === 'INACTIVE') {
        await api.transition(detail.reference, 'activate', 'ADMINISTRATIVE', detail.version);
        detail = await api.qrSource(detail.reference);
      }
      setSource(detail);
      await findSource();
    } catch (caught: unknown) {
      setError(caught);
    } finally {
      setBusy(false);
    }
  };

  const ready =
    source?.status === 'ACTIVE' &&
    source.currentBinding?.surveyVersionReference === versionReference;
  const qrState = distributions.length > 0 ? 'DISTRIBUTED' : (source?.status ?? 'NOT CONFIGURED');
  const qrStateMessage =
    distributions.length > 0
      ? locale === 'tr'
        ? `${String(distributions.length)} geçerli QR dağıtımında kullanılıyor.`
        : locale === 'ar'
          ? `مستخدم في ${String(distributions.length)} من توزيعات QR الحالية.`
          : `Used by ${String(distributions.length)} current QR distribution${distributions.length === 1 ? '' : 's'}.`
      : locale === 'tr'
        ? source?.status === 'ACTIVE'
          ? 'Bu anket QR üzerinden erişilebilir.'
          : source?.status === 'SUSPENDED'
            ? 'Bu anket şu anda QR üzerinden erişilebilir değil.'
            : source?.status === 'RETIRED'
              ? 'Bu anket için etkin bir QR erişimi bulunmuyor.'
              : source?.status === 'INACTIVE'
                ? 'QR kaynağı henüz etkin değil.'
                : 'Bu anket için henüz bir QR yapılandırılmadı.'
        : locale === 'ar'
          ? source?.status === 'ACTIVE'
            ? 'يمكن الوصول إلى هذا الاستبيان عبر رمز QR.'
            : source?.status === 'SUSPENDED'
              ? 'لا يمكن الوصول إلى هذا الاستبيان عبر رمز QR حاليًا.'
              : source?.status === 'RETIRED'
                ? 'لا يتوفر وصول نشط عبر رمز QR لهذا الاستبيان.'
                : source?.status === 'INACTIVE'
                  ? 'مصدر رمز QR غير نشط بعد.'
                  : 'لم تتم تهيئة رمز QR لهذا الاستبيان بعد.'
          : source?.status === 'ACTIVE'
            ? 'This survey is accessible through its QR code.'
            : source?.status === 'SUSPENDED'
              ? 'This survey is not currently accessible through its QR code.'
              : source?.status === 'RETIRED'
                ? 'This survey has no active QR access.'
                : source?.status === 'INACTIVE'
                  ? 'The QR source is not active yet.'
                  : 'No QR source has been configured for this survey yet.';
  return (
    <Surface className="mt-5" id="distribution">
      <div className="section-heading">
        <div>
          <p className="experience-kicker">5. QR</p>
          <h2>
            {locale === 'en'
              ? 'Publish and distribute'
              : locale === 'tr'
                ? 'Yayınla ve dağıt'
                : 'النشر والتوزيع'}
          </h2>
          <p className="section-summary">
            {locale === 'en'
              ? 'Bind this published version to a governed location, then activate its canonical public URL.'
              : locale === 'tr'
                ? 'Bu yayımlanmış sürümü yönetilen bir konuma bağlayın ve standart genel URL’yi etkinleştirin.'
                : 'اربط هذا الإصدار المنشور بموقع مُدار ثم فعّل الرابط العام المعتمد.'}
          </p>
        </div>
        <div>
          <p>{locale === 'tr' ? 'QR durumu' : locale === 'ar' ? 'حالة QR' : 'QR status'}</p>
          <span
            className={`status-pill status-${
              distributions.length > 0 ? 'active' : (source?.status.toLowerCase() ?? 'inactive')
            }`}
          >
            {qrState}
          </span>
        </div>
      </div>
      <p className="section-summary" role="status">
        {qrStateMessage}
      </p>
      {distributions.length === 0 ? null : (
        <ul
          className="entity-grid mt-3"
          aria-label={
            locale === 'tr'
              ? 'Geçerli QR dağıtımları'
              : locale === 'ar'
                ? 'توزيعات QR الحالية'
                : 'Current QR distributions'
          }
        >
          {distributions.map((distribution) => {
            const placement =
              distribution.currentPlacement === undefined
                ? undefined
                : contexts.find(
                    (context) =>
                      context.reference === distribution.currentPlacement?.contextReference,
                  );
            const bindingContext = contexts.find((context) =>
              distribution.currentBinding === undefined
                ? false
                : Object.values(distribution.currentBinding.context).includes(context.reference),
            );
            return (
              <li key={distribution.reference}>
                <a
                  className="entity-card"
                  href={`/${locale}/staff/qr-sources/${distribution.reference}`}
                >
                  <span className={`status-pill status-${distribution.status.toLowerCase()}`}>
                    {distribution.status}
                  </span>
                  <h3>{placement?.path ?? bindingContext?.path ?? distribution.machineCode}</h3>
                  <p>{distribution.machineCode}</p>
                </a>
              </li>
            );
          })}
        </ul>
      )}
      {ready ? (
        <div className="distribution-grid">
          <div className="qr-preview">
            {artifactUrl === undefined ? (
              <LoadingIndicator label={messages.loading} />
            ) : (
              <Image
                alt={`QR: ${machineCode}`}
                height={512}
                src={artifactUrl}
                unoptimized
                width={512}
              />
            )}
          </div>
          <div className="question-fields">
            <label>
              {locale === 'en'
                ? 'Exact public survey URL'
                : locale === 'tr'
                  ? 'Tam genel anket URL’si'
                  : 'رابط الاستبيان العام الكامل'}
              <input dir="ltr" readOnly value={source.canonicalUrl} />
            </label>
            <div className="button-row">
              <Button
                className="admin-button-secondary"
                onClick={() => void navigator.clipboard.writeText(source.canonicalUrl)}
              >
                {locale === 'en' ? 'Copy URL' : locale === 'tr' ? 'URL’yi kopyala' : 'نسخ الرابط'}
              </Button>
              <a
                className="primary-link"
                href={source.canonicalUrl}
                rel="noreferrer"
                target="_blank"
              >
                {locale === 'en'
                  ? 'Open / test survey'
                  : locale === 'tr'
                    ? 'Anketi aç / test et'
                    : 'فتح / اختبار الاستبيان'}
              </a>
            </div>
          </div>
        </div>
      ) : distributions.length === 0 ? (
        <form
          className="editor-form mt-5"
          onSubmit={(event) => {
            event.preventDefault();
            void configure();
          }}
        >
          <label>
            {locale === 'en'
              ? 'Distribution context'
              : locale === 'tr'
                ? 'Dağıtım bağlamı'
                : 'سياق التوزيع'}
            <select
              required
              value={contextReference}
              onChange={(event) => {
                setContextReference(event.target.value);
              }}
            >
              <option value="">
                {contextsState === 'loading'
                  ? messages.loading
                  : contexts.length === 0
                    ? locale === 'en'
                      ? 'No configured contexts'
                      : locale === 'tr'
                        ? 'Yapılandırılmış bağlam yok'
                        : 'لا توجد سياقات مهيأة'
                    : locale === 'en'
                      ? 'Select a department or location'
                      : locale === 'tr'
                        ? 'Bir bölüm veya konum seçin'
                        : 'اختر قسمًا أو موقعًا'}
              </option>
              {contexts.map((item) => (
                <option key={item.reference} value={item.reference}>
                  {item.path || item.label} — {item.type}
                </option>
              ))}
            </select>
          </label>
          <Button disabled={busy} type="submit">
            {busy ? messages.loading : messages.createQr}
          </Button>
        </form>
      ) : null}
      {contextsState === 'error' ? (
        <p className="error-banner" role="alert">
          {messages.error}
        </p>
      ) : null}
      {error === undefined ? null : (
        <EditorError error={error} locale={locale} messages={messages} />
      )}
    </Surface>
  );
};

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
  const replaceOptions = (options: SurveyQuestionContract['options']): void => {
    setValue({
      ...value,
      options: options.map((option, optionIndex) => ({
        ...option,
        displayOrder: optionIndex + 1,
      })),
    });
  };
  const moveOption = (optionIndex: number, direction: -1 | 1): void => {
    const targetIndex = optionIndex + direction;
    if (targetIndex < 0 || targetIndex >= value.options.length) return;
    const options = [...value.options];
    const current = options[optionIndex];
    const target = options[targetIndex];
    if (current === undefined || target === undefined) return;
    options[optionIndex] = target;
    options[targetIndex] = current;
    replaceOptions(options);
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
              <legend>{messages.ratingLabels}</legend>
              {localeValues.flatMap(
                (locale) =>
                  value.ratingConfiguration?.labels
                    .filter((label) => label.locale === locale)
                    .sort((left, right) => left.value - right.value)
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
            <fieldset className="choice-option-editor">
              <legend>{messages.choiceOptions}</legend>
              <div className="choice-option-list">
                {value.options.map((option, optionIndex) => (
                  <article className="choice-option-row" key={option.reference}>
                    <label>
                      {messages.optionCode}
                      <input
                        pattern="[a-z][a-z0-9_]{2,79}"
                        required
                        value={option.code}
                        onChange={(event) => {
                          replaceOptions(
                            value.options.map((item) =>
                              item.reference === option.reference
                                ? { ...item, code: event.target.value }
                                : item,
                            ),
                          );
                        }}
                      />
                    </label>
                    <label className="checkbox-field">
                      <input
                        checked={option.isOther}
                        onChange={(event) => {
                          replaceOptions(
                            value.options.map((item) => ({
                              ...item,
                              isOther:
                                item.reference === option.reference
                                  ? event.target.checked
                                  : event.target.checked
                                    ? false
                                    : item.isOther,
                            })),
                          );
                        }}
                        type="checkbox"
                      />
                      {messages.otherOption}
                    </label>
                    <div className="button-row">
                      <Button
                        aria-label={`Move ${option.code} up`}
                        className="icon-button"
                        disabled={optionIndex === 0}
                        onClick={() => {
                          moveOption(optionIndex, -1);
                        }}
                        type="button"
                      >
                        ↑
                      </Button>
                      <Button
                        aria-label={`Move ${option.code} down`}
                        className="icon-button"
                        disabled={optionIndex === value.options.length - 1}
                        onClick={() => {
                          moveOption(optionIndex, 1);
                        }}
                        type="button"
                      >
                        ↓
                      </Button>
                      <Button
                        className="admin-button-danger"
                        disabled={value.options.length <= 2}
                        onClick={() => {
                          replaceOptions(
                            value.options.filter((item) => item.reference !== option.reference),
                          );
                        }}
                        type="button"
                      >
                        {messages.remove}
                      </Button>
                    </div>
                    <div className="choice-option-translations">
                      {localeValues.map((locale) => (
                        <label key={`${option.reference}-${locale}`}>
                          {locale.toUpperCase()}
                          <input
                            dir={locale === 'ar' ? 'rtl' : 'ltr'}
                            required
                            value={
                              option.translations.find(
                                (translation) => translation.locale === locale,
                              )?.label ?? ''
                            }
                            onChange={(event) => {
                              updateOptionLabel(option.code, locale, event.target.value);
                            }}
                          />
                        </label>
                      ))}
                    </div>
                  </article>
                ))}
              </div>
              <Button
                className="admin-button-secondary"
                onClick={() => {
                  replaceOptions([
                    ...value.options,
                    {
                      code: `option_${String(value.options.length + 1)}`,
                      displayOrder: value.options.length + 1,
                      isOther: false,
                      reference: crypto.randomUUID(),
                      translations: localeValues.map((locale) => ({ label: '', locale })),
                    },
                  ]);
                }}
                type="button"
              >
                {messages.addOption}
              </Button>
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
