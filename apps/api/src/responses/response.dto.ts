import { Type } from 'class-transformer';
import {
  IsArray,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  ValidateNested,
} from 'class-validator';

export class ResponseAnswerDto {
  @IsString()
  @MaxLength(80)
  public questionCode!: string;

  @IsIn(['RATING', 'FREE_TEXT', 'SINGLE_CHOICE'])
  public type!: 'RATING' | 'FREE_TEXT' | 'SINGLE_CHOICE';

  @IsInt()
  @IsOptional()
  public ratingValue?: number;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  public textValue?: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  public optionCode?: string;
}

export class SubmitResponseDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ResponseAnswerDto)
  public answers!: ResponseAnswerDto[];

  @IsIn(['tr', 'ar', 'en'])
  public locale!: 'tr' | 'ar' | 'en';

  @IsUUID('4')
  public surveyVersionReference!: string;
}
