import { caseStatuses, type CasePriority, type CaseStatus } from '@medar/types';
import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, IsUUID, Max, MaxLength, Min } from 'class-validator';

export class CaseListDto {
  @IsOptional() @IsUUID('4') public cursor?: string;
  @Type(() => Number) @IsInt() @Min(1) @Max(100) public limit = 25;
  @IsOptional() @IsIn(caseStatuses) public status?: CaseStatus;
  @IsOptional() @IsIn(['MEDIUM', 'HIGH', 'CRITICAL']) public priority?: CasePriority;
}
export class CaseTransitionDto {
  @Type(() => Number) @IsInt() @Min(1) public expectedVersion!: number;
  @IsIn(caseStatuses) public targetStatus!: CaseStatus;
  @IsOptional() @IsString() @MaxLength(1000) public reason?: string;
}
