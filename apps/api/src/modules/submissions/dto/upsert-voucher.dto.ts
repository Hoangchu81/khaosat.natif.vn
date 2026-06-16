import {
  IsEnum, IsOptional, IsString, IsNumber, IsArray, IsBoolean, Min, Max,
} from 'class-validator';
import { VoucherRole, YesNo } from '@khaosat/shared';

export class UpsertVoucherDto {
  @IsEnum(VoucherRole)
  voucherRole!: VoucherRole;

  @IsNumber()
  @Min(1)
  @Max(3)
  productIndex!: number;

  @IsOptional()
  @IsString()
  productName?: string;

  @IsArray()
  @IsString({ each: true })
  techPriorityGroup!: string[];

  @IsEnum(YesNo)
  productHasLegal!: YesNo;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  productLegalFiles?: string[];

  @IsOptional()
  @IsEnum(YesNo)
  productHasCommercialPlan?: YesNo;

  @IsOptional()
  @IsString()
  productInnovationDesc?: string;

  @IsOptional()
  @IsString()
  productCatalogueFile?: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  listedPrice?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  voucherDiscount?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  voucherQuantity?: number;

  @IsOptional()
  @IsBoolean()
  supplierCommitment?: boolean;

  @IsOptional()
  @IsString()
  marketStartDate?: string;

  @IsOptional()
  @IsString()
  voucherDuration?: string;
}
