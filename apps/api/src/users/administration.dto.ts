import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsDateString,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';

const scopeTypes = [
  'GLOBAL',
  'ORGANIZATION',
  'DEPARTMENT',
  'UNIT',
  'FLOOR',
  'LOCATION',
  'CONTEXT',
  'QR_SOURCE',
  'OBJECT',
] as const;

export class AdministrationPageDto {
  @IsOptional()
  @IsUUID('4')
  public cursor?: string;

  @IsInt()
  @IsOptional()
  @Max(50)
  @Min(1)
  @Type(() => Number)
  public limit = 25;

  @IsIn(['reference'])
  @IsOptional()
  public sort = 'reference';
}

export class UserListDto extends AdministrationPageDto {
  @IsIn(['ACTIVE', 'DISABLED'])
  @IsOptional()
  public status?: 'ACTIVE' | 'DISABLED';
}

export class VersionedReasonDto {
  @IsInt()
  @Min(1)
  public expectedVersion!: number;

  @IsString()
  @MaxLength(80)
  public reasonCode!: string;
}

export class ScopeDto {
  @IsOptional()
  @IsUUID('4')
  public referenceId?: string;

  @IsIn(scopeTypes)
  public type!: (typeof scopeTypes)[number];
}

export class CreateAssignmentDto {
  @ArrayMaxSize(8)
  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  public directPermissionCodes: string[] = [];

  @IsDateString({ strict: true })
  public effectiveFrom!: string;

  @IsInt()
  @Min(1)
  public expectedUserVersion!: number;

  @IsDateString({ strict: true })
  @IsOptional()
  public expiresAt?: string;

  @IsString()
  @MaxLength(80)
  public reasonCode!: string;

  @IsString()
  @MaxLength(80)
  public roleCode!: string;

  @ArrayMaxSize(16)
  @ArrayMinSize(1)
  @IsArray()
  @Type(() => ScopeDto)
  @ValidateNested({ each: true })
  public scopes!: ScopeDto[];
}

export class ReplaceScopesDto extends VersionedReasonDto {
  @ArrayMaxSize(16)
  @ArrayMinSize(1)
  @IsArray()
  @Type(() => ScopeDto)
  @ValidateNested({ each: true })
  public scopes!: ScopeDto[];
}

export class UpdateEffectivePeriodDto extends VersionedReasonDto {
  @IsDateString({ strict: true })
  public effectiveFrom!: string;

  @IsDateString({ strict: true })
  @IsOptional()
  public expiresAt?: string;
}

export class CreateDenyDto {
  @IsDateString({ strict: true })
  public effectiveFrom!: string;

  @IsInt()
  @Min(1)
  public expectedUserVersion!: number;

  @IsDateString({ strict: true })
  @IsOptional()
  public expiresAt?: string;

  @IsString()
  @MaxLength(100)
  public permissionCode!: string;

  @IsString()
  @MaxLength(80)
  public reasonCode!: string;

  @Type(() => ScopeDto)
  @ValidateNested()
  public scope!: ScopeDto;
}

export class CreateDoctorEligibilityDto {
  @IsDateString({ strict: true })
  public effectiveFrom!: string;

  @IsInt()
  @Min(1)
  public expectedUserVersion!: number;

  @IsDateString({ strict: true })
  @IsOptional()
  public expiresAt?: string;

  @IsString()
  @MaxLength(80)
  public reasonCode!: string;
}

export class SessionMutationDto {
  @IsString()
  @MaxLength(80)
  public reasonCode!: string;
}
