import {
  Controller, Get, Post, Put, Body, Param, Query,
  UseGuards, UseInterceptors, UploadedFile, BadRequestException,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { AuthGuard } from '@nestjs/passport';
import { ApiTags, ApiBearerAuth, ApiConsumes, ApiBody, ApiOperation } from '@nestjs/swagger';
import { OrganizationsService } from './organizations.service';
import { CreateOrganizationDto } from './dto/create-organization.dto';
import { UpdateOrganizationDto } from './dto/update-organization.dto';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { legalDocMulterOptions } from '../../common/upload/upload.config';

@ApiTags('organizations')
@ApiBearerAuth()
@UseGuards(AuthGuard('jwt'))
@Controller('organizations')
export class OrganizationsController {
  constructor(private orgsService: OrganizationsService) {}

  @ApiOperation({ summary: 'Tạo hồ sơ tổ chức (Phần 1 — Bước 1)' })
  @Post()
  create(
    @CurrentUser() user: { id: bigint },
    @Body() dto: CreateOrganizationDto,
  ) {
    return this.orgsService.create(user.id, dto);
  }

  @ApiOperation({ summary: 'Lấy hồ sơ tổ chức của người dùng đang đăng nhập' })
  @Get('me')
  findMine(@CurrentUser() user: { id: bigint }) {
    return this.orgsService.findByOwner(user.id);
  }

  @ApiOperation({ summary: 'Tra cứu thông tin MST từ Cổng ĐKDN quốc gia (auto-fill)' })
  @Get('lookup')
  lookupTaxCode(@Query('taxCode') taxCode: string) {
    if (!taxCode) throw new BadRequestException('Vui lòng cung cấp mã số thuế.');
    return this.orgsService.lookupTaxCode(taxCode);
  }

  @ApiOperation({ summary: 'Xem chi tiết hồ sơ tổ chức theo id' })
  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.orgsService.findById(BigInt(id));
  }

  @ApiOperation({ summary: 'Cập nhật hồ sơ tổ chức (taxCode không thay đổi được)' })
  @Put(':id')
  update(
    @Param('id') id: string,
    @CurrentUser() user: { id: bigint },
    @Body() dto: UpdateOrganizationDto,
  ) {
    return this.orgsService.update(BigInt(id), user.id, dto);
  }

  @ApiOperation({ summary: 'Upload hồ sơ pháp lý (PDF/JPG/PNG ≤ 5MB)' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({ schema: { type: 'object', properties: { file: { type: 'string', format: 'binary' } } } })
  @Post(':id/legal-doc')
  @UseInterceptors(FileInterceptor('file', legalDocMulterOptions))
  async uploadLegalDoc(
    @Param('id') id: string,
    @CurrentUser() user: { id: bigint },
    @UploadedFile() file: Express.Multer.File,
  ) {
    if (!file) throw new BadRequestException('Vui lòng chọn file để upload.');
    const legalDocPath = file.path;
    await this.orgsService.setLegalDocPath(BigInt(id), user.id, legalDocPath);
    return { legalDocPath, filename: file.filename, size: file.size };
  }
}
