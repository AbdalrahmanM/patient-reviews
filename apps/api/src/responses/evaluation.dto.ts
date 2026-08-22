import { caseStatuses, type CasePriority, type CaseStatus } from '@medar/types';
import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsUUID, Max, Min } from 'class-validator';

export class EvaluationListDto {
  @IsOptional() @IsUUID('4') public cursor?: string;
  @Type(() => Number) @IsInt() @Min(1) @Max(100) public limit = 25;
  @IsOptional() @IsIn(['NORMAL', 'LOW_SCORE']) public classification?: 'NORMAL' | 'LOW_SCORE';
  @IsOptional() @IsIn(['MEDIUM', 'HIGH', 'CRITICAL']) public priority?: CasePriority;
  @IsOptional() @IsIn(caseStatuses) public status?: CaseStatus;
  @IsOptional() @IsUUID('4') public buildingReference?: string;
  @IsOptional() @IsUUID('4') public floorReference?: string;
  @IsOptional() @IsUUID('4') public roomReference?: string;
  @IsOptional() @IsIn(['tr', 'ar', 'en']) public locale: 'tr' | 'ar' | 'en' = 'tr';
}
