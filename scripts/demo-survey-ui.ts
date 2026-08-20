import { randomUUID } from 'node:crypto';
import { existsSync } from 'node:fs';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { spawn, spawnSync, type ChildProcess } from 'node:child_process';

import { seedCanonicalAuthorization } from '../packages/database/src/canonical-seed';
import { createPrismaClient } from '../packages/database/src/prisma-client';
import { createOpaqueToken, hashOpaqueToken } from '../packages/security/src/index';

const root = process.cwd();
const compose = join(root, 'infrastructure', 'demo', 'compose.yml');
const apiOrigin = 'http://127.0.0.1:3001';
const webOrigin = 'http://127.0.0.1:3000';
const databaseUrl =
  'postgresql://medar_demo:synthetic-demo-only-password@127.0.0.1:55432/medar_survey_ui_demo?schema=public';
const cookieName = 'm_s';
const children: ChildProcess[] = [];
let browserProfile: string | undefined;
let cleaning = false;
const commandInvocation = (
  command: string,
  arguments_: readonly string[],
): { readonly arguments: readonly string[]; readonly executable: string } => {
  if (command !== 'pnpm') return { arguments: arguments_, executable: command };
  const pnpmScript =
    process.env['npm_execpath'] ??
    join(dirname(process.execPath), 'node_modules', 'corepack', 'dist', 'corepack.js');
  return {
    arguments:
      process.env['npm_execpath'] === undefined
        ? [pnpmScript, 'pnpm', ...arguments_]
        : [pnpmScript, ...arguments_],
    executable: process.execPath,
  };
};

export const assertDemoEnvironment = (environment: NodeJS.ProcessEnv): void => {
  if (environment['NODE_ENV'] === 'production')
    throw new Error('The survey UI demo refuses NODE_ENV=production.');
  const supplied = environment['DATABASE_URL'];
  if (supplied !== undefined && !/127\.0\.0\.1|localhost/u.test(supplied))
    throw new Error('The survey UI demo refuses a non-local DATABASE_URL.');
  const publicBase = environment['PUBLIC_SURVEY_BASE_URL'];
  if (publicBase !== undefined) {
    const parsed = new URL(publicBase);
    if (
      parsed.protocol !== 'https:' ||
      parsed.username !== '' ||
      parsed.password !== '' ||
      parsed.search !== '' ||
      parsed.hash !== '' ||
      (parsed.pathname !== '' && parsed.pathname !== '/')
    )
      throw new Error('PUBLIC_SURVEY_BASE_URL must be a clean externally supplied HTTPS origin.');
  }
};

const run = (
  command: string,
  arguments_: readonly string[],
  environment?: NodeJS.ProcessEnv,
): void => {
  const invocation = commandInvocation(command, arguments_);
  const result = spawnSync(invocation.executable, invocation.arguments, {
    cwd: root,
    env: environment ?? process.env,
    stdio: 'inherit',
  });
  if (result.status !== 0)
    throw new Error(`${command} failed with status ${String(result.status)}.`);
};

const docker = (...arguments_: readonly string[]): void =>
  run('docker', ['compose', '-f', compose, ...arguments_]);
export const demoCleanupArguments = ['down', '--volumes', '--remove-orphans'] as const;

export const cleanupDemo = async (): Promise<void> => {
  if (cleaning) return;
  cleaning = true;
  for (const child of children) {
    if (child.killed || child.pid === undefined) continue;
    if (process.platform === 'win32') {
      spawnSync('taskkill', ['/PID', String(child.pid), '/T', '/F'], { stdio: 'ignore' });
    } else {
      child.kill('SIGTERM');
    }
  }
  docker(...demoCleanupArguments);
  if (browserProfile !== undefined) await rm(browserProfile, { force: true, recursive: true });
};

const waitFor = async (url: string, attempts = 90): Promise<void> => {
  for (let attempt = 0; attempt < attempts; attempt += 1) {
    try {
      const response = await fetch(url);
      if (response.ok) return;
    } catch {
      /* service is starting */
    }
    await new Promise((resolve) => setTimeout(resolve, 1_000));
  }
  throw new Error(`Timed out waiting for ${url}.`);
};

const createDemoIdentity = async (): Promise<string> => {
  await seedCanonicalAuthorization(databaseUrl);
  const client = createPrismaClient(databaseUrl);
  const now = new Date();
  const userId = randomUUID();
  const identityId = randomUUID();
  const token = createOpaqueToken(32);
  try {
    const role = await client.role.findUniqueOrThrow({ where: { code: 'SUPER_ADMIN' } });
    await client.$transaction(async (transaction) => {
      await transaction.internalUser.create({ data: { id: userId } });
      await transaction.externalIdentity.create({
        data: {
          externalSubjectId: randomUUID(),
          id: identityId,
          internalUserId: userId,
          lastObservedAt: now,
          provider: 'MICROSOFT_ENTRA',
          tenantId: '11111111-1111-4111-8111-111111111111',
        },
      });
      await transaction.userAssignment.create({
        data: {
          createdById: userId,
          effectiveFrom: new Date(now.getTime() - 60_000),
          internalUserId: userId,
          roleId: role.id,
          scopes: { create: { scopeType: 'GLOBAL' } },
        },
      });
      await transaction.authSession.create({
        data: {
          absoluteExpiresAt: new Date(now.getTime() + 8 * 60 * 60_000),
          authenticationStrength: 'STEP_UP_VERIFIED',
          authorizationVersionAtIssue: 1,
          baselineAuthenticationStrength: 'MFA',
          createdAt: now,
          createdCorrelationId: `demo-${randomUUID()}`,
          createdRequestId: `demo-${randomUUID()}`,
          csrfTokenHash: hashOpaqueToken(createOpaqueToken(32)),
          externalIdentityId: identityId,
          id: randomUUID(),
          idleExpiresAt: new Date(now.getTime() + 8 * 60 * 60_000),
          internalUserId: userId,
          lastSeenAt: now,
          locale: 'en',
          rotatedAt: now,
          securityStampAtIssue: 1,
          sessionReference: randomUUID(),
          stepUpExpiresAt: new Date(now.getTime() + 8 * 60 * 60_000),
          stepUpPurpose: 'SECURITY_ADMINISTRATION',
          stepUpVerifiedAt: now,
          tokenHash: hashOpaqueToken(token),
        },
      });
    });
    return token;
  } finally {
    await client.$disconnect();
  }
};

type JsonObject = Record<string, unknown>;
const api = async (path: string, token: string, init?: RequestInit): Promise<JsonObject> => {
  const headers = new Headers(init?.headers);
  headers.set('cookie', `${cookieName}=${token}`);
  headers.set('accept', 'application/json');
  if (init?.method !== undefined && init.method !== 'GET') {
    const csrfResponse = await fetch(`${apiOrigin}/api/v1/auth/csrf`, {
      headers: { cookie: `${cookieName}=${token}` },
    });
    const csrfPayload = (await csrfResponse.json()) as {
      readonly data: { readonly csrfToken: string };
    };
    headers.set('content-type', 'application/json');
    headers.set('x-csrf-token', csrfPayload.data.csrfToken);
  }
  const response = await fetch(`${apiOrigin}${path}`, { ...init, headers });
  const payload = (await response.json()) as {
    readonly data?: JsonObject;
    readonly error?: unknown;
  };
  if (!response.ok || payload.data === undefined)
    throw new Error(`Synthetic demo API setup failed at ${path} (${String(response.status)}).`);
  return payload.data;
};

const createSyntheticContent = async (
  token: string,
): Promise<{ readonly publicUrl: string; readonly staffUrl: string }> => {
  const created = await api('/api/v1/admin/surveys', token, {
    method: 'POST',
    body: JSON.stringify({ category: 'SERVICE', machineCode: 'synthetic_demo_experience' }),
  });
  const surveyReference = String(created['reference']);
  const draftReference = String(created['draftReference']);
  const version = async (): Promise<JsonObject> =>
    api(`/api/v1/admin/survey-versions/${draftReference}`, token);
  const locales = ['tr', 'ar', 'en'] as const;
  const content = {
    tr: {
      title: 'Sentetik Hasta Deneyimi Gösterimi',
      introductoryText: 'Bu içerik yalnızca yerel arayüz gösterimi içindir.',
      thankYouMessage: 'Gösterimi incelediğiniz için teşekkür ederiz.',
      lowRatingValidationMessage:
        'Düşük puan seçildiğinde en az dört kelime ve yirmi karakter yazın.',
    },
    ar: {
      title: 'عرض اصطناعي لتجربة المريض',
      introductoryText: 'هذا المحتوى الاصطناعي مخصص لعرض الواجهة المحلية فقط.',
      thankYouMessage: 'شكراً لمراجعة العرض.',
      lowRatingValidationMessage: 'عند اختيار تقييم منخفض، اكتب أربع كلمات وعشرين حرفاً على الأقل.',
    },
    en: {
      title: 'Synthetic Patient Experience Demo',
      introductoryText:
        'This unmistakably synthetic content is for the local interface demonstration only.',
      thankYouMessage: 'Thank you for reviewing the demonstration.',
      lowRatingValidationMessage:
        'For a low rating, enter at least four words and twenty characters.',
    },
  } as const;
  for (const locale of locales) {
    const current = await version();
    await api(`/api/v1/admin/survey-versions/${draftReference}/translations/${locale}`, token, {
      method: 'PUT',
      body: JSON.stringify({ ...content[locale], expectedVersion: current['version'] }),
    });
  }
  const ratingLabels = locales.flatMap((locale) =>
    [1, 2, 3, 4, 5].map((value) => ({
      label: locale === 'ar' ? `${value} من 5` : locale === 'tr' ? `${value} / 5` : `${value} of 5`,
      locale,
      value,
    })),
  );
  for (let index = 1; index <= 6; index += 1) {
    const current = await version();
    await api(`/api/v1/admin/survey-versions/${draftReference}/questions`, token, {
      method: 'POST',
      body: JSON.stringify({
        code: `experience_rating_${String(index)}`,
        expectedVersion: current['version'],
        options: [],
        ratingConfiguration: { labels: ratingLabels, maximum: 5, minimum: 1 },
        required: true,
        translations: locales.map((locale) => ({
          locale,
          text:
            locale === 'ar'
              ? `سؤال التقييم الاصطناعي ${String(index)}`
              : locale === 'tr'
                ? `Sentetik değerlendirme sorusu ${String(index)}`
                : `Synthetic rating question ${String(index)}`,
        })),
        type: 'RATING',
      }),
    });
  }
  let current = await version();
  await api(`/api/v1/admin/survey-versions/${draftReference}/questions`, token, {
    method: 'POST',
    body: JSON.stringify({
      code: 'dissatisfaction_reason',
      expectedVersion: current['version'],
      options: [
        {
          code: 'waiting_time',
          isOther: false,
          translations: locales.map((locale) => ({
            label:
              locale === 'ar'
                ? 'وقت الانتظار الاصطناعي'
                : locale === 'tr'
                  ? 'Sentetik bekleme süresi'
                  : 'Synthetic waiting time',
            locale,
          })),
        },
        {
          code: 'other',
          isOther: true,
          translations: locales.map((locale) => ({
            label:
              locale === 'ar'
                ? 'سبب اصطناعي آخر'
                : locale === 'tr'
                  ? 'Diğer sentetik neden'
                  : 'Other synthetic reason',
            locale,
          })),
        },
      ],
      required: true,
      translations: locales.map((locale) => ({
        locale,
        text:
          locale === 'ar'
            ? 'ما السبب الاصطناعي الرئيسي؟'
            : locale === 'tr'
              ? 'Temel sentetik neden nedir?'
              : 'What is the main synthetic reason?',
      })),
      type: 'SINGLE_CHOICE',
    }),
  });
  current = await version();
  const comment = await api(`/api/v1/admin/survey-versions/${draftReference}/questions`, token, {
    method: 'POST',
    body: JSON.stringify({
      code: 'conditional_comment',
      expectedVersion: current['version'],
      options: [],
      required: true,
      translations: locales.map((locale) => ({
        locale,
        text:
          locale === 'ar'
            ? 'أخبرنا المزيد في هذا الحقل الاصطناعي.'
            : locale === 'tr'
              ? 'Bu sentetik alanda daha fazla bilgi verin.'
              : 'Tell us more in this synthetic field.',
      })),
      type: 'FREE_TEXT',
    }),
  });
  current = await version();
  await api(`/api/v1/admin/survey-versions/${draftReference}/conditional-comment-policy`, token, {
    method: 'PUT',
    body: JSON.stringify({
      effect: 'REQUIRE_FREE_TEXT',
      expectedVersion: current['version'],
      maximumCharacters: 1000,
      minimumCharacters: 20,
      minimumWords: 4,
      operator: 'LESS_THAN_OR_EQUAL',
      targetQuestionReference: comment['reference'],
      threshold: 3,
      triggerScope: 'ANY_RATING',
    }),
  });
  current = await version();
  await api(`/api/v1/admin/survey-versions/${draftReference}/publish`, token, {
    method: 'POST',
    body: JSON.stringify({
      expectedVersion: current['version'],
      note: 'Synthetic local demonstration publication.',
    }),
  });
  const qr = await api('/api/v1/admin/qr-sources', token, {
    method: 'POST',
    body: JSON.stringify({ machineCode: 'synthetic_demo_qr_source' }),
  });
  const qrReference = String(qr['reference']);
  let qrDetail = await api(`/api/v1/admin/qr-sources/${qrReference}`, token);
  const hospital = await api('/api/v1/admin/organization-contexts', token, {
    method: 'POST',
    body: JSON.stringify({
      active: true,
      code: 'synthetic_demo_hospital',
      nameAr: 'مستشفى العرض',
      nameEn: 'Demo Hospital',
      nameTr: 'Gösterim Hastanesi',
      type: 'HOSPITAL',
    }),
  });
  const building = await api('/api/v1/admin/organization-contexts', token, {
    method: 'POST',
    body: JSON.stringify({
      active: true,
      code: 'synthetic_demo_building_a',
      displayCode: 'A',
      nameAr: 'المبنى أ',
      nameEn: 'A Building',
      nameTr: 'A Binası',
      parentReference: hospital['reference'],
      type: 'BUILDING',
    }),
  });
  const floor = await api('/api/v1/admin/organization-contexts', token, {
    method: 'POST',
    body: JSON.stringify({
      active: true,
      code: 'synthetic_demo_floor_3',
      displayCode: '3',
      nameAr: 'الطابق 3',
      nameEn: 'Floor 3',
      nameTr: '3. Kat',
      parentReference: building['reference'],
      type: 'FLOOR',
    }),
  });
  const demoContext = await api('/api/v1/admin/organization-contexts', token, {
    method: 'POST',
    body: JSON.stringify({
      active: true,
      code: 'synthetic_demo_room_303',
      displayCode: '303',
      nameAr: 'غرفة 303',
      nameEn: 'Room 303',
      nameTr: 'Oda 303',
      parentReference: floor['reference'],
      type: 'ROOM',
    }),
  });
  const department = await api('/api/v1/admin/organization-contexts', token, {
    method: 'POST',
    body: JSON.stringify({
      active: true,
      code: 'synthetic_demo_internal_medicine',
      nameAr: 'قسم الطب الباطني',
      nameEn: 'Internal Medicine Department',
      nameTr: 'İç Hastalıkları Bölümü',
      type: 'DEPARTMENT',
    }),
  });
  await api(
    `/api/v1/admin/organization-contexts/${String(demoContext['reference'])}/ownership`,
    token,
    {
      method: 'POST',
      body: JSON.stringify({
        effectiveFrom: new Date().toISOString(),
        expectedVersion: 1,
        ownerReference: department['reference'],
        reason: 'SYNTHETIC_DEMO_SETUP',
      }),
    },
  );
  qrDetail = await api(`/api/v1/admin/qr-sources/${qrReference}`, token);
  await api(`/api/v1/admin/qr-sources/${qrReference}/bindings`, token, {
    method: 'POST',
    body: JSON.stringify({
      context: { contextReference: String(demoContext['reference']) },
      expectedVersion: qrDetail['version'],
      reason: 'INITIAL_ASSIGNMENT',
      surveyVersionReference: draftReference,
    }),
  });
  qrDetail = await api(`/api/v1/admin/qr-sources/${qrReference}`, token);
  await api(`/api/v1/admin/qr-sources/${qrReference}/activate`, token, {
    method: 'POST',
    body: JSON.stringify({ expectedVersion: qrDetail['version'], reason: 'ADMINISTRATIVE' }),
  });
  qrDetail = await api(`/api/v1/admin/qr-sources/${qrReference}`, token);
  return {
    publicUrl: `${process.env['PUBLIC_SURVEY_BASE_URL'] ?? webOrigin}/survey/${String(qrDetail['publicReference'])}`,
    staffUrl: `${webOrigin}/en/staff/surveys/${surveyReference}`,
  };
};

const launchAuthenticatedBrowser = async (token: string, url: string): Promise<boolean> => {
  const candidates =
    process.platform === 'win32'
      ? [
          'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
          'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
        ]
      : ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'];
  const executable = candidates.find(existsSync);
  if (executable === undefined) return false;
  browserProfile = await mkdtemp(join(tmpdir(), 'medar-survey-demo-browser-'));
  const browser = spawn(
    executable,
    [
      `--user-data-dir=${browserProfile}`,
      '--remote-debugging-port=9333',
      '--no-first-run',
      '--no-default-browser-check',
      'about:blank',
    ],
    { stdio: 'ignore' },
  );
  children.push(browser);
  await waitFor('http://127.0.0.1:9333/json/version', 30);
  const targets = (await (await fetch('http://127.0.0.1:9333/json/list')).json()) as readonly {
    readonly type: string;
    readonly webSocketDebuggerUrl?: string;
  }[];
  const endpoint = targets.find((target) => target.type === 'page')?.webSocketDebuggerUrl;
  if (endpoint === undefined) return false;
  await new Promise<void>((resolve, reject) => {
    const socket = new WebSocket(endpoint);
    let id = 0;
    const send = (method: string, params: JsonObject): number => {
      id += 1;
      socket.send(JSON.stringify({ id, method, params }));
      return id;
    };
    socket.addEventListener('open', () => {
      send('Network.enable', {});
      send('Network.setCookie', {
        httpOnly: true,
        name: cookieName,
        sameSite: 'Lax',
        url: apiOrigin,
        value: token,
      });
      send('Page.navigate', { url });
    });
    socket.addEventListener('message', (event) => {
      const value = JSON.parse(String(event.data)) as {
        readonly id?: number;
        readonly result?: { readonly success?: boolean };
      };
      if (value.id === 3) {
        socket.close();
        resolve();
      }
    });
    socket.addEventListener('error', () =>
      reject(new Error('Could not prepare authenticated demo browser.')),
    );
  });
  return true;
};

const start = async (hold = true): Promise<void> => {
  assertDemoEnvironment(process.env);
  docker('down', '--volumes', '--remove-orphans');
  docker('up', '-d', '--wait');
  run('pnpm', ['db:generate']);
  run('pnpm', ['exec', 'prisma', 'migrate', 'deploy'], {
    ...process.env,
    DATABASE_URL: databaseUrl,
  });
  const token = await createDemoIdentity();
  const environment: NodeJS.ProcessEnv = {
    ...process.env,
    API_CORS_ORIGINS: webOrigin,
    API_HOST: '127.0.0.1',
    API_PORT: '3001',
    AUTH_COOKIE_SAME_SITE: 'lax',
    AUTH_COOKIE_SECURE: 'false',
    AUTH_CSRF_COOKIE_NAME: 'm_c',
    AUTH_SESSION_ABSOLUTE_TIMEOUT_SECONDS: '28800',
    AUTH_SESSION_COOKIE_NAME: cookieName,
    AUTH_SESSION_IDLE_TIMEOUT_SECONDS: '28800',
    AUTH_SESSION_ROTATION_SECONDS: '28800',
    AUTH_STEP_UP_FRESHNESS_SECONDS: '28800',
    AUTH_STEP_UP_MAX_AGE_SECONDS: '28800',
    AUTH_STEP_UP_TRANSACTION_TTL_SECONDS: '300',
    AUTH_TRANSACTION_ENCRYPTION_KEY: 'c3ludGhldGljLWRldmVsb3BtZW50LWtleS0zMmJ5dGU=',
    AUTH_TRANSACTION_TTL_SECONDS: '600',
    AUTH_TRUST_PROXY: 'false',
    DATABASE_URL: databaseUrl,
    ENTRA_ALLOWED_ISSUER:
      'https://login.microsoftonline.com/11111111-1111-4111-8111-111111111111/v2.0',
    ENTRA_AUTHORITY: 'https://login.microsoftonline.com/11111111-1111-4111-8111-111111111111',
    ENTRA_CLIENT_ID: '22222222-2222-4222-8222-222222222222',
    ENTRA_CLIENT_SECRET: 'synthetic-local-client-secret-replace-me',
    ENTRA_POST_LOGOUT_REDIRECT_URI: `${webOrigin}/tr/staff/signed-out`,
    ENTRA_REDIRECT_URI: `${apiOrigin}/api/v1/auth/callback`,
    ENTRA_STEP_UP_POLICY_HINT: 'synthetic-step-up-context',
    ENTRA_STEP_UP_REDIRECT_URI: `${apiOrigin}/api/v1/auth/step-up/callback`,
    ENTRA_TENANT_ID: '11111111-1111-4111-8111-111111111111',
    NEXT_PUBLIC_API_BASE_URL: apiOrigin,
    NEXT_PUBLIC_APP_ENV: 'development',
    NODE_ENV: 'development',
    PUBLIC_SURVEY_BASE_URL: process.env['PUBLIC_SURVEY_BASE_URL'] ?? webOrigin,
    STAFF_DEFAULT_RETURN_PATH: '/en/staff',
    STAFF_WEB_ORIGIN: webOrigin,
  };
  const webBuildEnvironment: NodeJS.ProcessEnv = { ...environment, NODE_ENV: 'production' };
  const webRuntimeEnvironment: NodeJS.ProcessEnv = { ...environment, NODE_ENV: 'production' };
  run('pnpm', ['build:packages'], environment);
  run('pnpm', ['--filter', '@medar/api', 'build'], environment);
  run('pnpm', ['--filter', '@medar/web', 'build'], webBuildEnvironment);
  children.push(
    spawn(process.execPath, [join(root, 'apps', 'api', 'dist', 'main.js')], {
      cwd: root,
      env: environment,
      stdio: 'inherit',
    }),
  );
  children.push(
    spawn(
      process.execPath,
      [
        join(root, 'apps', 'web', 'node_modules', 'next', 'dist', 'bin', 'next'),
        'start',
        '-H',
        '127.0.0.1',
        '-p',
        '3000',
      ],
      {
        cwd: join(root, 'apps', 'web'),
        env: webRuntimeEnvironment,
        stdio: 'inherit',
      },
    ),
  );
  await waitFor(`${apiOrigin}/api/v1/health/live`);
  await waitFor(`${webOrigin}/health`);
  const urls = await createSyntheticContent(token);
  const launched = hold ? await launchAuthenticatedBrowser(token, urls.staffUrl) : false;
  process.stdout.write(
    `\nSynthetic survey UI demo is ready.\nStaff UI: ${urls.staffUrl}\nPublic survey: ${urls.publicUrl}\n${launched ? 'An authenticated browser window was opened through test-only browser setup.' : 'No supported local Chrome/Edge executable was found; use an existing browser automation client to set the synthetic session cookie.'}\nAnswers remain browser-only and are never submitted. Press Ctrl+C to clean up.\n`,
  );
  if (!hold) {
    const publicResponse = await fetch(urls.publicUrl);
    if (!publicResponse.ok) throw new Error('The synthetic public survey page did not render.');
    const arabicResponse = await fetch(`${urls.publicUrl}?locale=ar`);
    const arabicMarkup = await arabicResponse.text();
    if (
      !arabicResponse.ok ||
      !arabicMarkup.includes('dir="rtl"') ||
      !arabicMarkup.includes('lang="ar"')
    )
      throw new Error('The synthetic Arabic public survey did not render in RTL.');
    const client = createPrismaClient(databaseUrl);
    try {
      const responseTables = await client.$queryRaw<readonly { readonly count: bigint }[]>`
        SELECT count(*)::bigint AS count
        FROM information_schema.tables
        WHERE table_schema = 'public' AND table_name IN ('response', 'survey_response', 'answer')
      `;
      if (responseTables[0]?.count !== 0n)
        throw new Error(
          'A prohibited patient response persistence table exists in the demo database.',
        );
    } finally {
      await client.$disconnect();
    }
    await cleanupDemo();
    return;
  }
  await new Promise<void>((resolve) => {
    process.once('SIGINT', resolve);
    process.once('SIGTERM', resolve);
  });
  await cleanupDemo();
};

const isMain =
  process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isMain) {
  const command = process.argv[2];
  if (command === 'cleanup') await cleanupDemo();
  else if (command === 'verify-refusal') {
    assertDemoEnvironment({ NODE_ENV: 'production' });
  } else if (command === 'smoke') {
    try {
      await start(false);
    } catch (error: unknown) {
      await cleanupDemo().catch(() => undefined);
      process.stderr.write(`${error instanceof Error ? error.message : 'Demo failed.'}\n`);
      process.exitCode = 1;
    }
  } else {
    try {
      await start();
    } catch (error: unknown) {
      await cleanupDemo().catch(() => undefined);
      process.stderr.write(`${error instanceof Error ? error.message : 'Demo failed.'}\n`);
      process.exitCode = 1;
    }
  }
}
