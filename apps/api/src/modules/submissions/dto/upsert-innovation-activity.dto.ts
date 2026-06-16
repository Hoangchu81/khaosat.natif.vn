import {
  IsEnum, IsOptional, IsString, IsNumber, IsArray, Min,
} from 'class-validator';
import { ActivityScope } from '@khaosat/shared';

export class UpsertInnovationActivityDto {
  @IsString()
  tag!: string;

  @IsString()
  activityName!: string;

  @IsOptional()
  @IsEnum(ActivityScope)
  activityScope?: ActivityScope;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  activityBeneficiaries?: string[];

  @IsOptional()
  @IsString()
  activityDesc?: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  kpiOrgsSupported?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  kpiParticipants?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  kpiTechConnected?: number;

  @IsOptional()
  @IsString()
  kpiEcosystemImpact?: string;

  @IsNumber()
  @Min(0)
  activityTotalCost!: number;

  @IsNumber()
  @Min(0)
  activitySelfFund!: number;

  @IsNumber()
  @Min(0)
  activityFundRequest!: number;
}
