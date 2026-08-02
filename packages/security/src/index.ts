import { randomUUID } from 'node:crypto';

import type { CorrelationId } from '@medar/types';

export const REDACTED_VALUE = '[REDACTED]';

export const sensitiveKeyFragments = [
  'authorization',
  'cookie',
  'password',
  'phone',
  'secret',
  'session',
  'token',
] as const;

export const securityHeaders = {
  contentTypeOptions: 'nosniff',
  frameOptions: 'DENY',
  referrerPolicy: 'no-referrer',
} as const;

const correlationIdPattern = /^[A-Za-z0-9._-]{8,128}$/;

const isSensitiveKey = (key: string): boolean => {
  const normalized = key.toLowerCase().replaceAll(/[^a-z0-9]/g, '');
  return sensitiveKeyFragments.some((fragment) => normalized.includes(fragment));
};

const isRecord = (value: unknown): value is Readonly<Record<string, unknown>> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

export const redactSensitiveValues = (value: unknown, key = ''): unknown => {
  if (key.length > 0 && isSensitiveKey(key)) {
    return REDACTED_VALUE;
  }

  if (Array.isArray(value)) {
    return value.map((entry) => redactSensitiveValues(entry));
  }

  if (isRecord(value)) {
    return Object.fromEntries(
      Object.entries(value).map(([entryKey, entryValue]) => [
        entryKey,
        redactSensitiveValues(entryValue, entryKey),
      ]),
    );
  }

  return value;
};

export const createCorrelationId = (): CorrelationId => randomUUID() as CorrelationId;

export const parseCorrelationId = (value: string | undefined): CorrelationId | undefined =>
  value !== undefined && correlationIdPattern.test(value) ? (value as CorrelationId) : undefined;

export const getOrCreateCorrelationId = (value: string | undefined): CorrelationId =>
  parseCorrelationId(value) ?? createCorrelationId();

export const toSafeErrorMessage = (error: unknown): string =>
  error instanceof Error && error.name === 'ValidationError'
    ? 'The request could not be validated.'
    : 'The operation could not be completed.';
