import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

describe('public facility issue safety copy', () => {
  it('keeps the medical warning and safe acknowledgements in all locales', () => {
    const source = readFileSync(
      fileURLToPath(new URL('./[publicSourceReference]/issues/report-form.tsx', import.meta.url)),
      'utf8',
    );
    expect(source).toContain('nurse call button');
    expect(source).toContain('hemşire çağrı düğmesini');
    expect(source).toContain('زر استدعاء الممرضة');
    expect(source).toContain('Your report has been received.');
    expect(source).toContain('The problem has already been reported. Your report has been added.');
    expect(source).not.toMatch(/ticket number|SLA|patient name|phone number/iu);
  });
});
