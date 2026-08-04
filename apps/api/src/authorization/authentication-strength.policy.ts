import type { AuthenticationStrength } from '@medar/types';
import { Injectable } from '@nestjs/common';

const strengthRank = {
  MFA: 1,
  STANDARD: 0,
  STEP_UP_VERIFIED: 2,
} as const satisfies Readonly<Record<AuthenticationStrength, number>>;

@Injectable()
export class AuthenticationStrengthPolicy {
  public permits(actual: AuthenticationStrength, required: AuthenticationStrength): boolean {
    return strengthRank[actual] >= strengthRank[required];
  }
}
