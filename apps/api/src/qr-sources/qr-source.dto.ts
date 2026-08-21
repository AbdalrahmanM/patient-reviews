import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsBoolean,
  IsIn,
  IsInt,
  IsISO8601,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';

const machineCodePattern = /^[a-z][a-z0-9_]{2,79}$/;

export class QrSourceListDto {
  @IsOptional()
  @IsUUID('4')
  public cursor?: string;

  @IsInt()
  @IsOptional()
  @Max(50)
  @Min(1)
  @Type(() => Number)
  public limit = 25;

  @IsIn(['INACTIVE', 'ACTIVE', 'SUSPENDED', 'RETIRED'])
  @IsOptional()
  public status?: 'INACTIVE' | 'ACTIVE' | 'SUSPENDED' | 'RETIRED';
}

export class CreateQrSourceDto {
  @IsString()
  @Matches(machineCodePattern)
  public machineCode!: string;
}

export class ManageDistributionContextDto {
  @IsBoolean()
  public active = true;

  @IsString()
  @Matches(machineCodePattern)
  public code!: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  public displayCode?: string;

  @IsInt()
  @IsOptional()
  @Min(1)
  public expectedVersion?: number;

  @IsString()
  @MaxLength(200)
  public nameAr!: string;

  @IsString()
  @MaxLength(200)
  public nameEn!: string;

  @IsString()
  @MaxLength(200)
  public nameTr!: string;

  @IsOptional()
  @IsUUID('4')
  public parentReference?: string;

  @IsIn(['HOSPITAL', 'BUILDING', 'DEPARTMENT', 'CLINIC', 'FLOOR', 'ROOM', 'SERVICE_POINT'])
  public type!:
    'HOSPITAL' | 'BUILDING' | 'DEPARTMENT' | 'CLINIC' | 'FLOOR' | 'ROOM' | 'SERVICE_POINT';
}

export class VersionPreconditionDto {
  @IsInt()
  @Min(1)
  public expectedVersion!: number;
}

export class AssignRoomOwnerDto {
  @IsInt() @Min(1) public expectedVersion!: number;
  @IsUUID('4') public ownerReference!: string;
  @IsString() @MaxLength(200) public reason!: string;
  @IsISO8601({ strict: true }) public effectiveFrom!: string;
}

export class EndRoomOwnerDto {
  @IsInt() @Min(1) public expectedVersion!: number;
  @IsString() @MaxLength(200) public reason!: string;
  @IsISO8601({ strict: true }) public effectiveTo!: string;
}

export class RemoveQrSourceItemDto extends VersionPreconditionDto {
  @IsUUID('4')
  public reference!: string;
}

export class RemoveQrSourcesDto {
  @ArrayMaxSize(50)
  @ArrayMinSize(1)
  @Type(() => RemoveQrSourceItemDto)
  @ValidateNested({ each: true })
  public sources!: RemoveQrSourceItemDto[];
}

export class QrDistributionContextDto {
  @IsOptional()
  @IsUUID('4')
  public contextReference?: string;
  @IsOptional()
  @IsUUID('4')
  public departmentReference?: string;

  @IsOptional()
  @IsUUID('4')
  public floorReference?: string;

  @IsOptional()
  @IsUUID('4')
  public locationReference?: string;

  @IsOptional()
  @IsUUID('4')
  public unitReference?: string;
}

export class BindQrSourceDto extends VersionPreconditionDto {
  @Type(() => QrDistributionContextDto)
  @ValidateNested()
  public context!: QrDistributionContextDto;

  @IsIn(['INITIAL_ASSIGNMENT', 'SURVEY_VERSION_CHANGE', 'CONTEXT_CHANGE', 'CORRECTION'])
  public reason!: 'INITIAL_ASSIGNMENT' | 'SURVEY_VERSION_CHANGE' | 'CONTEXT_CHANGE' | 'CORRECTION';

  @IsUUID('4')
  public surveyVersionReference!: string;
}

export class PlaceQrSourceDto extends VersionPreconditionDto {
  @IsUUID('4')
  public contextReference!: string;
}

export class BulkRoomDto {
  @ArrayMaxSize(50)
  @ArrayMinSize(1)
  @IsString({ each: true })
  @MaxLength(80, { each: true })
  public displayCodes!: string[];
  @IsInt() @Min(1) public expectedFloorVersion!: number;
  @IsUUID('4') public floorReference!: string;
}

export class BulkRoomQrDto {
  @ArrayMaxSize(50) @ArrayMinSize(1) @IsUUID('4', { each: true }) public roomReferences!: string[];
  @IsOptional() @IsUUID('4') public surveyVersionReference?: string;
}

export class BulkRoomSurveyBindingDto {
  @IsBoolean() public confirmReplacements = false;
  @ArrayMaxSize(50) @ArrayMinSize(1) @IsUUID('4', { each: true }) public roomReferences!: string[];
  @IsUUID('4') public surveyVersionReference!: string;
}

export class LifecycleTransitionDto extends VersionPreconditionDto {
  @IsIn([
    'ADMINISTRATIVE',
    'COMPROMISED',
    'SUSPICIOUS_MISUSE',
    'MATERIAL_CONTEXT_MOVE',
    'SURVEY_UNAVAILABLE',
  ])
  public reason!:
    | 'ADMINISTRATIVE'
    | 'COMPROMISED'
    | 'SUSPICIOUS_MISUSE'
    | 'MATERIAL_CONTEXT_MOVE'
    | 'SURVEY_UNAVAILABLE';
}

export class QrArtifactQueryDto {
  @IsInt()
  @IsOptional()
  @Max(1024)
  @Min(128)
  @Type(() => Number)
  public size = 512;

  @IsInt()
  @IsOptional()
  @Max(8)
  @Min(0)
  @Type(() => Number)
  public margin = 4;
}

export class PublicManifestQueryDto {
  @IsIn(['tr', 'ar', 'en'])
  public locale!: 'tr' | 'ar' | 'en';
}

export class WithdrawSurveyVersionDto extends VersionPreconditionDto {
  @IsOptional()
  @IsString()
  @MaxLength(500)
  public note?: string;
}
