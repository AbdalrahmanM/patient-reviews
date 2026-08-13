import { SetMetadata } from '@nestjs/common';

import { SKIP_CSRF_PROTECTION } from './csrf.constants';

export const SkipCsrfProtection = (): MethodDecorator => SetMetadata(SKIP_CSRF_PROTECTION, true);
