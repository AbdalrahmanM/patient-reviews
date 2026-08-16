import { HttpException, HttpStatus } from '@nestjs/common';

export class PublicSubmissionDuplicateWindowException extends HttpException {
  public readonly safeErrorCode = 'DUPLICATE_RESPONSE_WINDOW';

  public constructor(
    public readonly cooldownExpiresAt: Date,
    public readonly retryAfterSeconds: number,
  ) {
    super(
      'Feedback for this QR source was already received within the duplicate window.',
      HttpStatus.CONFLICT,
    );
  }
}
