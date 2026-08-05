import { describe, expect, it } from 'vitest';

import { assertDemoEnvironment, demoCleanupArguments } from '../../../scripts/demo-survey-ui';

describe('survey UI demo safety boundary', () => {
  it('refuses production and non-local databases', () => {
    expect(() => {
      assertDemoEnvironment({ NODE_ENV: 'production' });
    }).toThrow(/refuses/u);
    expect(() => {
      assertDemoEnvironment({
        DATABASE_URL: 'postgresql://example.com/production',
        NODE_ENV: 'development',
      });
    }).toThrow(/non-local/u);
  });
  it('accepts only an optional clean HTTPS public base URL', () => {
    expect(() => {
      assertDemoEnvironment({
        NODE_ENV: 'development',
        PUBLIC_SURVEY_BASE_URL: 'https://temporary.example',
      });
    }).not.toThrow();
    expect(() => {
      assertDemoEnvironment({
        NODE_ENV: 'development',
        PUBLIC_SURVEY_BASE_URL: 'http://temporary.example',
      });
    }).toThrow(/HTTPS/u);
  });
  it('defines cleanup that removes containers and the isolated volume', () => {
    expect(demoCleanupArguments).toEqual(['down', '--volumes', '--remove-orphans']);
  });
});
