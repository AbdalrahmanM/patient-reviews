import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  Max,
  MaxLength,
  MinLength,
  Min,
  ValidateNested,
} from 'class-validator';

const codePattern = /^[a-z][a-z0-9_]{2,79}$/;
const locales = ['tr', 'ar', 'en'] as const;

export class SurveyListDto {
  @IsIn(['DOCTORS', 'NURSING', 'DEPARTMENT', 'SERVICE'])
  @IsOptional()
  public category?: 'DOCTORS' | 'NURSING' | 'DEPARTMENT' | 'SERVICE';

  @IsOptional()
  @IsUUID('4')
  public cursor?: string;

  @IsInt()
  @IsOptional()
  @Max(50)
  @Min(1)
  @Type(() => Number)
  public limit = 25;

  @IsIn(['ACTIVE', 'ARCHIVED'])
  @IsOptional()
  public status?: 'ACTIVE' | 'ARCHIVED';
}

export class CreateSurveyDto {
  @IsIn(['DOCTORS', 'NURSING', 'DEPARTMENT', 'SERVICE'])
  public category!: 'DOCTORS' | 'NURSING' | 'DEPARTMENT' | 'SERVICE';

  @IsString()
  @Matches(codePattern)
  public machineCode!: string;

  @IsIn(['GENERAL', 'ROOM_EXPERIENCE'])
  @IsOptional()
  public purpose: 'GENERAL' | 'ROOM_EXPERIENCE' = 'GENERAL';
}

export class CreateDraftDto {
  @IsInt()
  @Min(1)
  public expectedSurveyVersion!: number;

  @IsUUID('4')
  public sourceVersionReference!: string;
}

export class LocalizedTextDto {
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  public helpText?: string;

  @IsIn(locales)
  public locale!: (typeof locales)[number];

  @IsString()
  @MaxLength(1000)
  public text!: string;
}

export class RatingLabelDto {
  @IsString()
  @MaxLength(120)
  public label!: string;

  @IsIn(locales)
  public locale!: (typeof locales)[number];

  @IsInt()
  @Max(5)
  @Min(1)
  public value!: number;
}

export class RatingConfigurationDto {
  @ArrayMaxSize(15)
  @ArrayMinSize(15)
  @IsArray()
  @Type(() => RatingLabelDto)
  @ValidateNested({ each: true })
  public labels!: RatingLabelDto[];

  @IsIn([5])
  public maximum!: 5;

  @IsIn([1])
  public minimum!: 1;
}

export class OptionTranslationDto {
  @IsString()
  @MaxLength(200)
  public label!: string;

  @IsIn(locales)
  public locale!: (typeof locales)[number];
}

export class QuestionOptionDto {
  @IsString()
  @Matches(codePattern)
  public code!: string;

  @IsBoolean()
  public isOther!: boolean;

  @ArrayMaxSize(3)
  @ArrayMinSize(1)
  @IsArray()
  @Type(() => OptionTranslationDto)
  @ValidateNested({ each: true })
  public translations!: OptionTranslationDto[];
}

export class CreateQuestionDto {
  @IsString()
  @Matches(codePattern)
  public code!: string;

  @IsInt()
  @Min(1)
  public expectedVersion!: number;

  @ArrayMaxSize(20)
  @IsArray()
  @IsOptional()
  @Type(() => QuestionOptionDto)
  @ValidateNested({ each: true })
  public options: QuestionOptionDto[] = [];

  @IsOptional()
  @Type(() => RatingConfigurationDto)
  @ValidateNested()
  public ratingConfiguration?: RatingConfigurationDto;

  @IsBoolean()
  public required!: boolean;

  @ArrayMaxSize(3)
  @ArrayMinSize(1)
  @IsArray()
  @Type(() => LocalizedTextDto)
  @ValidateNested({ each: true })
  public translations!: LocalizedTextDto[];

  @IsIn(['RATING', 'FREE_TEXT', 'SINGLE_CHOICE'])
  public type!: 'RATING' | 'FREE_TEXT' | 'SINGLE_CHOICE';
}

export class UpdateQuestionDto extends CreateQuestionDto {
  @IsInt()
  @Min(1)
  public expectedQuestionVersion!: number;
}

export class VersionPreconditionDto {
  @IsInt()
  @Min(1)
  public expectedVersion!: number;
}

export class CorrectSurveyPurposeDto extends VersionPreconditionDto {
  @IsIn(['GENERAL', 'ROOM_EXPERIENCE'])
  public purpose!: 'GENERAL' | 'ROOM_EXPERIENCE';

  @IsString()
  @MaxLength(500)
  @MinLength(1)
  public reason!: string;
}

export class ReorderQuestionsDto extends VersionPreconditionDto {
  @ArrayMaxSize(40)
  @ArrayMinSize(1)
  @IsArray()
  @IsUUID('4', { each: true })
  public questionReferences!: string[];
}

export class SurveyTranslationDto extends VersionPreconditionDto {
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  public completionInstructions?: string;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  public description?: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  public introductoryText?: string;

  @IsString()
  @MaxLength(500)
  public lowRatingValidationMessage!: string;

  @IsString()
  @MaxLength(1000)
  public thankYouMessage!: string;

  @IsString()
  @MaxLength(200)
  public title!: string;
}

export class ConditionalPolicyDto extends VersionPreconditionDto {
  @IsOptional()
  @IsUUID('4')
  public structuredReasonQuestionReference?: string;
  @IsIn(['REQUIRE_FREE_TEXT'])
  public effect!: 'REQUIRE_FREE_TEXT';

  @IsIn([1000])
  public maximumCharacters!: 1000;

  @IsIn([20])
  public minimumCharacters!: 20;

  @IsIn([4])
  public minimumWords!: 4;

  @IsIn(['LESS_THAN_OR_EQUAL'])
  public operator!: 'LESS_THAN_OR_EQUAL';

  @IsUUID('4')
  public targetQuestionReference!: string;

  @IsIn([3])
  public threshold!: 3;

  @IsIn(['ANY_RATING'])
  public triggerScope!: 'ANY_RATING';
}

export class PublishSurveyDto extends VersionPreconditionDto {
  @IsOptional()
  @IsString()
  @MaxLength(500)
  public note?: string;
}
