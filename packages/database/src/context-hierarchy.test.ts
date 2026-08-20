import { describe, expect, it } from 'vitest';

import { isAllowedNewContextParent, isGrandfatheredHierarchy } from './context-hierarchy';

describe('governed physical hierarchy rules', () => {
  it.each([
    ['HOSPITAL', undefined],
    ['BUILDING', 'HOSPITAL'],
    ['FLOOR', 'BUILDING'],
    ['ROOM', 'FLOOR'],
    ['SERVICE_POINT', 'FLOOR'],
    ['SERVICE_POINT', 'ROOM'],
    ['DEPARTMENT', undefined],
    ['CLINIC', undefined],
    ['UNIT', undefined],
  ] as const)('allows %s under %s', (child, parent) => {
    expect(isAllowedNewContextParent(child, parent)).toBe(true);
  });

  it.each([
    ['HOSPITAL', 'ROOM'],
    ['FLOOR', 'HOSPITAL'],
    ['ROOM', 'HOSPITAL'],
    ['ROOM', 'DEPARTMENT'],
    ['DEPARTMENT', 'HOSPITAL'],
    ['LOCATION', undefined],
  ] as const)('rejects %s under %s for new writes', (child, parent) => {
    expect(isAllowedNewContextParent(child, parent)).toBe(false);
    expect(isGrandfatheredHierarchy(child, parent)).toBe(true);
  });
});
