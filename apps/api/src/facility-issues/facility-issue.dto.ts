import {
  facilityIssueCategories,
  facilityIssueStatuses,
  facilityIssueSubcategories,
  type FacilityIssueCategory,
  type FacilityIssueStatus,
  type FacilityIssueSubcategory,
  type Locale,
} from '@medar/types';
import { Transform, Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, MaxLength, Min } from 'class-validator';

import { normalizePlainText } from './facility-issue.domain';

export class SubmitFacilityIssueDto {
  @IsIn(facilityIssueCategories) public category!: FacilityIssueCategory;
  @IsOptional() @IsIn(facilityIssueSubcategories) public subcategory?: FacilityIssueSubcategory;
  @Transform(({ value }: { value: unknown }) => normalizePlainText(value))
  @IsOptional()
  @IsString()
  @MaxLength(500)
  public description?: string;
}
export class FacilityIssueListDto {
  @IsIn(['tr', 'ar', 'en']) public locale: Locale = 'tr';
  @IsOptional() @IsIn(facilityIssueStatuses) public status?: FacilityIssueStatus;
}
export class FacilityIssueTransitionDto {
  @Type(() => Number) @IsInt() @Min(1) public expectedVersion!: number;
  @IsIn(facilityIssueStatuses) public targetStatus!: FacilityIssueStatus;
  @Transform(({ value }: { value: unknown }) => normalizePlainText(value))
  @IsOptional()
  @IsString()
  @MaxLength(500)
  public reason?: string;
}
