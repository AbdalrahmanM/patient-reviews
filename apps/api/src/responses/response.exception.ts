import { HttpException, HttpStatus } from '@nestjs/common';

export class PublicSubmissionCooldownException extends HttpException {
  public readonly safeErrorCode = 'PUBLIC_SUBMISSION_COOLDOWN';

  public constructor(
    public readonly cooldownExpiresAt: Date,
    public readonly retryAfterSeconds: number,
  ) {
    super(
      'A recent evaluation is still within the submission cooldown.',
      HttpStatus.TOO_MANY_REQUESTS,
    );
  }
}
