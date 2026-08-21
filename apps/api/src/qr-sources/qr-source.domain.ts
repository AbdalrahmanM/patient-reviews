import { randomBytes } from 'node:crypto';

import { BadRequestException, UnprocessableEntityException } from '@nestjs/common';

const machineCodePattern = /^[a-z][a-z0-9_]{2,79}$/;
const publicReferencePattern = /^qrs_[A-Za-z0-9_-]{43}$/;

export const assertQrSourceMachineCode = (value: string): void => {
  if (!machineCodePattern.test(value)) {
    throw new UnprocessableEntityException('QR source machine code is invalid.');
  }
};

export const generatePublicSourceReference = (): string =>
  `qrs_${randomBytes(32).toString('base64url')}`;

export const isPublicSourceReference = (value: string): boolean =>
  publicReferencePattern.test(value);

export const assertPublicSourceReference = (value: string): void => {
  if (!isPublicSourceReference(value)) throw new BadRequestException('Invalid source reference.');
};

export const canonicalPublicSurveyUrl = (
  baseUrl: string,
  publicReference: string,
  roomPlacement = false,
): string => {
  assertPublicSourceReference(publicReference);
  const base = new URL(baseUrl);
  if (base.username !== '' || base.password !== '' || base.search !== '' || base.hash !== '') {
    throw new Error('Unsafe public survey base URL.');
  }
  const result = new URL(`/${roomPlacement ? 'p' : 'survey'}/${publicReference}`, base.origin);
  if (result.href.length > 512) throw new Error('Public survey URL is too long.');
  return result.href;
};

export const assertDistributionContext = (context: {
  readonly contextReference?: string;
  readonly departmentReference?: string;
  readonly floorReference?: string;
  readonly locationReference?: string;
  readonly unitReference?: string;
}): void => {
  const references = [
    context.contextReference,
    context.departmentReference,
    context.floorReference,
    context.locationReference,
    context.unitReference,
  ];
  if (references.filter((reference) => reference !== undefined).length !== 1) {
    throw new UnprocessableEntityException(
      'Exactly one governed distribution context is required.',
    );
  }
};
