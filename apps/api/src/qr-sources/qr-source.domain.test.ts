import { describe, expect, it } from 'vitest';

import {
  assertDistributionContext,
  assertPublicSourceReference,
  assertQrSourceMachineCode,
  canonicalPublicSurveyUrl,
  generatePublicSourceReference,
  isPublicSourceReference,
} from './qr-source.domain';

describe('QR source domain safeguards', () => {
  it('accepts governed machine codes and rejects display-like or identity-bearing values', () => {
    expect(() => {
      assertQrSourceMachineCode('nursing_floor_one');
    }).not.toThrow();
    expect(() => {
      assertQrSourceMachineCode('Nursing Floor One');
    }).toThrow();
    expect(() => {
      assertQrSourceMachineCode('ab');
    }).toThrow();
  });

  it('generates opaque non-sequential references with 256 bits of source randomness', () => {
    const references = Array.from({ length: 100 }, generatePublicSourceReference);
    expect(new Set(references)).toHaveLength(100);
    for (const reference of references) {
      expect(reference).toMatch(/^qrs_[A-Za-z0-9_-]{43}$/u);
      expect(isPublicSourceReference(reference)).toBe(true);
    }
  });

  it('rejects malformed, UUID, sequential, and path-like public references', () => {
    for (const reference of [
      '1',
      '../admin',
      '11111111-1111-4111-8111-111111111111',
      'qrs_short',
    ]) {
      expect(isPublicSourceReference(reference)).toBe(false);
      expect(() => {
        assertPublicSourceReference(reference);
      }).toThrow();
    }
  });

  it('constructs one deterministic fixed-path URL without caller-controlled host or query data', () => {
    const reference = `qrs_${'a'.repeat(43)}`;
    expect(canonicalPublicSurveyUrl('https://survey.example.test', reference)).toBe(
      `https://survey.example.test/survey/${reference}`,
    );
    expect(canonicalPublicSurveyUrl('https://survey.example.test/', reference)).toBe(
      `https://survey.example.test/survey/${reference}`,
    );
    expect(canonicalPublicSurveyUrl('https://survey.example.test/', reference, true)).toBe(
      `https://survey.example.test/p/${reference}`,
    );
    expect(() => canonicalPublicSurveyUrl('https://user@example.test', reference)).toThrow();
    expect(() =>
      canonicalPublicSurveyUrl('https://example.test?redirect=evil', reference),
    ).toThrow();
  });

  it('requires at least one constrained opaque distribution-context reference', () => {
    expect(() => {
      assertDistributionContext({});
    }).toThrow();
    expect(() => {
      assertDistributionContext({
        departmentReference: '11111111-1111-4111-8111-111111111111',
      });
    }).not.toThrow();
    expect(() => {
      assertDistributionContext({
        departmentReference: '11111111-1111-4111-8111-111111111111',
        floorReference: '22222222-2222-4222-8222-222222222222',
      });
    }).toThrow();
  });
});
