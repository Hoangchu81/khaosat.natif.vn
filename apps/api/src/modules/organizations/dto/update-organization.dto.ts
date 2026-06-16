import { PartialType } from '@nestjs/swagger';
import { CreateOrganizationDto } from './create-organization.dto';
import { OmitType } from '@nestjs/swagger';

// taxCode không được phép thay đổi sau khi tạo
export class UpdateOrganizationDto extends PartialType(
  OmitType(CreateOrganizationDto, ['taxCode'] as const),
) {}
