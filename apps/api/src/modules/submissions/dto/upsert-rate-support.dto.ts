import {
  IsEnum, IsOptional, IsString, IsNumber, IsArray, Min, Max,
} from 'class-validator';
import { LoanStatus, YesNo } from '@khaosat/shared';

export class UpsertRateSupportDto {
  @IsEnum(LoanStatus)
  loanStatus!: LoanStatus;

  @IsOptional()
  @IsString()
  contractNumber?: string;

  @IsOptional()
  @IsString()
  contractDate?: string;

  @IsOptional()
  @IsEnum(YesNo)
  bankCommitment?: YesNo;

  @IsString()
  bankName!: string;

  @IsOptional()
  @IsString()
  bankNameOther?: string;

  @IsString()
  bankBranch!: string;

  @IsString()
  projectName!: string;

  @IsArray()
  @IsString({ each: true })
  loanPurpose!: string[];

  @IsOptional()
  @IsString()
  loanPurposeNote?: string;

  @IsNumber()
  @Min(0)
  loanTotal!: number;

  @IsNumber()
  @Min(0)
  loanInnovationPart!: number;

  @IsNumber()
  @Min(0)
  @Max(100)
  loanInterestRate!: number;

  @IsNumber()
  @Min(1)
  loanTermMonths!: number;

  @IsOptional()
  @IsString()
  loanFirstDisbursementDate?: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  loanOutstandingPrincipal?: number;

  @IsOptional()
  @IsString()
  loanExpectedSignDate?: string;
}
