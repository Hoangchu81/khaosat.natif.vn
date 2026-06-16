import { IsString, IsEnum, IsOptional, Matches, IsEmail } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { OrgType, FieldRefType } from '@khaosat/shared';

export class CreateOrganizationDto {
  @ApiProperty()
  @IsString()
  @Matches(/^(\d{10}|\d{10}-\d{3})$/, { message: 'Mã số thuế phải gồm 10 hoặc 13 chữ số.' })
  taxCode!: string;

  @ApiProperty()
  @IsString()
  orgName!: string;

  @ApiProperty()
  @IsString()
  provinceCode!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  addressDetail?: string;

  @ApiProperty({ enum: OrgType })
  @IsEnum(OrgType)
  orgType!: OrgType;

  @IsOptional()
  @IsString()
  orgTypeOther?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  sciTechCertCode?: string;

  @ApiPropertyOptional({ enum: FieldRefType })
  @IsOptional()
  @IsEnum(FieldRefType)
  mainFieldRef?: FieldRefType;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  mainFieldCode?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  mainFieldLabel?: string;

  @ApiProperty()
  @IsString()
  contactName!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  contactPosition?: string;

  @ApiProperty()
  @IsString()
  @Matches(/^0\d{9}$/, { message: 'Số điện thoại phải gồm đúng 10 chữ số.' })
  contactPhone!: string;

  @ApiProperty()
  @IsEmail({}, { message: 'Email không hợp lệ.' })
  contactEmail!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  legalDocPath?: string;
}
